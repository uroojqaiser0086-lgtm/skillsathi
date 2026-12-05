import "server-only";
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
};

export type N8nCall =
  | { ok: true; data: N8nMarking; latencyMs: number }
  | { ok: false; kind: "timeout" | "http" | "network" | "invalid_response" | "not_configured"; error: string; latencyMs: number; raw?: string };

const VERDICTS = ["correct", "partly", "incorrect", "unsure"];

function toPair(v: unknown): Bi | null {
  if (Array.isArray(v) && v.length >= 1 && v.every((x) => typeof x === "string")) {
    return { en: v[0], ur: typeof v[1] === "string" && v[1] ? v[1] : v[0] };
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
  const fix = b.fix.map(toPair);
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
  };
}

/** Sends one answer to the n8n marking webhook. Server only: the key never reaches the browser. */
export async function callN8n(exerciseSlug: string, answer: string): Promise<N8nCall> {
  const url = process.env.N8N_GRADE_URL;
  const key = process.env.N8N_API_KEY;
  const start = Date.now();
  if (!url || !key) return { ok: false, kind: "not_configured", error: "N8N_GRADE_URL or N8N_API_KEY is not set", latencyMs: 0 };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), N8N_TIMEOUT_MS);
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
    if (!res.ok) return { ok: false, kind: "http", error: `n8n returned HTTP ${res.status}`, latencyMs, raw: text.slice(0, 500) };
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, kind: "invalid_response", error: "n8n response is not JSON", latencyMs, raw: text.slice(0, 500) };
    }
    const data = parseN8nResponse(json);
    if (!data) return { ok: false, kind: "invalid_response", error: "n8n response does not match the contract", latencyMs, raw: text.slice(0, 500) };
    return { ok: true, data, latencyMs };
  } catch (e) {
    const latencyMs = Date.now() - start;
    if ((e as Error).name === "AbortError") return { ok: false, kind: "timeout", error: `n8n did not answer within ${N8N_TIMEOUT_MS / 1000} seconds`, latencyMs };
    return { ok: false, kind: "network", error: "Could not reach n8n: " + (e as Error).message, latencyMs };
  } finally {
    clearTimeout(timer);
  }
}
