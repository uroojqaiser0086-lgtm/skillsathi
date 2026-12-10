// Excel Analytics Lab content: three levels of lessons, five challenges and a capstone.
// Attached to the Excel for Work course (see EXCEL_COURSE).
import type { Exercise } from "@/lib/excel/exercise";
import { BEGINNER } from "./beginner";
import { INTERMEDIATE } from "./intermediate";
import { ADVANCED } from "./advanced";
import { CHALLENGES } from "./challenges";
import { CAPSTONE, RUBRIC } from "./capstone";

export const EXCEL_COURSE = "excel-for-work";
export const EXCEL_EXERCISES: Exercise[] = [...BEGINNER, ...INTERMEDIATE, ...ADVANCED, ...CHALLENGES, CAPSTONE];
import { dayLabel, pkDayIndex } from "../design-lab/challenges";

// Daily Excel task: one lesson from the Beginner/Intermediate pool per day (Pakistan time), with
// fresh data per learner. XP once per day id; only today's or yesterday's can be submitted.
const DAILY_POOL = [...BEGINNER, ...INTERMEDIATE];
export const XL_DAILY_XP = 20;
export function dailyExcel(day: number): Exercise {
  const base = DAILY_POOL[((day % DAILY_POOL.length) + DAILY_POOL.length) % DAILY_POOL.length];
  return { ...base, id: `xl-daily-${day}`, code: "Daily", kind: "challenge", prereq: [], xp: XL_DAILY_XP, title: { en: `Daily task · ${dayLabel(day)}: ${base.title.en}`, ur: `Aaj ka kaam · ${dayLabel(day)}: ${base.title.ur}` } };
}
export const dailyOpen = (id: string, today = pkDayIndex()) => {
  const m = /^xl-daily-(\d{1,5})$/.exec(id);
  return !m || Number(m[1]) === today || Number(m[1]) === today - 1;
};
export function getExercise(id: string): Exercise | undefined {
  const m = /^xl-daily-(\d{1,5})$/.exec(id);
  if (m) return dailyExcel(Number(m[1]));
  return EXCEL_EXERCISES.find((e) => e.id === id);
}
export { pkDayIndex };
export const LEVELS = [
  { id: "beginner" as const, label: { en: "Beginner · Learn", ur: "Beginner · Seekhein" }, blurb: { en: "Cells, formatting, SUM to MAX, references, sort, filter and charts.", ur: "Cells, formatting, SUM se MAX, references, sort, filter aur charts." } },
  { id: "intermediate" as const, label: { en: "Intermediate · Practise", ur: "Intermediate · Practice" }, blurb: { en: "IF, SUMIFS, lookups, text and dates, cleaning messy data.", ur: "IF, SUMIFS, lookups, text aur dates, gande data ki safai." } },
  { id: "advanced" as const, label: { en: "Advanced · Apply", ur: "Advanced · Amal" }, blurb: { en: "Pivot summaries, profit analysis, dashboards and recommendations.", ur: "Pivot summaries, profit tajziya, dashboards aur recommendations." } },
];
export { RUBRIC };
