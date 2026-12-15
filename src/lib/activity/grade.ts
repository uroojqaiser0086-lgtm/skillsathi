// Grading for practice activities, plus helpers to write rules.
import type { Bi } from "@content/types";
import { QUALITY_MSG, qualityIssues } from "@/lib/quality/text";
import type { ActGrade, ActInstance, Activity, Answer, Answers, Item, ItemOutcome, Rule } from "./types";

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
export const normalise = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();

/** ctx.lab "freelance" adds platform-rule checks (off-platform payment, made-up experience). */
export function gradeItem(item: Item, ans: Answer | undefined, ctx: { lab?: string } = {}): ItemOutcome {
  const base = { id: item.id, points: item.points };
  if (item.k === "choice") {
    const picked = new Set(Array.isArray(ans) ? (ans as string[]) : typeof ans === "string" && ans ? [ans] : []);
    const right = item.correct.filter((c) => picked.has(c)).length;
    const wrong = [...picked].filter((p) => !item.correct.includes(p)).length;
    const score = item.multi ? Math.max(0, (right - wrong) / item.correct.length) : right === 1 && wrong === 0 ? 1 : 0;
    return { ...base, score, ok: score === 1, notes: [], explain: item.explain };
  }
  if (item.k === "number") {
    const n = Number(String(ans ?? "").replace(/[,\s%Rs$]/gi, ""));
    const ok = Number.isFinite(n) && String(ans ?? "").trim() !== "" && Math.abs(n - item.answer) <= item.tol;
    return { ...base, score: ok ? 1 : 0, ok, notes: ok ? [] : [{ ok: false, msg: { en: "Not quite. Recalculate step by step.", ur: "Bilkul nahi. Qadam ba qadam dobara hisaab lagayein." } }], explain: item.explain };
  }
  if (item.k === "text") {
    const t = typeof ans === "string" ? ans.slice(0, 4000) : "";
    const n = words(t);
    if (!n) return { ...base, score: 0, ok: false, notes: [{ ok: false, msg: { en: "Write your answer.", ur: "Apna jawab likhein." } }] };
    const total = item.rules.reduce((a, r) => a + r.weight, 0) || 1;
    const notes = item.rules.map((r) => {
      const ok = safeTest(r, t);
      return { ok, msg: ok ? r.label : r.fix };
    });
    let score = item.rules.reduce((a, r, i) => a + (notes[i].ok ? r.weight : 0), 0) / total;
    // Keywords aren't enough: rude or nonsensical text can't pass, however many rules it meets.
    const issues = qualityIssues(t, { freelance: ctx.lab === "freelance" });
    if (issues.length) {
      score = issues.includes("salad") || issues.includes("unsafe") ? 0 : Math.min(score, 0.5);
      return { ...base, score, ok: false, notes: [...issues.map((i) => ({ ok: false, msg: QUALITY_MSG[i] })), ...notes], blocker: QUALITY_MSG[issues[0]] };
    }
    if (n < item.minWords || n > item.maxWords) {
      score *= 0.7;
      notes.push({ ok: false, msg: n < item.minWords ? { en: `Too short: write at least ${item.minWords} words.`, ur: `Bohat mukhtasar: kam az kam ${item.minWords} alfaz.` } : { en: `Too long: keep it under ${item.maxWords} words. Longer isn't better.`, ur: `Bohat lamba: ${item.maxWords} alfaz se kam rakhein. Lamba behtar nahi.` } });
    }
    return { ...base, score, ok: score >= 0.999, notes };
  }
  const rows = Array.isArray(ans) ? (ans as string[][]).slice(0, item.rows).map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? "").slice(0, 300)) : [])) : [];
  while (rows.length < item.rows) rows.push(item.cols.map(() => ""));
  let checks;
  try {
    checks = item.check(rows);
  } catch {
    checks = [{ ok: false, score: 0, msg: { en: "Couldn't check this table.", ur: "Table check nahi ho saka." } }];
  }
  const score = checks.length ? checks.reduce((a, c) => a + (c.ok ? 1 : c.score), 0) / checks.length : 0;
  return { ...base, score, ok: checks.every((c) => c.ok), notes: checks.map((c) => ({ ok: c.ok, msg: c.msg })) };
}

function safeTest(r: Rule, t: string) {
  try {
    return r.test(t);
  } catch {
    return false;
  }
}

export function gradeActivity(act: Activity, inst: ActInstance, answers: Answers): ActGrade {
  const items = inst.items.map((it) => gradeItem(it, answers[it.id], { lab: act.lab }));
  const earned = items.reduce((a, i) => a + i.score * i.points, 0);
  const possible = items.reduce((a, i) => a + i.points, 0);
  const percent = possible ? Math.round((earned / possible) * 100) : 0;
  const blocked = items.some((i) => i.blocker);
  return { items, earned: Math.round(earned * 10) / 10, possible, percent, passed: percent >= act.passMark && !blocked, ...(blocked ? { blocked: true } : {}) };
}

/** Keeps only answers for known items, with size limits (server side). */
export function cleanAnswers(inst: ActInstance, raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const it of inst.items) {
    const v = r[it.id];
    if (it.k === "choice") out[it.id] = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 12).map((x) => x.slice(0, 30)) : typeof v === "string" ? v.slice(0, 30) : [];
    else if (it.k === "number" || it.k === "text") out[it.id] = typeof v === "string" ? v.slice(0, it.k === "text" ? 4000 : 40) : "";
    else out[it.id] = Array.isArray(v) ? v.slice(0, it.rows).map((row) => (Array.isArray(row) ? row.slice(0, it.cols.length).map((c) => String(c ?? "").slice(0, 300)) : [])) : [];
  }
  return out;
}

// ---------------------------------------------------------------- rule helpers
export const has = (...xs: string[]) => (t: string) => xs.some((x) => normalise(t).includes(x.toLowerCase()));
export const hasAll = (...xs: string[]) => (t: string) => xs.every((x) => normalise(t).includes(x.toLowerCase()));
export const hasNumber = (t: string) => /\d/.test(t);
export const not = (f: (t: string) => boolean) => (t: string) => !f(t);
export const rule = (id: string, weight: number, label: Bi, fix: Bi, test: (t: string) => boolean): Rule => ({ id, weight, label, fix, test });
export const B = (en: string, ur: string): Bi => ({ en, ur });
export const hashtags = (t: string) => (t.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.toLowerCase());
export const firstLine = (t: string) => t.trim().split(/\n/)[0] ?? "";
export const countWords = words;
