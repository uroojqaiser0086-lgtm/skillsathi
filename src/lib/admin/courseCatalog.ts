// Everything a course contains, for the admin console: Learn lessons, lab exercises and challenges,
// simulations and the final project, each with the page that opens it. Admins open them in
// Admin Preview, so nothing is locked and nothing is recorded.
import { learnFor, lessonHref, type LearnCourse } from "@content/learn";
import { EXCEL_EXERCISES } from "@content/excel-lab";
import { DESIGN_EXERCISES } from "@content/design-lab";
import { ACTIVITIES } from "@content/activities";
import { CHALLENGES } from "@content/lab";
import type { Bi } from "@/lib/types";

export type Level = "beginner" | "intermediate" | "advanced" | "final";
export type CatalogItem = { id: string; title: Bi; level: Level; href: string };
export type CourseCatalog = {
  /** practice_attempts.lab / lab_certificates.lab for this course's lab */
  lab: string | null;
  finalId: string | null;
  final: { href: string; title: Bi } | null;
  exercises: CatalogItem[];
  simulations: { title: Bi; href: string }[];
};

const lvl = (id: string, level: string): Level => (/capstone/.test(id) ? "final" : (level as Level));

export function courseCatalog(slug: string): CourseCatalog {
  switch (slug) {
    case "excel-for-work":
      return {
        lab: "excel",
        finalId: "xl-capstone",
        final: { href: "/excel-lab/xl-capstone", title: { en: "Sales dashboard capstone", ur: "Sales dashboard capstone" } },
        exercises: EXCEL_EXERCISES.map((e) => ({ id: e.id, title: e.title, level: lvl(e.id, e.level), href: `/excel-lab/${e.id}` })),
        simulations: [
          { title: { en: "Excel Practicing Lab", ur: "Excel Practicing Lab" }, href: "/excel-lab" },
          { title: { en: "Free sandbox spreadsheet", ur: "Sandbox spreadsheet" }, href: "/excel-lab/sandbox" },
        ],
      };
    case "canva-small-business":
      return {
        lab: "canva",
        finalId: "ds-capstone",
        final: { href: "/design-lab/ds-capstone", title: { en: "Branding package capstone", ur: "Branding package capstone" } },
        exercises: DESIGN_EXERCISES.map((e) => ({ id: e.id, title: e.title, level: lvl(e.id, e.level), href: `/design-lab/${e.id}` })),
        simulations: [
          { title: { en: "Canva Design Studio", ur: "Canva Design Studio" }, href: "/design-lab" },
          { title: { en: "Free design studio", ur: "Free design studio" }, href: "/design-lab/studio" },
        ],
      };
    case "social-media-management":
      return {
        lab: "marketing",
        finalId: "mk-capstone",
        final: { href: "/marketing-studio/mk-capstone", title: { en: "Campaign report capstone", ur: "Campaign report capstone" } },
        exercises: [
          ...ACTIVITIES.filter((a) => a.lab === "marketing").map((a) => ({ id: a.id, title: a.title, level: lvl(a.id, a.level), href: `/marketing-studio/${a.id}` })),
          ...CHALLENGES.map((c) => ({ id: c.slug, title: c.title, level: c.level as Level, href: `/learn/social-media-management/lab/${c.platform}?challenge=${c.slug}` })),
        ],
        simulations: [
          { title: { en: "Marketing Studio", ur: "Marketing Studio" }, href: "/marketing-studio" },
          { title: { en: "Facebook Ads simulator", ur: "Facebook Ads simulator" }, href: "/learn/social-media-management/lab" },
        ],
      };
    case "freelancing-basics":
      return {
        lab: "freelance",
        finalId: null,
        final: { href: "/freelance/readiness", title: { en: "Freelance readiness report", ur: "Freelance readiness report" } },
        exercises: ACTIVITIES.filter((a) => a.lab === "freelance").map((a) => ({ id: a.id, title: a.title, level: lvl(a.id, a.level), href: `/freelance-practice/${a.id}` })),
        simulations: [
          { title: { en: "Freelancing Lab marketplace", ur: "Freelancing Lab marketplace" }, href: "/freelance" },
          { title: { en: "Profile builder", ur: "Profile builder" }, href: "/freelance/profile" },
          { title: { en: "Gigs", ur: "Gigs" }, href: "/freelance/gigs" },
          { title: { en: "Job search and proposals", ur: "Jobs aur proposals" }, href: "/freelance/jobs" },
          { title: { en: "Contracts with AI clients", ur: "AI clients ke contracts" }, href: "/freelance/contracts" },
        ],
      };
    default:
      return { lab: null, finalId: null, final: null, exercises: [], simulations: [] };
  }
}

export function learnLessonIds(slug: string, cat?: LearnCourse[]): string[] {
  return learnFor(slug, cat)?.modules.flatMap((m) => m.lessons.map((l) => l.id)) ?? [];
}

export { learnFor, lessonHref };
