import "server-only";
import { hasUrduScript, languageInstruction, stripUrduScript, type Lang } from "@/lib/langGuard";
import { courseContext, feelingsReply, isOwnBusiness, LAB_SKILL, OWN_NOTE, matchPraise, sathiRules, type SkillId } from "@/lib/sathi/scope";
import { n8nTimeoutMs, redactForLog } from "./n8n";

// Calls the n8n "Sathi Marketing Mentor" workflow. Server only: the key never reaches the browser.
// Contract: request { question, lang, step, context, history } -> reply { reply: string, meta?: {...} }

export type MentorMeta = { promptVersion: string | null; executionId: string | null; inputChars: number | null; outputChars: number | null };
export type MentorCall =
  | { ok: true; reply: string; meta: MentorMeta; latencyMs: number }
  | { ok: false; kind: "not_configured" | "timeout" | "http" | "network" | "invalid_response"; error: string; latencyMs: number; raw?: string };

export const mentorConfigured = () => Boolean(process.env.N8N_MENTOR_URL && process.env.N8N_API_KEY);
/** Sathi in the Freelancing Lab uses its own n8n workflow (its own prompt), same key and contract. */
export const freelanceMentorConfigured = () => Boolean(process.env.N8N_FREELANCE_MENTOR_URL && process.env.N8N_API_KEY);

/** Sathi Excel Mentor (Excel Analytics Lab): its own workflow and prompt, same key and contract. */
export const excelMentorConfigured = () => Boolean(process.env.N8N_EXCEL_MENTOR_URL && process.env.N8N_API_KEY);

/** Sathi Design Mentor (Design Studio): its own workflow and prompt, same key and contract. */
export const designMentorConfigured = () => Boolean(process.env.N8N_DESIGN_MENTOR_URL && process.env.N8N_API_KEY);
/** Set DESIGN_MENTOR_VISION=1 only after confirming the model endpoint accepts images. */
export const designMentorSeesImages = () => process.env.DESIGN_MENTOR_VISION === "1";

/** Sathi for practice activities (Marketing Lab expansion, Freelancing practice, cross-course). */
export const activityMentorConfigured = () => Boolean(process.env.N8N_ACTIVITY_MENTOR_URL && process.env.N8N_API_KEY);
/** The simulated client in the Freelancing Lab (a persona, not the mentor). */
export const askSathiConfigured = () => Boolean(process.env.N8N_ASK_SATHI_URL && process.env.N8N_API_KEY);
export async function callAskSathi(payload: { question: string; lang: "en" | "ur"; mode: "chat"; context: string; history: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_ASK_SATHI_URL, payload, null);
}
export const clientPersonaConfigured = () => Boolean(process.env.N8N_FREELANCE_CLIENT_URL && process.env.N8N_API_KEY);

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const short = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : typeof v === "number" ? String(v) : null);

export function parseMentorReply(body: unknown): { reply: string; meta: MentorMeta } | null {
  if (Array.isArray(body) && body.length === 1) body = body[0];
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const reply = typeof b.reply === "string" ? b.reply.trim() : "";
  if (!reply || reply.length > 6000) return null;
  const m = (b.meta && typeof b.meta === "object" ? b.meta : {}) as Record<string, unknown>;
  return {
    reply,
    meta: { promptVersion: short(m.prompt_version, 40), executionId: short(m.execution_id, 64), inputChars: num(m.input_chars), outputChars: num(m.output_chars) },
  };
}

export async function callMentor(payload: { question: string; lang: "en" | "ur"; step: string; context: string; history: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_MENTOR_URL, payload, "social");
}

export async function callFreelanceMentor(payload: { question: string; lang: "en" | "ur"; page: string; mode: "chat" | "review"; context: string; history: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_FREELANCE_MENTOR_URL, payload, "free");
}

export async function callExcelMentor(payload: { question: string; lang: "en" | "ur"; mode: "chat" | "hint" | "review"; context: string; history: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_EXCEL_MENTOR_URL, payload, "excel");
}

export async function callDesignMentor(payload: { question: string; lang: "en" | "ur"; mode: "chat" | "hint" | "review"; context: string; history: string; image: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_DESIGN_MENTOR_URL, payload, "design");
}

export async function callActivityMentor(payload: { question: string; lang: "en" | "ur"; mode: "chat" | "hint" | "review"; lab: string; context: string; history: string }): Promise<MentorCall> {
  return callSathi(process.env.N8N_ACTIVITY_MENTOR_URL, payload, LAB_SKILL[payload.lab] ?? null);
}

