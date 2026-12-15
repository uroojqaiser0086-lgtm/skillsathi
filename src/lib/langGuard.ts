// Keeps AI text in the learner's chosen language. Roman Urdu must use Latin letters, so any
// Urdu/Arabic-script text is treated as the wrong language in both modes.
export type Lang = "en" | "ur";

const URDU_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

export function hasUrduScript(s: string): boolean {
  return URDU_SCRIPT.test(s);
}

/** Instruction sent with every AI request, added to the context the workflow already reads. */
export function languageInstruction(lang: Lang): string {
  return lang === "ur"
    ? "LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \"Yeh formula sahi hai\"). Never use Urdu or Arabic script. Keep technical terms in English."
    : "LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.";
}

/** Removes lines (or sentences inside a line) written in Urdu script. Returns "" if nothing is left. */
export function stripUrduScript(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      if (!hasUrduScript(line)) return line;
      const kept = line.split(/(?<=[.!?۔؟])\s+/).filter((s) => !hasUrduScript(s));
      return kept.join(" ").trim();
    })
    .filter((line, i, all) => line.trim() !== "" || (i > 0 && all[i - 1].trim() !== ""))
    .join("\n")
    .trim();
}

/** Marking feedback comes as an English/Roman Urdu pair. Urdu script in the Roman Urdu half falls back to English. */
export function cleanPair(en: string, ur: string): { en: string; ur: string } {
  const cleanEn = hasUrduScript(en) ? stripUrduScript(en) || en : en;
  const cleanUr = hasUrduScript(ur) ? cleanEn : ur;
  return { en: cleanEn, ur: cleanUr };
}
