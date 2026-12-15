import "server-only";
import { cleanPair } from "@/lib/langGuard";
import { isFakeClaim } from "@/lib/quality/text";

const HONEST_PROOF: Bi = { en: "Add honest proof: a sample you made, coursework or a SkillSathi lab project, with what it shows.", ur: "Imandar saboot shamil karein: apna banaya sample, coursework ya SkillSathi lab project, aur woh kya dikhata hai." };
import type { Verdict } from "@/config/scoring";
import { N8N_TIMEOUT_MS } from "@/config/marking";
import type { Bi } from "@/lib/types";

export type N8nMarking = {
  verdict: Verdict;
  confidence: number;
  shown: Bi[];
  fix: Bi[];
  follow: Bi | null;
  model: string | null;
  tokens: number | null;
  cost: number | null;
  /** Grading evidence from grade-v3.1 and later; null for older workflow versions. */
  meta: GradingMeta | null;
};

export type GradingMeta = {
  promptVersion: string | null;
  rules: string[];
  gate: boolean;
  forced: boolean;
  capped: boolean;
  aiVerdict: string | null;
  executionId: string | null;
  inputChars: number | null;
  outputChars: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
};

export type N8nCall =
  | { ok: true; data: N8nMarking; latencyMs: number }
  | { ok: false; kind: "timeout" | "http" | "network" | "invalid_response" | "not_configured"; error: string; latencyMs: number; raw?: string };

const VERDICTS = ["correct", "partly", "incorrect", "unsure"];

const nonNeg = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const shortStr = (v: unknown, max = 100) => (typeof v === "string" && v.length > 0 ? v.slice(0, max) : typeof v === "number" ? String(v) : null);

/**
 * Reads the optional evidence object. Anything malformed is dropped field by field:
 * evidence must never make a valid marking fail.
 */
export function parseGradingMeta(v: unknown): GradingMeta | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  const rules = Array.isArray(m.rules) ? m.rules.filter((x): x is string => typeof x === "string" && /^[a-z0-9_]{1,40}$/.test(x)).slice(0, 20) : [];
  return {
    promptVersion: shortStr(m.prompt_version, 40),
    rules,
    gate: m.gate === true,
    forced: m.forced === true,
    capped: m.capped === true,
    aiVerdict: typeof m.ai_verdict === "string" && VERDICTS.includes(m.ai_verdict) ? m.ai_verdict : null,
    executionId: shortStr(m.execution_id, 64),
    inputChars: nonNeg(m.input_chars),
    outputChars: nonNeg(m.output_chars),
    inputTokens: nonNeg(m.input_tokens),
    outputTokens: nonNeg(m.output_tokens),
  };
}

function toPair(v: unknown): Bi | null {
  if (Array.isArray(v) && v.length >= 1 && v.every((x) => typeof x === "string")) {
    return cleanPair(v[0], typeof v[1] === "string" && v[1] ? v[1] : v[0]);
  }
  return null;
}

/**
 * Checks the n8n response against the contract:
 * { verdict, conf, shown: [[en, ur]], fix: [[en, ur]], follow: [en, ur] | null }
 * Returns null if the shape is wrong.
 */
export function parseN8nResponse(body: unknown): N8nMarking | null {
  // n8n "Respond to Webhook" sometimes wraps the item in an array.
  if (Array.isArray(body) && body.length === 1) body = body[0];
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.verdict !== "string" || !VERDICTS.includes(b.verdict)) return null;
  let conf = typeof b.conf === "number" ? b.conf : typeof b.conf === "string" ? Number(b.conf) : NaN;
  if (!Number.isFinite(conf)) return null;
  if (conf > 1 && conf <= 100) conf = conf / 100; // accept a percent
  if (conf < 0 || conf > 1) return null;
  if (!Array.isArray(b.shown) || !Array.isArray(b.fix)) return null;
  const shown = b.shown.map(toPair);
  // Feedback must never tell a learner to claim experience they don't have: swap such tips for honest proof.
  const fix = b.fix.map(toPair).map((x) => (x && (isFakeClaim(x.en) || isFakeClaim(x.ur)) ? HONEST_PROOF : x));
  if (shown.some((x) => !x) || fix.some((x) => !x)) return null;
  let follow: Bi | null = null;
  if (b.follow !== null && b.follow !== undefined) {
    follow = toPair(b.follow);
    if (!follow) return null;
  }
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return {
    verdict: b.verdict as Verdict,
    confidence: conf,
    shown: shown as Bi[],
    fix: fix as Bi[],
    follow,
    model: typeof b.model === "string" ? b.model : null,
    tokens: num(b.tokens),
    cost: num(b.cost ?? b.estimated_cost),
    meta: parseGradingMeta(b.meta),
  };
}

/**
 * Makes a snippet of an n8n reply safe to keep in the admin error log: removes our own
 * secrets, anything that looks like a login token or API key, and email addresses.
 */
export function redactForLog(text: string): string {
  let out = text.slice(0, 500);
  for (const secret of [process.env.N8N_API_KEY, process.env.SUPABASE_SERVICE_ROLE_KEY]) {
    if (secret && secret.length >= 8) out = out.split(secret).join("[redacted-secret]");
  }
  return out
    .replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[redacted-token]")
    .replace(/\b(sb_(secret|publishable)_[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{16,})\b/g, "[redacted-key]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[redacted-email]");
}

/** n8n timeout; N8N_TIMEOUT_MS env can lower it (used by the local test stack). */
export function n8nTimeoutMs(): number {
  const v = Number(process.env.N8N_TIMEOUT_MS);
  return Number.isFinite(v) && v >= 500 && v <= N8N_TIMEOUT_MS ? v : N8N_TIMEOUT_MS;
}

/** Sends one answer to the n8n marking webhook. Server only: the key never reaches the browser. */
export async function callN8n(exerciseSlug: string, answer: string): Promise<N8nCall> {
  const url = process.env.N8N_GRADE_URL;
  const key = process.env.N8N_API_KEY;
  const start = Date.now();
  if (!url || !key) return { ok: false, kind: "not_configured", error: "N8N_GRADE_URL or N8N_API_KEY is not set", latencyMs: 0 };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), n8nTimeoutMs());
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify({ lesson_id: exerciseSlug, answer }),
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
      return { ok: false, kind: "invalid_response", error: "n8n response is not JSON", latencyMs, raw: redactForLog(text) };
    }
    const data = parseN8nResponse(json);
    if (!data) return { ok: false, kind: "invalid_response", error: "n8n response does not match the contract", latencyMs, raw: redactForLog(text) };
    return { ok: true, data, latencyMs };
  } catch (e) {
    const latencyMs = Date.now() - start;
    if ((e as Error).name === "AbortError") return { ok: false, kind: "timeout", error: `n8n did not answer within ${n8nTimeoutMs() / 1000} seconds`, latencyMs };
    return { ok: false, kind: "network", error: "Could not reach n8n: " + (e as Error).message, latencyMs };
  } finally {
    clearTimeout(timer);
  }
}
