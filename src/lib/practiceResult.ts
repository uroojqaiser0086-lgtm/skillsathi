// Session result for a graded practice lesson, from the learner's LATEST answer to each exercise
// in this session. Used for Admin Preview, where answers are graded but never saved, so the
// server can't work out completion (it uses saved best scores).
import { SCORE_BY_VERDICT, type Verdict } from "@/config/scoring";

export type SessionAnswer = { ok: boolean; verdict?: Verdict } | null | undefined;

export function sessionResult(exerciseIds: string[], latest: Record<string, SessionAnswer>): { completed: boolean; score: number | null; allCorrect: boolean } {
  if (!exerciseIds.length) return { completed: false, score: null, allCorrect: false };
  const scores: number[] = [];
  for (const id of exerciseIds) {
    const r = latest[id];
    const s = r && r.ok && r.verdict ? SCORE_BY_VERDICT[r.verdict] : null;
    if (s === null || s === undefined) return { completed: false, score: null, allCorrect: false };
    scores.push(s);
  }
  return { completed: true, score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), allCorrect: scores.every((s) => s === 100) };
}
