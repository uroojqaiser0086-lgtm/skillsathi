// Design Studio content (Canva-style practice): lessons, What's Wrong With This Design,
// challenges A to E, the branding-package capstone and the daily brief.
// Attached to the Canva for Small Business course (see DESIGN_COURSE).
import type { DExercise } from "@/lib/design/exercise";
import { LESSONS } from "./lessons";
import { CAP, CHALLENGES, dailyExercise, pkDayIndex } from "./challenges";

export const DESIGN_COURSE = "canva-small-business";
export const DESIGN_EXERCISES: DExercise[] = [...LESSONS, ...CHALLENGES, CAP];
export function getDesignExercise(id: string): DExercise | undefined {
  const m = /^ds-daily-(\d{1,5})$/.exec(id);
  if (m) return dailyExercise(Number(m[1]));
  return DESIGN_EXERCISES.find((e) => e.id === id);
}
export const DESIGN_LEVELS = [
  { id: "beginner" as const, label: { en: "Beginner · Learn", ur: "Beginner · Seekhein" }, blurb: { en: "Text, hierarchy, colour and contrast, alignment, fonts.", ur: "Text, hierarchy, rang aur contrast, alignment, fonts." } },
  { id: "intermediate" as const, label: { en: "Intermediate · Practise", ur: "Intermediate · Practice" }, blurb: { en: "Real briefs: social posts, posters, brand kits.", ur: "Asal briefs: social posts, posters, brand kits." } },
  { id: "advanced" as const, label: { en: "Advanced · Apply", ur: "Advanced · Amal" }, blurb: { en: "Thumbnails, carousels and explaining your choices.", ur: "Thumbnails, carousels aur apne faislay samjhana." } },
];
export const DESIGN_RUBRIC: Record<string, { en: string; ur: string }> = {
  legibility: { en: "Legibility", ur: "Parhne ki sahulat" },
  layout: { en: "Layout", ur: "Layout" },
  hierarchy: { en: "Hierarchy", ur: "Hierarchy" },
  typography: { en: "Typography", ur: "Typography" },
  colour: { en: "Colour", ur: "Rang" },
  content: { en: "Brief", ur: "Brief" },
  brand: { en: "Brand consistency", ur: "Brand yaksaniyat" },
  logo: { en: "Logo", ur: "Logo" },
  fixes: { en: "Fixes", ur: "Durustiyan" },
  revisions: { en: "Client changes", ur: "Client tabdeeliyan" },
  spot: { en: "Spotting problems", ur: "Masle pehchanna" },
  rationale: { en: "Design reasoning", ur: "Design ki soch" },
};
export { dailyExercise, pkDayIndex };
