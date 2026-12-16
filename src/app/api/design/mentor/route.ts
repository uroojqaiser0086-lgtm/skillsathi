// POST /api/design/mentor
// Sathi Design Mentor: critiques the learner's OWN design, explains the automatic checks, gives
// hints and reviews the written rationale. Scores come only from the deterministic checks.
// Sends an image of the page only when the model endpoint is confirmed to accept images;
// otherwise Sathi gets a precise description and says so.
import { randomUUID } from "node:crypto";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { callDesignMentor, designMentorConfigured, designMentorSeesImages } from "@/lib/server/mentor";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { sanitizeProject } from "@/lib/design/model";
import { resolve } from "@/lib/design/server";
import { designMentorContext } from "@/lib/design/mentorContext";
import { DS_IMAGE_MAX, DS_MENTOR_MAX_QUESTION, type DMentorResponse } from "@/lib/design/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OFFLINE = { en: "Sathi is offline right now. The hints and the automatic checks still work.", ur: "Sathi abhi offline hai. Hints aur automatic checks ab bhi chalte hain." };
const FAILED = { en: "Sathi couldn't answer. Please try again.", ur: "Sathi jawab nahi de saka. Dobara koshish karein." };
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const b = await readBody(req, 2_800_000);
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
  if (ctx.demo || !designMentorConfigured()) return json<DMentorResponse>({ ok: false, code: "mentor_offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;
  const r = resolve(body.exerciseId, body.variant, userId);
  const project = sanitizeProject(body.project, { dropImages: true });
  const pageIdx = Math.max(0, Math.min(5, Math.floor(Number(body.pageIdx) || 0)));
  if (!r || !project || !project.pages[pageIdx]) return json<DMentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const img = typeof body.image === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.image) && body.image.length <= DS_IMAGE_MAX ? body.image : "";
  const sendImage = designMentorSeesImages() && !!img;

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", userId).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) {
    const message = res.code === "limit_reached" ? { en: `You have used all ${limit} Sathi questions for this month. They reset on the 1st. Hints and checks still work.`, ur: `Aap is mahine ke saare ${limit} Sathi sawal use kar chuke hain. Yeh 1 tareekh ko reset honge. Hints aur checks ab bhi chalte hain.` } : res.message;
    return json<DMentorResponse>({ ok: false, code: res.code, message, usage: res.used !== undefined ? { used: res.used, limit } : undefined }, res.status);
  }
  if (res.repeated) return json<DMentorResponse>({ ok: false, code: "duplicate", message: { en: "This question is already being answered.", ur: "Is sawal ka jawab pehle se aa raha hai." } }, 409);

  const { data: past } = await admin.from("practice_attempts").select("result").eq("user_id", userId).eq("lab", "canva").eq("exercise_id", r.ex.id).order("created_at", { ascending: false }).limit(5);
  const codes = (past ?? []).flatMap((p) => ((p.result as { tasks?: { code?: string }[] })?.tasks ?? []).map((t) => t.code ?? "").filter(Boolean));
  const inst = r.ex.make(r.seed);
  const contextText = designMentorContext(r.ex, inst, project.pages[pageIdx], pageIdx, clip(body.taskId, 40) || undefined, mode === "review" ? clip(body.rationale, 3000) : undefined, sendImage, codes);
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is { role: string; text: string } => !!h && typeof h === "object" && typeof (h as Record<string, unknown>).text === "string")
    .filter((h) => h.role === "you" || h.role === "mentor")
    .slice(-6)
    .map((h) => `${h.role === "you" ? "Learner" : "Sathi"}: ${h.text.slice(0, 600)}`)
    .join("\n");
  const call = await callDesignMentor({ question, lang, mode, context: contextText, history: mode === "review" ? "" : history, image: sendImage ? img : "" });
  if (!call.ok) {
    await releaseAi(admin, requestId, `mentor_${call.kind}`);
    await admin.from("error_log").insert({ source: "design-mentor", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId, image: sendImage } });
    await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error", error: call.error, latency_ms: call.latencyMs });
    return json<DMentorResponse>({ ok: false, code: "mentor_failed", message: FAILED, usage: { used: res.used, limit } }, 502);
  }
  const { data: committed, error: commitErr } = await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  if (commitErr) console.error("[design-mentor] commit failed (reservation will expire)", commitErr.message);
  const used = (committed as { used?: number } | null)?.used ?? res.used + 1;
  if (mode === "review") {
    const { data: last } = await admin.from("practice_attempts").select("id").eq("user_id", userId).eq("lab", "canva").eq("exercise_id", r.ex.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (last) await admin.from("practice_attempts").update({ ai_feedback: call.reply.slice(0, 6000) }).eq("id", last.id).eq("user_id", userId);
  }
  const inputTokens = Math.round((call.meta.inputChars ?? contextText.length + question.length + 2500) / 4) + (sendImage ? 1100 : 0);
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
  if (logErr) console.error("[design-mentor] log failed", logErr.message);
  return json<DMentorResponse>({ ok: true, reply: call.reply, saw: sendImage ? "image" : "description", usage: { used, limit } });
}
