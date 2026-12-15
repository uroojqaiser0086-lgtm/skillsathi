// What Sathi Design Mentor sees: the brief, the task, the automatic checks run on the server,
// and a precise text description of the page (positions, sizes, fonts, colours, contrast).
// When the endpoint supports images, a small JPEG of the page is sent as well.
import { FONTS, type Page } from "./model";
import { describe, palette, qualityChecks } from "./checks";
import type { DExercise, DInstance } from "./exercise";

export function designMentorContext(ex: DExercise, inst: DInstance, page: Page, pageIdx: number, taskId: string | undefined, rationale: string | undefined, sawImage: boolean, pastCodes: string[]): string {
  const task = inst.tasks.find((t) => t.id === taskId);
  const q = qualityChecks(page);
  const lines = [
    `Exercise: ${ex.code} "${ex.title.en}" (${ex.level}, ${ex.kind}). Client: ${inst.business} (fictional).`,
    `Brief: ${inst.brief.en}`,
    inst.kit ? `Brand kit: colours ${inst.kit.colours.join(", ")}; fonts ${inst.kit.fonts.map((f) => FONTS[f as keyof typeof FONTS]?.label ?? f).join(" + ")}; voice ${inst.kit.voice.en}.` : "",
    inst.feedback?.length ? `Client feedback to act on: ${inst.feedback.map((f) => `"${f.en}"`).join(" ")}` : "",
    task ? `Current task: ${task.title.en}. ${task.text.en}` : "",
    `Page ${pageIdx + 1} of ${inst.project.pages.length} (${page.name}).`,
    `Automatic checks on this page (decided by rules, not by you): ${Object.entries(q).map(([k, r]) => `${k} ${r.ok ? "OK" : "NOT OK: " + r.msg.en}`).join(" | ")}`,
    `Palette in use: ${palette(page).join(", ")}. Colour rule used everywhere in SkillSathi: 2-3 main colours; black, white and grey don't count. Give advice that matches this rule.`,
    `Page description (${sawImage ? "an image of the page is also attached" : "NO image attached: you only have this description, so don't claim to see the picture"}):\n${describe(page)}`,
    rationale ? `Learner's design rationale:\n"""${rationale.slice(0, 1800)}"""` : "",
    pastCodes.length ? `Problems in earlier attempts: ${[...new Set(pastCodes)].slice(0, 6).join(", ")}.` : "",
  ];
  return lines.filter(Boolean).join("\n");
}
