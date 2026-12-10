// One catalogue of every practical exercise across the four courses and the cross-course
// project, used by the course level view, My Portfolio, competency reports and admin metrics.
import type { Bi } from "@content/types";
import { EXCEL_EXERCISES } from "@content/excel-lab";
import { DESIGN_EXERCISES } from "@content/design-lab";
import { MARKETING_ACTIVITIES } from "@content/marketing-studio";
import { FREELANCE_ACTIVITIES } from "@content/freelance/activities";
import { CROSS_ACTIVITIES } from "@content/cross";

export type Lab = "excel" | "canva" | "marketing" | "freelance" | "cross";
export type Level = "beginner" | "intermediate" | "advanced";
export type CatItem = { id: string; lab: Lab; course: string | null; level: Level; kind: string; code: string; title: Bi; skills: string[]; passMark: number; href: string };

export const LAB_META: Record<Lab, { label: Bi; course: string | null; base: string }> = {
  excel: { label: { en: "Excel Analytics Lab", ur: "Excel Analytics Lab" }, course: "excel-for-work", base: "/excel-lab" },
  canva: { label: { en: "Design Studio", ur: "Design Studio" }, course: "canva-small-business", base: "/design-lab" },
  marketing: { label: { en: "Marketing Studio", ur: "Marketing Studio" }, course: "social-media-management", base: "/marketing-studio" },
  freelance: { label: { en: "Freelancing practice", ur: "Freelancing practice" }, course: "freelancing-basics", base: "/freelance-practice" },
  cross: { label: { en: "Build a Business", ur: "Business banayein" }, course: null, base: "/projects" },
};

type Src = { id: string; level: Level; kind: string; code: string; title: Bi; skills: string[]; passMark: number };
const add = (lab: Lab, xs: Src[]): CatItem[] => xs.filter((x) => x.kind !== "daily").map((x) => ({ id: x.id, lab, course: LAB_META[lab].course, level: x.level, kind: x.kind === "wrong" ? "lesson" : x.kind, code: x.code, title: x.title, skills: x.skills, passMark: x.passMark, href: `${LAB_META[lab].base}/${x.id}` }));

export const CATALOG: CatItem[] = [
  ...add("excel", EXCEL_EXERCISES),
  ...add("canva", DESIGN_EXERCISES),
  ...add("marketing", MARKETING_ACTIVITIES),
  ...add("freelance", FREELANCE_ACTIVITIES),
  ...add("cross", CROSS_ACTIVITIES),
];
export const catItem = (id: string) => CATALOG.find((c) => c.id === id);
export const labOf = (id: string): Lab | null => catItem(id)?.lab ?? (id.startsWith("wk-") ? null : null);
