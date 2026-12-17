import "server-only";
// Written answers (check_type "rubric"): marked by MEANING by the written-answer marker in n8n
// (N8N_WRITTEN_URL). It accepts synonyms and Roman Urdu and rejects negated or keyword-stuffed
// answers. Feedback is built from the exercise's own rubric points, so it never invents criteria.
// If the AI marker can't be used (not configured, failed, monthly limit), we never mark a possibly
// correct answer wrong: the learner sees the model answer to compare with, and no score.
import type { Bi } from "@/lib/types";
import type { EvalResult } from "./demoEvaluator";
import { qualityIssues, QUALITY_MSG } from "@/lib/quality/text";

type Point = { any?: string[]; label: Bi; fix: Bi };
export type WrittenRubric = { points: Point[]; minWords?: number; followUp?: Bi };

export function writtenMarkerConfigured() {
  return Boolean(process.env.N8N_WRITTEN_URL && process.env.N8N_API_KEY);
}

/** Answers that need no AI to be judged wrong (empty, rude, nonsense, word salad). */
export function obviouslyInvalid(answer: string): EvalResult | null {
  const a = answer.trim();
  if (!a) return { verdict: "incorrect", confidence: 1, shown: [{ en: "The answer is empty.", ur: "Jawab khaali hai." }], fix: [{ en: "Write a few sentences.", ur: "Kuch jumle likhein." }], follow: null };
  const issues = qualityIssues(a, { dismissive: true });
  if (issues.length)
    return { verdict: "incorrect", confidence: 0.9, shown: issues.map((i) => QUALITY_MSG[i]), fix: [{ en: "Answer the question in your own words, in full sentences.", ur: "Sawal ka jawab apne alfaz mein, poore jumlon mein likhein." }], follow: null };
  return null;
}

/** No AI available: show the model answer to compare with, and no score. */
export function compareResult(model: Bi | null, why: "unavailable" | "limit"): EvalResult {
  return {
    verdict: "unsure",
    confidence: 0,
    shown: [
      why === "limit"
        ? { en: "You've used this month's AI marking, so this answer isn't scored.", ur: "Is mahine ki AI marking khatam ho gayi hai, is liye is jawab ka score nahi diya gaya." }
        : { en: "Our AI marker isn't available right now, so this answer isn't scored.", ur: "Hamara AI marker abhi dastiyab nahi, is liye is jawab ka score nahi diya gaya." },
      ...(model ? [{ en: `Model answer: ${model.en}`, ur: `Namoona jawab: ${model.ur}` }] : []),
    ],
    fix: [{ en: "Compare your answer with the model answer. Did you cover each part?", ur: "Apne jawab ka namoona jawab se muqabla karein. Kya aap ne har hissa cover kiya?" }],
    follow: null,
  };
}

/** Sent with every question, so the AI marker itself also fails answers that mean nothing. */
const MEANING_RULE = "MARKING RULE: If the answer is random letters, nonsense, unrelated words or does not say anything meaningful about the question, the verdict is \"incorrect\" and no point is met, even if it contains some of the right keywords.";

type Call = { ok: true; result: EvalResult; latencyMs: number; meta: Record<string, unknown> | null } | { ok: false; error: string; latencyMs: number };

export async function markWritten(question: Bi | null, model: Bi | null, rubric: WrittenRubric, answer: string): Promise<Call> {
  const url = process.env.N8N_WRITTEN_URL!;
  const key = process.env.N8N_API_KEY!;
  const start = Date.now();
  const points = rubric.points.map((p, i) => ({ id: `p${i + 1}`, label: p.label.en }));
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify({ question: `${question?.en ?? ""}\n\n${MEANING_RULE}`, model_answer: model?.en ?? "", points, answer }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    const latencyMs = Date.now() - start;
    const j = (await r.json().catch(() => null)) as { verdict?: string; met?: string[]; note?: Bi; meta?: Record<string, unknown>; error?: string } | null;
    if (!r.ok || !j || j.error || !["correct", "partly", "incorrect"].includes(String(j.verdict))) return { ok: false, error: j?.error ?? `HTTP ${r.status}`, latencyMs };
    const met = new Set(j.met ?? []);
    const missing = rubric.points.filter((_, i) => !met.has(`p${i + 1}`));
    const shown: Bi[] = missing.map((p) => ({ en: `Your answer does not cover ${p.label.en}.`, ur: `Aap ke jawab mein ${p.label.ur} nahi hai.` }));
    if (j.note?.en) shown.unshift({ en: j.note.en, ur: j.note.ur || j.note.en });
    return { ok: true, result: { verdict: j.verdict as EvalResult["verdict"], confidence: 0.85, shown, fix: missing.map((p) => p.fix), follow: null }, latencyMs, meta: j.meta ?? null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), latencyMs: Date.now() - start };
  }
}
