// Re-checks lab work that passed before random letters were caught. Only clear nonsense loses its
// pass: nothing else about an old result is judged again, and XP already earned is kept (the same
// rule as an admin grade change).
import { getActivity } from "@content/activities";
import { instanceFor } from "@/lib/activity/instance";
import { cleanAnswers, gradeItem, nonsenseCells } from "@/lib/activity/grade";
import { isGibberish } from "@/lib/quality/gibberish";
import { QUALITY_MSG } from "@/lib/quality/text";

export type OldPass = { lab: string; exercise_id: string; variant: number; percent: number; result: unknown; work?: unknown; insight?: string | null };
export type Revoked = { percent: number; result: Record<string, unknown> };

type Written = { score?: number; points?: number; notes?: unknown[] };
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** The corrected result when an old pass was nonsense; null when it stands. */
export function recheck(r: OldPass, userKey: string): Revoked | null {
  const old = obj(r.result);
  const mark = { recheckedFrom: { percent: r.percent, passed: true } };
  if (r.lab === "excel" || r.lab === "canva") {
    const bad = isGibberish(r.insight ?? "") && !!(r.insight ?? "").trim();
    const pages = (obj(r.work).pages as { els?: { type?: string; text?: string; hidden?: boolean }[] }[] | undefined) ?? [];
    const canvas = r.lab === "canva" && pages.some((p) => (p.els ?? []).some((e) => e.type === "text" && !e.hidden && !!e.text?.trim() && isGibberish(e.text)));
    if (!bad && !canvas) return null;
    const key = r.lab === "excel" ? "insight" : "rationale";
    const w = obj(old[key]) as Written;
    const possible = Number(old.possible) || 0;
    const lost = bad ? (w.score ?? 0) * (w.points ?? 0) : 0;
    const earned = Math.max(0, (Number(old.earned) || 0) - lost);
    const percent = possible ? Math.min(r.percent, Math.round((earned / possible) * 100)) : r.percent;
    const tasks = Array.isArray(old.tasks) ? old.tasks : [];
    return {
      percent,
      result: { ...old, ...mark, earned, percent, passed: false, ...(bad ? { [key]: { ...w, score: 0, notes: [QUALITY_MSG.gibberish] } } : {}), ...(canvas ? { tasks: [{ id: "gibberish-guard", ok: false, score: 0, points: 0, code: "empty", msg: QUALITY_MSG.gibberish }, ...tasks] } : {}) },
    };
  }
  const act = getActivity(r.exercise_id);
  if (!act) return null;
  const inst = instanceFor(act, userKey, r.variant);
  const answers = cleanAnswers(inst, r.work);
  const bad = inst.items.filter((it) => {
    const a = answers[it.id];
    if (it.k === "text") return typeof a === "string" && !!a.trim() && isGibberish(a);
    return it.k === "grid" && Array.isArray(a) && nonsenseCells(it, a as string[][]).length > 1;
  });
  if (!bad.length) return null;
  const fresh = new Map(bad.map((it) => [it.id, gradeItem(it, answers[it.id], { lab: act.lab })]));
  const before = Array.isArray(old.items) ? (old.items as { id: string; score: number; points: number }[]) : [];
  const items = before.length ? before.map((i) => fresh.get(i.id) ?? i) : [...fresh.values()];
  const possible = items.reduce((s, i) => s + i.points, 0);
  const earned = items.reduce((s, i) => s + i.score * i.points, 0);
  const percent = Math.min(r.percent, possible ? Math.round((earned / possible) * 100) : 0);
  return { percent, result: { ...old, ...mark, items, earned: Math.round(earned * 10) / 10, possible, percent, passed: false, blocked: true } };
}
