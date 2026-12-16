// POST /api/activity/mentor
// Sathi for practice activities: explains the learner's OWN answers against the rules, gives
// hints without revealing answers, and reviews written work. Scores come only from the rules.
import { instanceFor } from "@/lib/activity/instance";
import { randomUUID } from "node:crypto";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { activityMentorConfigured, callActivityMentor } from "@/lib/server/mentor";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { getActivity } from "@content/activities";
import { cleanAnswers } from "@/lib/activity/grade";
import { activityContext } from "@/lib/activity/mentorContext";
import type { AMentorResponse as DMentorResponse } from "@/lib/activity/api";

const DS_MENTOR_MAX_QUESTION = 600;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OFFLINE = { en: "Sathi is offline right now. The hints and the automatic checks still work.", ur: "Sathi abhi offline hai. Hints aur automatic checks ab bhi chalte hain." };
const FAILED = { en: "Sathi couldn't answer. Please try again.", ur: "Sathi jawab nahi de saka. Dobara koshish karein." };
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const b = await readBody(req, 80_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const question = clip(body.question, DS_MENTOR_MAX_QUESTION + 1).trim();
  if (!question) return json<DMentorResponse>({ ok: false, code: "bad_request", message: { en: "Type a question first.", ur: "Pehle sawal likhein." } }, 400);
  if (question.length > DS_MENTOR_MAX_QUESTION) return json<DMentorResponse>({ ok: false, code: "bad_request", message: { en: `Keep questions under ${DS_MENTOR_MAX_QUESTION} characters.`, ur: `Sawal ${DS_MENTOR_MAX_QUESTION} characters se chhota rakhein.` } }, 400);
  if (body.requestId !== undefined && !isUuid(body.requestId)) return json<DMentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";
  const mode = body.mode === "review" || body.mode === "hint" ? body.mode : "chat";

  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo || !activityMentorConfigured()) return json<DMentorResponse>({ ok: false, code: "mentor_offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;
  const act = typeof body.activityId === "string" ? getActivity(body.activityId) : undefined;
  const variant = Number(body.variant);
  if (!act || !Number.isInteger(variant) || variant < 0 || variant > 10000) return json<DMentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", userId).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) {
    const message = res.code === "limit_reached" ? { en: `You have used all ${limit} Sathi questions for this month. They reset on the 1st. Hints and checks still work.`, ur: `Aap is mahine ke saare ${limit} Sathi sawal use kar chuke hain. Yeh 1 tareekh ko reset honge. Hints aur checks ab bhi chalte hain.` } : res.message;
    return json<DMentorResponse>({ ok: false, code: res.code, message, usage: res.used !== undefined ? { used: res.used, limit } : undefined }, res.status);
  }
  if (res.repeated) return json<DMentorResponse>({ ok: false, code: "duplicate", message: { en: "This question is already being answered.", ur: "Is sawal ka jawab pehle se aa raha hai." } }, 409);

  const inst = instanceFor(act, userId, variant);
  let contextText = activityContext(act, inst, cleanAnswers(inst, body.answers), clip(body.itemId, 40) || undefined);
  if (act.lab === "marketing") {
    // One marketing mentor: include the learner's latest Ads simulator results so Sathi can connect them.
    const { data: runs } = await admin.from("lab_runs").select("challenge_slug, goal_met, quality, metrics").eq("user_id", userId).order("created_at", { ascending: false }).limit(3);
    if (runs?.length) {
      const m = (x: unknown, k: string) => (x && typeof x === "object" ? (x as Record<string, unknown>)[k] : undefined);
      contextText += "\n\nLEARNER'S RECENT ADS SIMULATOR RUNS (for connecting ideas, not for marking):\n" + runs.map((r) => `- ${r.challenge_slug}: goal ${r.goal_met ? "met" : "not met"}, quality ${r.quality}, spend Rs ${m(r.metrics, "spend") ?? "?"}, conversions ${m(r.metrics, "conversions") ?? "?"}, ROAS ${m(r.metrics, "roas") ?? "?"}`).join("\n");
    }
  }
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is { role: string; text: string } => !!h && typeof h === "object" && typeof (h as Record<string, unknown>).text === "string")
    .filter((h) => h.role === "you" || h.role === "mentor")
    .slice(-6)
    .map((h) => `${h.role === "you" ? "Learner" : "Sathi"}: ${h.text.slice(0, 600)}`)
    .join("\n");
  const call = await callActivityMentor({ question, lang, mode, lab: act.lab, context: contextText, history: mode === "review" ? "" : history });
  if (!call.ok) {
    await releaseAi(admin, requestId, `mentor_${call.kind}`);
    await admin.from("error_log").insert({ source: "activity-mentor", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error", error: call.error, latency_ms: call.latencyMs });
    return json<DMentorResponse>({ ok: false, code: "mentor_failed", message: FAILED, usage: { used: res.used, limit } }, 502);
  }
  const { data: committed, error: commitErr } = await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  if (commitErr) console.error("[activity-mentor] commit failed (reservation will expire)", commitErr.message);
  const used = (committed as { used?: number } | null)?.used ?? res.used + 1;
  const inputTokens = Math.round((call.meta.inputChars ?? contextText.length + question.length + 2500) / 4);
  const outputTokens = Math.round((call.meta.outputChars ?? call.reply.length) / 4);
  const cost = costOf(inputTokens, outputTokens);
  const { error: logErr } = await admin.from("ai_evaluation_logs").insert({
    user_id: userId,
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
  if (logErr) console.error("[activity-mentor] log failed", logErr.message);
  return json<DMentorResponse>({ ok: true, reply: call.reply, usage: { used, limit } });
}
