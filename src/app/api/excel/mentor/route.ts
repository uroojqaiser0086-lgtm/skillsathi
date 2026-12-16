// POST /api/excel/mentor
// Sathi Excel Mentor: explains errors, gives progressive hints and reviews written insights for
// the learner's OWN exercise. It never decides right or wrong: the deterministic checks do.
// Guarded like every AI feature (feature "tutor"): monthly allowance, per-minute limit, app cap.
import { randomUUID } from "node:crypto";
import { getExercise } from "@content/excel-lab";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { callExcelMentor, excelMentorConfigured } from "@/lib/server/mentor";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { seedFor } from "@/lib/excel/exercise";
import { excelMentorContext } from "@/lib/excel/mentorContext";
import { XL_MENTOR_MAX_QUESTION, type MentorRequest, type MentorResponse } from "@/lib/excel/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OFFLINE = { en: "Sathi is offline right now. The hints and the automatic checks still work.", ur: "Sathi abhi offline hai. Hints aur automatic checks ab bhi chalte hain." };
const FAILED = { en: "Sathi couldn't answer. Please try again.", ur: "Sathi jawab nahi de saka. Dobara koshish karein." };

const clean = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const b = await readBody(req, 40_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const ex = typeof body.exerciseId === "string" ? getExercise(body.exerciseId) : undefined;
  const variant = Number(body.variant);
  const mode = body.mode === "review" || body.mode === "hint" ? body.mode : "chat";
  const question = clean(body.question, XL_MENTOR_MAX_QUESTION + 1).trim();
  if (!ex || !Number.isInteger(variant) || variant < 0 || variant > 10000) return json<MentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  if (!question) return json<MentorResponse>({ ok: false, code: "bad_request", message: { en: "Type a question first.", ur: "Pehle sawal likhein." } }, 400);
  if (question.length > XL_MENTOR_MAX_QUESTION) return json<MentorResponse>({ ok: false, code: "bad_request", message: { en: `Keep questions under ${XL_MENTOR_MAX_QUESTION} characters.`, ur: `Sawal ${XL_MENTOR_MAX_QUESTION} characters se chhota rakhein.` } }, 400);
  if (body.requestId !== undefined && !isUuid(body.requestId)) return json<MentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";

  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo || !excelMentorConfigured()) return json<MentorResponse>({ ok: false, code: "mentor_offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;

  const r: MentorRequest = {
    exerciseId: ex.id,
    variant,
    mode,
    question,
    lang,
    taskId: clean(body.taskId, 40) || undefined,
    cells: Array.isArray(body.cells) ? body.cells.slice(0, 12).flatMap((x) => (x && typeof x === "object" ? [{ at: clean((x as Record<string, unknown>).at, 40), input: clean((x as Record<string, unknown>).input, 400), shown: clean((x as Record<string, unknown>).shown, 80) }] : [])) : [],
    result: body.result && typeof body.result === "object" ? { ok: (body.result as Record<string, unknown>).ok === true, code: clean((body.result as Record<string, unknown>).code, 30) || undefined, got: clean((body.result as Record<string, unknown>).got, 60) || undefined } : undefined,
    insight: clean(body.insight, 3000) || undefined,
    grade: body.grade && typeof body.grade === "object" && Array.isArray((body.grade as Record<string, unknown>).criteria) ? { percent: Math.max(0, Math.min(100, Number((body.grade as Record<string, unknown>).percent) || 0)), criteria: ((body.grade as Record<string, unknown>).criteria as unknown[]).slice(0, 10).flatMap((x) => (x && typeof x === "object" ? [{ name: clean((x as Record<string, unknown>).name, 30), percent: Math.max(0, Math.min(100, Number((x as Record<string, unknown>).percent) || 0)) }] : [])) } : undefined,
  };

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", userId).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) {
    const message = res.code === "limit_reached" ? { en: `You have used all ${limit} Sathi questions for this month. They reset on the 1st. Hints and checks still work.`, ur: `Aap is mahine ke saare ${limit} Sathi sawal use kar chuke hain. Yeh 1 tareekh ko reset honge. Hints aur checks ab bhi chalte hain.` } : res.message;
    return json<MentorResponse>({ ok: false, code: res.code, message, usage: res.used !== undefined ? { used: res.used, limit } : undefined }, res.status);
  }
  if (res.repeated) return json<MentorResponse>({ ok: false, code: "duplicate", message: { en: "This question is already being answered.", ur: "Is sawal ka jawab pehle se aa raha hai." } }, 409);

  // past mistakes on this exercise (for personalised advice)
  const { data: past } = await admin.from("practice_attempts").select("result").eq("user_id", userId).eq("lab", "excel").eq("exercise_id", ex.id).order("created_at", { ascending: false }).limit(5);
  const codes = (past ?? []).flatMap((p) => ((p.result as { tasks?: { code?: string }[] })?.tasks ?? []).map((t) => t.code ?? "").filter(Boolean));
  const inst = ex.make(seedFor(userId, ex.id, variant));
  const contextText = excelMentorContext(ex, inst, r, codes);
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is { role: string; text: string } => !!h && typeof h === "object" && typeof (h as Record<string, unknown>).text === "string")
    .filter((h) => h.role === "you" || h.role === "mentor")
    .slice(-6)
    .map((h) => `${h.role === "you" ? "Learner" : "Sathi"}: ${h.text.slice(0, 600)}`)
    .join("\n");
  const call = await callExcelMentor({ question, lang, mode, context: contextText, history: mode === "review" ? "" : history });

  if (!call.ok) {
    await releaseAi(admin, requestId, `mentor_${call.kind}`);
    await admin.from("error_log").insert({ source: "excel-mentor", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error", error: call.error, latency_ms: call.latencyMs });
    return json<MentorResponse>({ ok: false, code: "mentor_failed", message: FAILED, usage: { used: res.used, limit } }, 502);
  }
  const { data: committed, error: commitErr } = await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  if (commitErr) console.error("[excel-mentor] commit failed (reservation will expire)", commitErr.message);
  const used = (committed as { used?: number } | null)?.used ?? res.used + 1;
  if (mode === "review") {
    const { data: last } = await admin.from("practice_attempts").select("id").eq("user_id", userId).eq("lab", "excel").eq("exercise_id", ex.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (last) await admin.from("practice_attempts").update({ ai_feedback: call.reply.slice(0, 6000) }).eq("id", last.id).eq("user_id", userId);
  }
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
  if (logErr) console.error("[excel-mentor] log failed", logErr.message);
  return json<MentorResponse>({ ok: true, reply: call.reply, usage: { used, limit } });
}
