// POST /api/grade  { exerciseSlug, answer, requestId? }
// Marks one answer. All marking happens here on the server:
//  - x1-x3 and s1-s3 go to the n8n workflow when it is configured (AI marking),
//  - every other exercise, or all of them when n8n is not configured, uses the simulated evaluator.
// In Supabase mode the result is saved (submission, XP, streak, usage, logs, review queue).
// AI marking is guarded by src/lib/server/aiGuard.ts: a reservation is taken before n8n is
// called, released on any failure, and committed by record_submission on success.
// requestId (a UUID chosen by the browser) makes a double submit safe.
import { xpFor, type XpValues } from "@/lib/adminConfig";
import { getSetting } from "@/lib/server/settings";
import { NextResponse } from "next/server";
import { isAdminPreview } from "@/lib/server/preview";
import { isAiMarked } from "@/config/marking";
import { planLimit, type PlanId, effectivePlan } from "@/config/plans";
import { SCORE_BY_VERDICT, XP_BY_VERDICT } from "@/config/scoring";
import { pkMonth } from "@/lib/dates";
import { isSupabaseMode } from "@/lib/mode";
import { aiMarkingEnabled } from "@/lib/server/aiConfig";
import { getRequestUser } from "@/lib/server/auth";
import { evaluateDemo, type EvalResult } from "@/lib/server/demoEvaluator";
import { callN8n } from "@/lib/server/n8n";
import { estimateUsage } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { randomUUID } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { findStaticExercise } from "@/lib/server/staticExercises";
import { compareResult, markWritten, obviouslyInvalid, writtenMarkerConfigured, type WrittenRubric } from "@/lib/server/writtenMarker";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { Bi, GradeResponse, Usage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_ANSWER = 2000;
const COULD_NOT_MARK: Bi = { en: "We could not mark this, please try again.", ur: "Hum is ko mark nahi kar sake, dobara koshish karein." };

// Server-Timing: where each answer's marking time goes (visible in the browser's network panel).
// One timer per request (AsyncLocalStorage, so concurrent requests never mix their timings).
type Timing = { t0: number; last: number; parts: string[] };
const timingStore = new AsyncLocalStorage<Timing>();
function mark(name: string) {
  const timing = timingStore.getStore();
  if (!timing) return;
  const now = performance.now();
  timing.parts.push(`${name};dur=${Math.round(now - timing.last)}`);
  timing.last = now;
}

function json(body: GradeResponse, status = 200) {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  const timing = timingStore.getStore();
  if (timing) headers["Server-Timing"] = [...timing.parts, `total;dur=${Math.round(performance.now() - timing.t0)}`].join(", ");
  return NextResponse.json(body, { status, headers });
}

export async function POST(req: Request) {
  const t0 = performance.now();
  return timingStore.run({ t0, last: t0, parts: [] }, () => handle(req));
}

async function handle(req: Request) {
  let body: { exerciseSlug?: unknown; answer?: unknown; requestId?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  }
  const slug = typeof body.exerciseSlug === "string" ? body.exerciseSlug.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.slice(0, MAX_ANSWER) : "";
  if (!slug) return json({ ok: false, code: "bad_request", message: { en: "Missing exercise.", ur: "Exercise maujood nahi." } }, 400);
  if (!answer.trim()) return json({ ok: false, code: "bad_request", message: { en: "Please write an answer first.", ur: "Pehle jawab likhein." } }, 400);

  if (body.requestId !== undefined && !isUuid(body.requestId))
    return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();

  return isSupabaseMode ? gradeWithSupabase(req, slug, answer, requestId) : gradeDemoOnly(slug, answer);
}

// ---------------------------------------------------------------- demo mode (no database)

function gradeDemoOnly(slug: string, answer: string) {
  const ex = findStaticExercise(slug);
  if (!ex) return json({ ok: false, code: "not_found", message: { en: "Exercise not found.", ur: "Exercise nahi mili." } }, 404);
  // Written answers are never keyword-marked: without the AI marker, show the model answer, no score.
  const r = ex.checkType === "rubric" ? (obviouslyInvalid(answer) ?? compareResult(ex.explanation ?? null, "unavailable")) : evaluateDemo(ex, answer);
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
  question: Bi | null;
};

async function gradeWithSupabase(req: Request, slug: string, answer: string, requestId: string) {
  const admin = createAdminSupabase();
  if (!admin) {
    console.error("[grade] SUPABASE_SERVICE_ROLE_KEY is not set");
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }
  // Independent lookups run together (each one is a round trip to the database):
  // who is signed in, the exercise with its answer and rubric (service role, never sent to
  // the browser), and the XP settings.
  const [user, exRes, xpValues] = await Promise.all([
    getRequestUser(req),
    admin
      .from("exercises")
      .select("id, slug, type, check_type, options, correct_answer, evaluation_criteria, explanation, question")
      .eq("slug", slug)
      .maybeSingle<ExerciseRow>(),
    getSetting<XpValues>(admin, "xp_values", {}),
  ]);
  mark("auth_exercise");
  if (!user) return json({ ok: false, code: "unauthorized", message: { en: "Please log in again.", ur: "Dobara log in karein." } }, 401);

  const logError = async (source: string, message: string, details: Record<string, unknown>) => {
    const { error } = await admin.from("error_log").insert({ source, message, user_id: user.id, details });
    if (error) console.error("[grade] could not write error_log", error.message);
  };

  const { data: ex, error: exErr } = exRes;
  if (exErr) {
    await logError("grade", "Could not load exercise: " + exErr.message, { slug });
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }
  if (!ex) return json({ ok: false, code: "not_found", message: { en: "Exercise not found.", ur: "Exercise nahi mili." } }, 404);

  // Random letters and nonsense fail before the AI is asked (and use none of the learner's AI answers).
  const nonsense = ex.check_type === "rubric" ? obviouslyInvalid(answer) : null;
  const useAi = isAiMarked(slug) && aiMarkingEnabled() && !nonsense;
  let usage: Usage | null = null;
  let r: EvalResult;
  let source: "demo" | "n8n" = "demo";
  let ai: {
    usage: ReturnType<typeof estimateUsage>;
    latency: number;
    meta: NonNullable<Awaited<ReturnType<typeof callN8n>> & { ok: true }>["data"]["meta"];
  } | null = null;

  if (useAi) {
    // 2. Reserve one AI-marked answer: monthly limit, burst limit and daily cap, counting
    //    requests still in progress. Nothing is used up until record_submission commits it.
    const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", user.id).single();
    const plan = effectivePlan(prof);
    const limit = planLimit(plan);
    const res = await reserveAi(admin, { requestId, userId: user.id, feature: "marking", monthlyLimit: limit });
    if (!res.ok) {
      if (res.code === "guard_error") await logError("ai_guard", "reserve_ai_call failed", { slug, requestId });
      const u: Usage | null = res.used !== undefined ? { month: pkMonth(), used: res.used, limit: res.limit ?? limit, plan } : null;
      return json({ ok: false, code: res.code, message: res.message, usage: u, retryAfterS: res.retryAfterS }, res.status);
    }
    if (res.repeated) {
      return json({ ok: false, code: "duplicate", message: { en: "This answer is already being marked.", ur: "Yeh jawab pehle se mark ho raha hai." } }, 409);
    }
    usage = { month: pkMonth(), used: res.used, limit, plan };

    // 3-5. Call n8n; on any failure release the reservation (no quota used) and log it.
    const call = await callN8n(slug, answer);
    if (!call.ok) {
      await releaseAi(admin, requestId, `n8n_${call.kind}`);
      await logError("n8n", call.error, { slug, kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId });
      await admin.from("ai_evaluation_logs").insert({
        user_id: user.id,
        feature: "marking",
        reservation_id: requestId,
        status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error",
        error: call.error,
        latency_ms: call.latencyMs,
      });
      return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK, usage }, 502);
    }
    r = { verdict: call.data.verdict, confidence: call.data.confidence, shown: call.data.shown, fix: call.data.fix, follow: call.data.follow };
    source = "n8n";
    const m = call.data.meta;
    ai = {
      usage: estimateUsage(answer, call.data, {
        model: call.data.model,
        inputTokens: m?.inputTokens,
        outputTokens: m?.outputTokens,
        inputChars: m?.inputChars,
        outputChars: m?.outputChars,
      }),
      latency: call.latencyMs,
      meta: m,
    };
  } else if (ex.check_type === "rubric") {
    // Written answers: marked by meaning (lib/server/writtenMarker). Never keyword-matched.
    if (nonsense) r = nonsense;
    else if (!writtenMarkerConfigured()) r = compareResult(ex.explanation, "unavailable");
    else {
      const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", user.id).single();
      const plan = effectivePlan(prof);
      const limit = planLimit(plan);
      const res = await reserveAi(admin, { requestId, userId: user.id, feature: "marking", monthlyLimit: limit });
      if (!res.ok) {
        if (res.code === "guard_error") await logError("ai_guard", "reserve_ai_call failed", { slug, requestId });
        r = compareResult(ex.explanation, res.code === "limit_reached" ? "limit" : "unavailable");
        if (res.used !== undefined) usage = { month: pkMonth(), used: res.used, limit: res.limit ?? limit, plan };
      } else if (res.repeated) {
        return json({ ok: false, code: "duplicate", message: { en: "This answer is already being marked.", ur: "Yeh jawab pehle se mark ho raha hai." } }, 409);
      } else {
        usage = { month: pkMonth(), used: res.used, limit, plan };
        const call = await markWritten(ex.question, ex.explanation, ex.evaluation_criteria as WrittenRubric, answer);
        if (!call.ok) {
          await releaseAi(admin, requestId, "written_failed");
          await logError("n8n-written", call.error, { slug, latency_ms: call.latencyMs, request_id: requestId });
          r = compareResult(ex.explanation, "unavailable");
        } else {
          r = call.result;
          source = "n8n";
          const m = call.meta ?? {};
          ai = {
            usage: estimateUsage(answer, r, { model: "qwen36-35b-a3b", inputChars: Number(m.input_chars) || undefined, outputChars: Number(m.output_chars) || undefined }),
            latency: call.latencyMs,
            meta: { promptVersion: String(m.prompt_version ?? "wm-v1"), executionId: String(m.execution_id ?? ""), aiVerdict: String(m.ai_verdict ?? "") } as NonNullable<typeof ai>["meta"],
          };
        }
      }
    }
  } else {
    r = evaluateDemo({ type: ex.type, checkType: ex.check_type, options: ex.options, correctAnswer: ex.correct_answer, criteria: ex.evaluation_criteria }, answer);
  }

  mark(source === "n8n" ? "ai_mark" : "mark");
  // Admin Preview Mode: show the feedback but record nothing (no XP, streak or completion).
  if (await isAdminPreview(req, admin, user.id)) {
    if (ai) await releaseAi(admin, requestId, "admin_preview");
    return json({ ok: true, ...view(r), explanation: r.verdict === "unsure" ? null : ex.explanation, source, xpAwarded: 0, usage, preview: true });
  }

  // 6. Save submission, XP, streak, usage, logs and review queue in one transaction.
  const { data: saved, error: saveErr } = await admin.rpc("record_submission", {
    p_user_id: user.id,
    p_exercise_id: ex.id,
    p_answer: answer,
    p_verdict: r.verdict,
    p_score: SCORE_BY_VERDICT[r.verdict],
    p_verdict_xp: xpFor(r.verdict, xpValues, XP_BY_VERDICT),
    // The rubric version this answer was marked with, so later rubric edits never rewrite history.
    p_feedback: { shown: r.shown, fix: r.fix, follow: r.follow, rubric_version: source === "demo" ? ((ex.evaluation_criteria as { version?: number } | null)?.version ?? 1) : null },
    p_mistakes: r.shown,
    p_confidence: Math.round(r.confidence * 1000) / 1000,
    p_source: source,
    p_ai_marked: source === "n8n",
    p_model: ai?.usage.model ?? null,
    p_tokens: ai?.usage.totalTokens ?? null,
    p_cost: ai?.usage.commercialCost ?? null,
    p_latency_ms: ai?.latency ?? null,
    p_reservation_id: ai ? requestId : null,
    p_prompt_version: ai?.meta?.promptVersion ?? null,
    p_rules: ai?.meta ? { fired: ai.meta.rules, gate: ai.meta.gate, forced: ai.meta.forced, capped: ai.meta.capped, ai_verdict: ai.meta.aiVerdict } : null,
    p_n8n_execution_id: ai?.meta?.executionId ?? null,
    p_input_tokens: ai?.usage.inputTokens ?? null,
    p_output_tokens: ai?.usage.outputTokens ?? null,
    p_tokens_estimated: ai ? ai.usage.tokensEstimated : null,
    p_actual_cost: ai?.usage.actualCost ?? null,
    p_commercial_cost: ai?.usage.commercialCost ?? null,
  });
  if (saveErr) {
    // The AI answered but saving failed: give the reservation back so the learner keeps their quota.
    if (ai) await releaseAi(admin, requestId, "save_failed");
    await logError("grade", "Could not save submission: " + saveErr.message, { slug, source, request_id: ai ? requestId : null });
    return json({ ok: false, code: "grading_failed", message: COULD_NOT_MARK }, 500);
  }
  mark("save");
  const s = saved as { xp_awarded: number; used: number | null; duplicate?: boolean };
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

