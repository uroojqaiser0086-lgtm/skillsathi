// Turns the AI's row-by-row look at a table of ideas into the grade (see lib/server/ideaMarker).
import type { Bi } from "@content/types";
import type { ActGrade, Activity, Answer, Item } from "./types";

type Grid = Extract<Item, { k: "grid" }>;
export type IdeaRow = { row: number; text: string; idea: string };

/** The filled rows as one line of text each, or none when the table has no free-text column. */
export function ideaRows(it: Grid, ans: Answer | undefined): IdeaRow[] {
  const free = it.cols.map((c, j) => ({ c, j })).filter(({ c }) => !c.options && !["amount", "usd"].includes(c.id));
  if (!free.length || !Array.isArray(ans)) return [];
  const main = free.find(({ c }) => ["idea", "why", "what"].includes(c.id)) ?? free[0];
  const max = Math.floor(1900 / it.rows) - 10;
  return (ans as string[][])
    .slice(0, Math.min(12, it.rows))
    .map((r, row) => ({ row, idea: String(r?.[main.j] ?? "").trim(), text: it.cols.map((c, j) => (String(r?.[j] ?? "").trim() ? `${c.label.en}: ${String(r[j]).trim()}` : "")).filter(Boolean).join(" | ").replace(/\s+/g, " ").slice(0, max) }))
    .filter((r) => r.idea);
}

const cut = (t: string) => (t.length > 40 ? `${t.slice(0, 40)}…` : t);

/** met: rows the AI accepted ("r1", "r2"...), or null when the AI couldn't be asked. */
export function applyIdeaReview(act: Activity, g: ActGrade, itemId: string, rows: IdeaRow[], met: Set<string> | null): ActGrade {
  const weak = met ? rows.filter((r) => !met.has(`r${r.row + 1}`)) : [];
  const items = g.items.map((o) => {
    if (o.id !== itemId) return o;
    if (!met) return { ...o, notes: [...o.notes, { ok: true, msg: { en: "Scored by the automatic rules only: Sathi couldn't read your ideas just now.", ur: "Score sirf automatic rules se: Sathi abhi aap ke ideas nahi parh saka." } }] };
    if (!weak.length) return { ...o, notes: [...o.notes, { ok: true, msg: { en: "Sathi read every row: your ideas are specific and fit the business.", ur: "Sathi ne har row parhi: aap ke ideas wazeh hain aur business ke mutabiq hain." } }] };
    const score = o.score * ((rows.length - weak.length) / rows.length);
    const tooMany = weak.length / rows.length > 0.3;
    const notes = weak.slice(0, 7).map((r) => ({
      ok: false,
      msg: {
        en: `Row ${r.row + 1}: "${cut(r.idea)}" is too vague or doesn't fit this business. Say exactly what people will see or get.`,
        ur: `Row ${r.row + 1}: "${cut(r.idea)}" bohat aam hai ya is business ke mutabiq nahi. Bilkul wazeh likhein log kya dekhenge ya payenge.`,
      } as Bi,
    }));
    const blocker: Bi = { en: `${weak.length} of ${rows.length} rows are weak ideas. Make them specific to this business.`, ur: `${rows.length} mein se ${weak.length} rows kamzor ideas hain. Inhein is business ke mutabiq wazeh karein.` };
    return { ...o, score, ok: false, notes: [...notes, ...o.notes], ...(tooMany ? { blocker } : {}) };
  });
  const earned = items.reduce((a, i) => a + i.score * i.points, 0);
  const percent = g.possible ? Math.round((earned / g.possible) * 100) : 0;
  const blocked = items.some((i) => i.blocker);
  return { items, possible: g.possible, earned: Math.round(earned * 10) / 10, percent, passed: percent >= act.passMark && !blocked, ...(blocked ? { blocked: true } : {}) };
}