export async function callClientPersona(payload: { question: string; lang: "en" | "ur"; mode: "chat"; context: string; history: string }): Promise<MentorCall> {
  return callMentorAt(process.env.N8N_FREELANCE_CLIENT_URL, payload);
}

/**
 * Every Sathi mentor goes through here (the simulated client doesn't: it is a character, not Sathi).
 * Emotional messages get a kind fixed answer; everything else goes to n8n with the course the
 * learner is in and the shared rules in its context. Ask Sathi (skill null) builds its own course line.
 */
async function callSathi(url: string | undefined, payload: { question: string; lang: Lang; context: string } & Record<string, unknown>, skill: SkillId | null): Promise<MentorCall> {
  const kind = feelingsReply(payload.question, payload.lang);
  if (kind) return { ok: true, reply: kind, meta: { promptVersion: "fixed-feelings", executionId: null, inputChars: 0, outputChars: 0 }, latencyMs: 0 };
  // Rules first: the workflows cut long contexts at the end.
  const context = [sathiRules(payload.lang), skill ? courseContext(skill) : "", payload.context].filter(Boolean).join("\n\n");
  const r = await callMentorAt(url, { ...payload, context, question: isOwnBusiness(payload.question) ? `${payload.question}\n\n${OWN_NOTE}` : payload.question });
  return r.ok ? { ...r, reply: matchPraise(r.reply, payload.lang) } : r;
}

async function callMentorAt(url: string | undefined, rawPayload: Record<string, unknown>): Promise<MentorCall> {
  const lang: Lang = rawPayload.lang === "ur" ? "ur" : "en";
  const payload = withLanguageRule(rawPayload, lang);
  const first = await postMentor(url, payload);
  if (!first.ok || !hasUrduScript(first.reply)) return first;
  // Wrong script: ask once more with the rule repeated in the question, then strip what is left.
  const second = await postMentor(url, { ...payload, question: `${languageInstruction(lang)}\n\n${String(payload.question ?? "")}` });
  const best = second.ok ? second : first;
  const cleaned = stripUrduScript(best.reply);
  return { ...best, reply: cleaned || (lang === "ur" ? "Maazrat, jawab ghalat zubaan mein aaya. Dobara poochein." : "Sorry, the reply came back in the wrong language. Please ask again."), latencyMs: first.latencyMs + (second.latencyMs ?? 0) };
}

/** Never suggest made-up experience: learners must use honest proof. */
export const HONESTY_RULE =
  "HONESTY RULE: Never suggest claiming experience, clients, reviews, results or years of work the learner has not told you about. For proof, suggest honest options: samples they make, coursework, SkillSathi lab projects or a free practice piece.";

/** Adds the language rule to the context the n8n prompt already includes, and makes lang explicit. */
export function withLanguageRule(payload: Record<string, unknown>, lang: Lang): Record<string, unknown> {
  const ctx = typeof payload.context === "string" ? payload.context : "";
  return { ...payload, lang, context: `${ctx}\n\n${languageInstruction(lang)}\n${HONESTY_RULE}`.trim() };
}

async function postMentor(url: string | undefined, payload: Record<string, unknown>): Promise<MentorCall> {
  const key = process.env.N8N_API_KEY;
  const start = Date.now();
  if (!url || !key) return { ok: false, kind: "not_configured", error: "Mentor URL or N8N_API_KEY is not set", latencyMs: 0 };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), n8nTimeoutMs());
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    const latencyMs = Date.now() - start;
    if (!res.ok) return { ok: false, kind: "http", error: `n8n returned HTTP ${res.status}`, latencyMs, raw: redactForLog(text) };
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, kind: "invalid_response", error: "Mentor response is not JSON", latencyMs, raw: redactForLog(text) };
    }
    const parsed = parseMentorReply(json);
    if (!parsed) return { ok: false, kind: "invalid_response", error: "Mentor response does not match the contract", latencyMs, raw: redactForLog(text) };
    return { ok: true, ...parsed, latencyMs };
  } catch (e) {
    const latencyMs = Date.now() - start;
    if ((e as Error).name === "AbortError") return { ok: false, kind: "timeout", error: "Mentor did not answer in time", latencyMs };
    return { ok: false, kind: "network", error: "Could not reach n8n: " + (e as Error).message, latencyMs };
  } finally {
    clearTimeout(timer);
  }
}
