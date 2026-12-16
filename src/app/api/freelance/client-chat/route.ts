// POST /api/freelance/client-chat  { contractId, message, requestId, lang }
// Free-text chat with the simulated client (an AI persona, separate from Sathi the mentor).
// The persona only talks: it never decides scores, prices, ratings or payment, which come from
// the contract rules. Counts against the learner's monthly Sathi allowance. Max 12 messages
// per contract.
import { randomUUID } from "node:crypto";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { callClientPersona, clientPersonaConfigured } from "@/lib/server/mentor";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { getJob } from "@content/freelance";
import type { ContractState } from "@/lib/freelance/contract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_MSG = 500;
const MAX_PER_CONTRACT = 12;
const OFFLINE = { en: "The client chat is offline right now. You can still use the interview, offer and delivery steps.", ur: "Client chat abhi offline hai. Interview, offer aur delivery ke qadam ab bhi chalte hain." };

export async function POST(req: Request) {
  const b = await readBody(req, 8000);
  if (!b.ok) return b.res;
  const body = b.body;
  const message = (typeof body.message === "string" ? body.message : "").trim().slice(0, MAX_MSG + 1);
  if (!message || message.length > MAX_MSG) return json({ ok: false, code: "bad_request", message: { en: `Write a message under ${MAX_MSG} characters.`, ur: `${MAX_MSG} characters se kam ka paigham likhein.` } }, 400);
  if (!isUuid(body.contractId)) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo || !clientPersonaConfigured()) return json({ ok: false, code: "offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;
  const { data: row } = await admin.from("freelance_contracts").select("id, job_slug, stage, state").eq("id", body.contractId as string).eq("user_id", userId).maybeSingle();
  if (!row) return json({ ok: false, code: "not_found", message: { en: "Contract not found.", ur: "Contract nahi mila." } }, 404);
  const st = row.state as ContractState;
  const job = getJob(row.job_slug);
  if (!job) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  if (st.chat.filter((m) => m.from === "you").length >= MAX_PER_CONTRACT) return json({ ok: false, code: "chat_limit", message: { en: "You've used the chat messages for this contract. Use the steps on the right to continue.", ur: "Is contract ke chat paighamat khatam. Aage barhne ke liye daayen qadam use karein." } }, 429);

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", userId).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) return json({ ok: false, code: res.code, message: res.code === "limit_reached" ? { en: `You've used all ${limit} AI messages for this month.`, ur: `Aap is mahine ke saare ${limit} AI paighamat use kar chuke hain.` } : res.message }, res.status);
  if (res.repeated) return json({ ok: false, code: "duplicate", message: { en: "Already sending.", ur: "Pehle se bhej rahe hain." } }, 409);

  const t = st.terms;
  const contextText = [
    `You are ${job.client.name} from ${job.client.company} (${job.client.country}). You posted this job: "${job.title}".`,
    `Brief: ${job.description.join(" ").slice(0, 900)}`,
    `Deliverables: ${job.deliverables.join("; ")}. Budget: $${job.budget[0]}-${job.budget[1]}${job.type === "hourly" ? "/hr" : ""}.`,
    `Current stage: ${st.stage}.${t ? ` Agreed price $${t.price}, ${t.days} days, ${t.revisions} revisions. Scope: ${t.scope.join("; ")}.` : ""}`,
    st.revision && !st.revision.response ? `You have asked for: ${st.revision.request}` : "",
    "Stay in character as a realistic, busy small-business client. Reply in 1-3 short sentences. Never agree to a new price, pay, rate or change terms in chat: say they should use the offer/delivery buttons. Never ask for personal documents, money or off-platform contact.",
  ].filter(Boolean).join("\n");
  const history = st.chat.slice(-8).map((m) => `${m.from === "you" ? "Freelancer" : m.from === "client" ? "Client" : "System"}: ${m.text.slice(0, 400)}`).join("\n");
  const call = await callClientPersona({ question: message, lang, mode: "chat", context: contextText, history });
  if (!call.ok) {
    await releaseAi(admin, requestId, `client_${call.kind}`);
    await admin.from("error_log").insert({ source: "freelance-client", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error", error: call.error, latency_ms: call.latencyMs });
    return json({ ok: false, code: "failed", message: { en: "The client didn't reply. Try again.", ur: "Client ne jawab nahi diya. Dobara koshish karein." } }, 502);
  }
  await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  const inputTokens = Math.round((call.meta.inputChars ?? contextText.length + message.length + 1500) / 4);
  const outputTokens = Math.round((call.meta.outputChars ?? call.reply.length) / 4);
  const cost = costOf(inputTokens, outputTokens);
  await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: "success", model: AI_MODEL_NAME, tokens: inputTokens + outputTokens, input_tokens: inputTokens, output_tokens: outputTokens, tokens_estimated: true, estimated_cost: cost.commercialCost, actual_cost: cost.actualCost, commercial_cost_est: cost.commercialCost, latency_ms: call.latencyMs, prompt_version: call.meta.promptVersion, n8n_execution_id: call.meta.executionId });
  const now = new Date().toISOString();
  const next: ContractState = { ...st, chat: [...st.chat, { from: "you", text: message, at: now }, { from: "client", text: call.reply.slice(0, 1200), at: now }] };
  await admin.from("freelance_contracts").update({ state: next, updated_at: now }).eq("id", row.id).eq("user_id", userId);
  return json({ ok: true, reply: call.reply, chat: next.chat });
}
