// POST /api/grade  { exerciseSlug, answer }
// Marks one answer. All marking happens here on the server:
//  - x1-x3 and s1-s3 go to the n8n workflow when it is configured (AI marking),
//  - every other exercise, or all of them when n8n is not configured, uses the simulated evaluator.
// In Supabase mode the result is saved (submission, XP, streak, usage, logs, review queue).
import { NextResponse } from "next/server";
import { isAiMarked } from "@/config/marking";
import { planLimit, type PlanId } from "@/config/plans";
import { SCORE_BY_VERDICT, XP_BY_VERDICT } from "@/config/scoring";
import { pkMonth } from "@/lib/dates";
import { isSupabaseMode } from "@/lib/mode";
import { aiMarkingEnabled } from "@/lib/server/aiConfig";
import { getRequestUser } from "@/lib/server/auth";
import { evaluateDemo, type EvalResult } from "@/lib/server/demoEvaluator";
import { callN8n } from "@/lib/server/n8n";
import { estimateUsage } from "@/lib/server/aiCost";
import { findStaticExercise } from "@/lib/server/staticExercises";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { Bi, GradeResponse, Usage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_ANSWER = 2000;
const COULD_NOT_MARK: Bi = { en: "We could not mark this, please try again.", ur: "Hum is ko mark nahi kar sake, dobara koshish karein." };

function json(body: GradeResponse, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: { exerciseSlug?: unknown; answer?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  }
  const slug = typeof body.exerciseSlug === "string" ? body.exerciseSlug.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.slice(0, MAX_ANSWER) : "";
  if (!slug) return json({ ok: false, code: "bad_request", message: { en: "Missing exercise.", ur: "Exercise maujood nahi." } }, 400);
  if (!answer.trim()) return json({ ok: false, code: "bad_request", message: { en: "Please write an answer first.", ur: "Pehle jawab likhein." } }, 400);

  return isSupabaseMode ? gradeWithSupabase(req, slug, answer) : gradeDemoOnly(slug, answer);
}

// ---------------------------------------------------------------- demo mode (no database)

function gradeDemoOnly(slug: string, answer: string) {
  const ex = findStaticExercise(slug);
  if (!ex) return json({ ok: false, code: "not_found", message: { en: "Exercise not found.", ur: "Exercise nahi mili." } }, 404);
  const r = evaluateDemo(ex, answer);
  return json({ ok: true, ...view(r), explanation: r.verdict === "unsure" ? null : ex.explanation, source: "demo", xpAwarded: 0, usage: null });
}

function view(r: EvalResult) {
  return { verdict: r.verdict, score: SCORE_BY_VERDICT[r.verdict], confidence: r.confidence, shown: r.shown, fix: r.fix, follow: r.follow };
}

// ---------------------------------------------------------------- Supabase mode

type ExerciseRow = {
  id: string;
  slug: string;
  type: string;
  check_type: string;
  options: { id: string; text: Bi }[] | null;
  correct_answer: unknown;
  evaluation_criteria: unknown;
  explanation: Bi | null;
};

async function gradeWithSupabase(req: Request, slug: string, answer: string) {
  // 1. Signed in?
  const user = await getRequestUser(req);
  if (!user) return json({ ok: false, code: "unauthorized", message: { en: "Please log in again.", ur: "Dobara log in karein." } }, 401);

  const admin = createAdminSupabase();
  if (!admin) {
    console.error("[grade] SUPABASE_SERVICE_ROLE_KEY is not set");
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }

  const logError = async (source: string, message: string, details: Record<string, unknown>) => {
    const { error } = await admin.from("error_log").insert({ source, message, user_id: user.id, details });
    if (error) console.error("[grade] could not write error_log", error.message);
  };

  // Exercise with its answer and rubric (service role, never sent to the browser).
  const { data: ex, error: exErr } = await admin
    .from("exercises")
    .select("id, slug, type, check_type, options, correct_answer, evaluation_criteria, explanation")
    .eq("slug", slug)
    .maybeSingle<ExerciseRow>();
  if (exErr) {
    await logError("grade", "Could not load exercise: " + exErr.message, { slug });
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }
  if (!ex) return json({ ok: false, code: "not_found", message: { en: "Exercise not found.", ur: "Exercise nahi mili." } }, 404);

  const useAi = isAiMarked(slug) && aiMarkingEnabled();
  let usage: Usage | null = null;
  let r: EvalResult;
  let source: "demo" | "n8n" = "demo";
  let meta = { model: null as string | null, tokens: null as number | null, cost: null as number | null, latency: null as number | null };

  if (useAi) {
    // 2. Monthly limit for AI-marked answers.
    const month = pkMonth();
    const [{ data: prof }, { data: counter }] = await Promise.all([
      admin.from("profiles").select("plan").eq("id", user.id).single(),
      admin.from("usage_counters").select("ai_marked_count").eq("user_id", user.id).eq("month", month).maybeSingle(),
    ]);
    const plan = (prof?.plan ?? "free") as PlanId;
    usage = { month, used: counter?.ai_marked_count ?? 0, limit: planLimit(plan), plan };
    if (usage.used >= usage.limit) {
      return json(
        {
          ok: false,
          code: "limit_reached",
          usage,
          message: {
            en: `You have used all ${usage.limit} AI-marked answers for this month. They reset on the 1st. Upgrade to Premium for more.`,
            ur: `Aap is mahine ke saare ${usage.limit} AI-marked jawab use kar chuke hain. Yeh 1 tareekh ko reset honge. Zyada ke liye Premium lein.`,
          },
        },
        429,
      );
    }

    // 3-5. Call n8n; on any failure do not count the attempt and log it.
    const call = await callN8n(slug, answer);
    if (!call.ok) {
      await logError("n8n", call.error, { slug, kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null });
      await admin.from("ai_evaluation_logs").insert({
        user_id: user.id,
        status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error",
        error: call.error,
        latency_ms: call.latencyMs,
      });
      return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK, usage }, 502);
    }
    r = { verdict: call.data.verdict, confidence: call.data.confidence, shown: call.data.shown, fix: call.data.fix, follow: call.data.follow };
    source = "n8n";
    const est = estimateUsage(answer, call.data, call.data);
    meta = { model: est.model, tokens: est.tokens, cost: est.cost, latency: call.latencyMs };
  } else {
    r = evaluateDemo({ type: ex.type, checkType: ex.check_type, options: ex.options, correctAnswer: ex.correct_answer, criteria: ex.evaluation_criteria }, answer);
  }

  // 6. Save submission, XP, streak, usage, logs and review queue in one transaction.
  const { data: saved, error: saveErr } = await admin.rpc("record_submission", {
    p_user_id: user.id,
    p_exercise_id: ex.id,
    p_answer: answer,
    p_verdict: r.verdict,
    p_score: SCORE_BY_VERDICT[r.verdict],
    p_verdict_xp: XP_BY_VERDICT[r.verdict],
    p_feedback: { shown: r.shown, fix: r.fix, follow: r.follow },
    p_mistakes: r.shown,
    p_confidence: Math.round(r.confidence * 1000) / 1000,
    p_source: source,
    p_ai_marked: source === "n8n",
    p_model: meta.model,
    p_tokens: meta.tokens,
    p_cost: meta.cost,
    p_latency_ms: meta.latency,
  });
  if (saveErr) {
    await logError("grade", "Could not save submission: " + saveErr.message, { slug, source });
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }
  const s = saved as { xp_awarded: number; used: number | null };
  if (usage && s.used !== null) usage = { ...usage, used: s.used };

  return json({
    ok: true,
    ...view(r),
    explanation: r.verdict === "unsure" ? null : ex.explanation,
    source,
    xpAwarded: s.xp_awarded,
    usage,
  });
}
