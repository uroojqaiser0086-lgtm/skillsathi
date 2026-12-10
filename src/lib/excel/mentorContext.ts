// What Sathi Excel Mentor sees: the exercise and task, the learner's own formulas and values
// around the task, the latest deterministic check, and mistakes from earlier attempts.
// Deterministic checks decide right or wrong; Sathi only explains, hints and advises.
import type { Exercise, Instance } from "./exercise";
import type { MentorRequest } from "./api";
import { SUPPORTED_FUNCTIONS } from "./engine";

const MISTAKE: Record<string, string> = {
  empty: "answer cell is empty",
  not_formula: "typed a value where a formula is needed",
  formula_error: "formula has an error",
  missing_function: "didn't use the function the task practises",
  wrong_value: "formula gives a different value",
  hardcoded: "typed the number into the formula (hardcoding)",
  wrong_reference: "formula points at wrong or fixed cells",
  absolute_reference: "needs $ to lock a cell",
  data_changed: "changed the source data",
  structure: "table structure or cleaning not right yet",
  chart: "chart missing, wrong type or no title",
  format: "formatting not applied",
};

export function excelMentorContext(ex: Exercise, inst: Instance, r: MentorRequest, pastCodes: string[]): string {
  const task = inst.tasks.find((t) => t.id === r.taskId);
  const lines: string[] = [];
  lines.push(`Exercise: ${ex.code} "${ex.title.en}" (${ex.level}, ${ex.kind}). Business: ${inst.business} (fictional).`);
  lines.push(`Brief: ${inst.brief.en}`);
  lines.push(`Sheets: ${inst.wb.sheets.map((s) => s.name).join(", ")}.`);
  lines.push(`All tasks: ${inst.tasks.map((t) => `${t.id}: ${t.title.en}`).join(" | ")}`);
  if (task) {
    lines.push(`Current task: ${task.title.en}. ${task.text.en}`);
    lines.push(`Target cells: ${(task.cells ?? []).join(", ") || "see task"}`);
    lines.push(`Built-in hints (already available to the learner, in order): ${task.hints.map((h, i) => `${i + 1}) ${h.en}`).join(" ")}`);
  }
  if (r.result) lines.push(`Latest automatic check: ${r.result.ok ? "correct" : `not yet (${MISTAKE[r.result.code ?? ""] ?? r.result.code ?? "unknown"})`}${r.result.got ? `, learner's value ${r.result.got}` : ""}.`);
  if (r.cells?.length) lines.push(`Learner's cells:\n${r.cells.slice(0, 12).map((c) => `${c.at}: ${c.input || "(empty)"}${c.input.startsWith("=") ? ` → shows ${c.shown}` : ""}`).join("\n")}`);
  if (r.grade) lines.push(`Last graded score: ${r.grade.percent}% (${r.grade.criteria.map((c) => `${c.name} ${c.percent}%`).join(", ")}).`);
  if (r.insight) lines.push(`Learner's written insights:\n"""${r.insight.slice(0, 1800)}"""`);
  if (pastCodes.length) lines.push(`Mistakes in earlier attempts: ${[...new Set(pastCodes)].slice(0, 6).map((c) => MISTAKE[c] ?? c).join("; ")}.`);
  lines.push(`Functions this spreadsheet supports: ${SUPPORTED_FUNCTIONS.join(", ")}. PivotTables are an educational summary that writes SUMIFS/COUNTIFS formulas. No macros, Power Query or dynamic arrays.`);
  return lines.join("\n");
}
