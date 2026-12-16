// POST /api/lab/mentor  { requestId, question, lang, step, challengeSlug, businessSlug, config, launched }
// Sathi Marketing Mentor: one AI answer about the learner's own campaign. Guarded like every
// AI feature (roadmap Part E, feature "tutor"): monthly allowance per plan, 6 AI calls a
// minute across features, the app-wide daily cap, and a request id so a repeat is safe.
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getBusiness, getChallenge } from "@content/lab";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { pkDate } from "@/lib/dates";
import { isSupabaseMode } from "@/lib/mode";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { getRequestUser } from "@/lib/server/auth";
import { callMentor, mentorConfigured } from "@/lib/server/mentor";
import { createAdminSupabase } from "@/lib/supabase/server";
import { MENTOR_MAX_QUESTION, type MentorResponse, type MentorStep } from "@/lib/lab/api";
import { sanitizeConfig } from "@/lib/lab/fbConfig";
import { mentorContext } from "@/lib/lab/mentorContext";
import { AI_MODEL_NAME } from "@/config/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STEPS: MentorStep[] = ["business", "campaign", "adset", "ad", "review", "results"];
const OFFLINE = {
  en: "The Mentor is offline right now. You can keep building; the tips on each step still work.",
  ur: "Mentor abhi offline hai. Aap campaign banate rahein; har step ki tips ab bhi chal rahi hain.",
};
const FAILED = { en: "The Mentor couldn't answer. Please try again.", ur: "Mentor jawab nahi de saka. Dobara koshish karein." };

function json(body: MentorResponse, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 40_000) return json({ ok: false, code: "bad_request", message: { en: "Request too large.", ur: "Request bohat bari hai." } }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return json({ ok: false, code: "bad_request", message: { en: "Type a question first.", ur: "Pehle sawal likhein." } }, 400);
  if (question.length > MENTOR_MAX_QUESTION)
    return json({ ok: false, code: "bad_request", message: { en: `Keep questions under ${MENTOR_MAX_QUESTION} characters.`, ur: `Sawal ${MENTOR_MAX_QUESTION} characters se chhota rakhein.` } }, 400);
  if (body.requestId !== undefined && !isUuid(body.requestId)) return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";
  const step = STEPS.includes(body.step as MentorStep) ? (body.step as MentorStep) : "campaign";
  const challenge = typeof body.challengeSlug === "string" ? getChallenge(body.challengeSlug) : undefined;
  const business = getBusiness(challenge?.businessSlug ?? (typeof body.businessSlug === "string" ? body.businessSlug : ""));
  if (!challenge || !business) return json({ ok: false, code: "bad_request", message: { en: "Unknown challenge or business.", ur: "Na-maloom challenge ya business." } }, 400);

  if (!isSupabaseMode || !mentorConfigured()) return json({ ok: false, code: "mentor_offline", message: OFFLINE }, 503);

  const user = await getRequestUser(req);
  if (!user) return json({ ok: false, code: "unauthorized", message: { en: "Please log in again.", ur: "Dobara log in karein." } }, 401);
  const admin = createAdminSupabase();
  if (!admin) return json({ ok: false, code: "mentor_failed", message: FAILED }, 500);

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", user.id).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId: user.id, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) {
    const message =
      res.code === "limit_reached"
        ? {
            en: `You have used all ${limit} Mentor questions for this month. They reset on the 1st. The tips on each step still work.`,
            ur: `Aap is mahine ke saare ${limit} Mentor sawal use kar chuke hain. Yeh 1 tareekh ko reset honge. Har step ki tips ab bhi chalti hain.`,
          }
        : res.message;
    const code = res.code === "bad_request" ? "bad_request" : res.code;
    return json({ ok: false, code, message, retryAfterS: res.retryAfterS, usage: res.used !== undefined ? { used: res.used, limit } : undefined }, res.status);
  }
  if (res.repeated) return json({ ok: false, code: "duplicate", message: { en: "This question is already being answered.", ur: "Is sawal ka jawab pehle se aa raha hai." } }, 409);

  const config = sanitizeConfig(body.config, business, pkDate());
  const context = mentorContext(config, business, challenge, step, body.launched === true);
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is { role: string; text: string } => !!h && typeof h === "object" && typeof (h as Record<string, unknown>).text === "string")
    .filter((h) => h.role === "you" || h.role === "mentor")
    .slice(-6)
    .map((h) => `${h.role === "you" ? "Learner" : "Mentor"}: ${h.text.slice(0, 600)}`)
    .join("\n");
  const call = await callMentor({ question, lang, step, context, history });

  if (!call.ok) {
    await releaseAi(admin, requestId, `mentor_${call.kind}`);
    await admin.from("error_log").insert({ source: "mentor", message: call.error, user_id: user.id, details: { kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({
      user_id: user.id,
      feature: "tutor",
      reservation_id: requestId,
      status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error",
      error: call.error,
      latency_ms: call.latencyMs,
    });
    return json({ ok: false, code: "mentor_failed", message: FAILED, usage: { used: res.used, limit } }, 502);
  }

  const { data: committed, error: commitErr } = await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  if (commitErr) console.error("[mentor] commit failed (reservation will expire)", commitErr.message);
  const used = (committed as { used?: number } | null)?.used ?? res.used + 1;

  // Tokens: from n8n's character counts at about 4 characters per token (no exact counts from this model call).
  const inChars = call.meta.inputChars ?? context.length + question.length + 2500;
  const outChars = call.meta.outputChars ?? call.reply.length;
  const inputTokens = Math.round(inChars / 4);
  const outputTokens = Math.round(outChars / 4);
  const cost = costOf(inputTokens, outputTokens);
  const { error: logErr } = await admin.from("ai_evaluation_logs").insert({
    user_id: user.id,
    feature: "tutor",
    reservation_id: requestId,
    status: "success",
    model: AI_MODEL_NAME,
    tokens: inputTokens + outputTokens,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    tokens_estimated: true,
    estimated_cost: cost.commercialCost,
    actual_cost: cost.actualCost,
    commercial_cost_est: cost.commercialCost,
    latency_ms: call.latencyMs,
    prompt_version: call.meta.promptVersion,
    n8n_execution_id: call.meta.executionId,
  });
  if (logErr) console.error("[mentor] could not write ai log", logErr.message);

  return json({ ok: true, reply: call.reply, usage: { used, limit } });
}
