// What Sathi sees for a practice activity: the brief, the data shown, the question, the
// learner's answer and which rules it meets. Rules decide the score; Sathi explains.
import type { ActInstance, Activity, Answers, Block } from "./types";
import { gradeItem } from "./grade";

function blockText(b: Block): string {
  if (b.k === "text") return b.body.en;
  if (b.k === "metrics") return b.items.map((m) => `${m.label.en}: ${m.value}`).join("; ");
  if (b.k === "table") return `${b.title?.en ?? "Table"}: ${b.head.join(" | ")}\n${b.rows.map((r) => r.join(" | ")).join("\n")}`;
  if (b.k === "messages") return `${b.title?.en ?? "Messages"}:\n${b.items.map((m) => `${m.from}: ${m.text}`).join("\n")}`;
  return `${b.title.en}: ${b.labels.map((l, i) => `${l} ${b.series.map((s) => s.values[i]).join("/")}`).join(", ")}`;
}

export function activityContext(a: Activity, inst: ActInstance, answers: Answers, itemId?: string): string {
  const lines = [`Activity: ${a.code} "${a.title.en}" (${a.lab} lab, ${a.level}, ${a.kind}). Business: ${inst.business} (fictional, Pakistan).`, `Brief: ${inst.brief.en}`];
  if (inst.blocks.length) lines.push(`Data shown to the learner:\n${inst.blocks.map(blockText).join("\n").slice(0, 3500)}`);
  const items = itemId ? inst.items.filter((i) => i.id === itemId) : inst.items;
  for (const it of items.slice(0, 6)) {
    const ans = answers[it.id];
    const g = gradeItem(it, ans);
    const shown = typeof ans === "string" ? ans : Array.isArray(ans) ? JSON.stringify(ans).slice(0, 1200) : "(no answer)";
    lines.push(`Question "${it.q.en}" (${it.k}). Learner's answer: ${shown.slice(0, 1500) || "(empty)"}. Automatic check: ${Math.round(g.score * 100)}%${g.notes.length ? `; ${g.notes.map((n) => `${n.ok ? "OK" : "MISSING"}: ${n.msg.en}`).join("; ")}` : ""}.${it.k === "choice" || it.k === "number" ? " (Do not reveal the correct option or number; explain the reasoning.)" : ""}`);
  }
  return lines.join("\n");
}
