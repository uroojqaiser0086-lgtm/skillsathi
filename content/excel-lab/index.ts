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
export const getExercise = (id: string) => EXCEL_EXERCISES.find((e) => e.id === id);
export const LEVELS = [
  { id: "beginner" as const, label: { en: "Beginner · Learn", ur: "Beginner · Seekhein" }, blurb: { en: "Cells, formatting, SUM to MAX, references, sort, filter and charts.", ur: "Cells, formatting, SUM se MAX, references, sort, filter aur charts." } },
  { id: "intermediate" as const, label: { en: "Intermediate · Practise", ur: "Intermediate · Practice" }, blurb: { en: "IF, SUMIFS, lookups, text and dates, cleaning messy data.", ur: "IF, SUMIFS, lookups, text aur dates, gande data ki safai." } },
  { id: "advanced" as const, label: { en: "Advanced · Apply", ur: "Advanced · Amal" }, blurb: { en: "Pivot summaries, profit analysis, dashboards and recommendations.", ur: "Pivot summaries, profit tajziya, dashboards aur recommendations." } },
];
export { RUBRIC };
