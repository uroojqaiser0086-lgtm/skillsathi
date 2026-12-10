// What went wrong in a lab attempt, read from its stored result (Excel, Design or activity
// grades), for the Mistake Gym and History. At most a few short lines.
import type { Bi } from "@content/types";

type Note = { ok?: boolean; msg?: Bi };
export function missesFrom(result: unknown, max = 4): Bi[] {
  const out: Bi[] = [];
  const r = (result ?? {}) as { tasks?: { ok?: boolean; msg?: Bi }[]; items?: { ok?: boolean; notes?: Note[]; explain?: Bi }[]; insight?: { notes?: Bi[]; score?: number }; rationale?: { notes?: Bi[]; score?: number } };
  for (const t of r.tasks ?? []) if (t && t.ok === false && t.msg?.en) out.push(t.msg);
  for (const it of r.items ?? []) {
    if (!it || it.ok !== false) continue;
    const n = (it.notes ?? []).find((x) => x && x.ok === false && x.msg?.en);
    if (n?.msg) out.push(n.msg);
    else if (it.explain?.en) out.push(it.explain);
  }
  for (const n of [...(r.insight?.score !== undefined && r.insight.score < 0.7 ? r.insight.notes ?? [] : []), ...(r.rationale?.score !== undefined && r.rationale.score < 0.7 ? r.rationale.notes ?? [] : [])]) if (n?.en) out.push(n);
  const seen = new Set<string>();
  return out.filter((b) => (seen.has(b.en) ? false : (seen.add(b.en), true))).slice(0, max);
}
