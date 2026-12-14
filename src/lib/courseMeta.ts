// Presentation details for each course (skills, practical lab, final project). The list of courses
// itself always comes from the database; unknown courses fall back to sensible defaults.
import type { Bi } from "./types";

export type CourseMeta = {
  skills: Bi[];
  lab: { href: string; label: Bi } | null;
  project: { href: string; label: Bi } | null;
  accent: string; // CSS colour used for the course's accents
};

const META: Record<string, CourseMeta> = {
  "excel-for-work": {
    skills: [{ en: "Formulas", ur: "Formulas" }, { en: "Lookups", ur: "Lookups" }, { en: "Pivot tables", ur: "Pivot tables" }, { en: "Dashboards", ur: "Dashboards" }],
    lab: { href: "/excel-lab", label: { en: "Excel Practicing Lab", ur: "Excel Practicing Lab" } },
    project: { href: "/excel-lab/xl-capstone", label: { en: "Sales dashboard capstone", ur: "Sales dashboard capstone" } },
    accent: "#1f8a5b",
  },
  "canva-small-business": {
    skills: [{ en: "Layout", ur: "Layout" }, { en: "Colour and type", ur: "Rang aur font" }, { en: "Social posts", ur: "Social posts" }, { en: "Branding", ur: "Branding" }],
    lab: { href: "/design-lab", label: { en: "Canva Design Studio", ur: "Canva Design Studio" } },
    project: { href: "/design-lab/ds-capstone", label: { en: "Branding package capstone", ur: "Branding package capstone" } },
    accent: "#7c5ce0",
  },
  "social-media-management": {
    skills: [{ en: "Content planning", ur: "Content planning" }, { en: "Community care", ur: "Community care" }, { en: "Paid ads", ur: "Paid ads" }, { en: "Analytics", ur: "Analytics" }],
    lab: { href: "/marketing-studio", label: { en: "Marketing Lab", ur: "Marketing Lab" } },
    project: { href: "/marketing-studio/mk-capstone", label: { en: "Campaign report capstone", ur: "Campaign report capstone" } },
    accent: "#e0663f",
  },
  "freelancing-basics": {
    skills: [{ en: "Profiles and gigs", ur: "Profile aur gigs" }, { en: "Proposals", ur: "Proposals" }, { en: "Client work", ur: "Client ka kaam" }, { en: "Safety", ur: "Hifazat" }],
    lab: { href: "/freelance", label: { en: "Freelancing Lab", ur: "Freelancing Lab" } },
    project: { href: "/freelance/readiness", label: { en: "Freelance readiness report", ur: "Freelance readiness report" } },
    accent: "#2f5fb3",
  },
};

export function courseMeta(slug: string): CourseMeta {
  return META[slug] ?? { skills: [], lab: null, project: null, accent: "var(--color-jade-600)" };
}

export const DIFFICULTY: Record<string, Bi> = {
  beginner: { en: "Beginner friendly", ur: "Beginner ke liye" },
  intermediate: { en: "Intermediate", ur: "Intermediate" },
  advanced: { en: "Advanced", ur: "Advanced" },
};
