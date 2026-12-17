// What Ask Sathi is allowed to recommend: real Learn lessons and real practice pages only.
// The model refers to them with tokens like [[lesson:le-xl-6-what]] or [[page:/excel-lab]];
// the app turns valid tokens into links and drops anything that doesn't exist.
import { allLessons, lessonHref, type LearnCourse } from "@content/learn";

export const SATHI_PAGES: { path: string; en: string }[] = [
  { path: "/dashboard", en: "Home" },
  { path: "/learn", en: "All courses" },
  { path: "/excel-lab", en: "Excel Practicing Lab" },
  { path: "/design-lab", en: "Canva Design Studio" },
  { path: "/marketing-studio", en: "Marketing Lab (Marketing Studio)" },
  { path: "/learn/social-media-management/lab", en: "Ads Manager simulator" },
  { path: "/freelance", en: "Freelancing Lab" },
  { path: "/freelance-practice", en: "Freelancing practice drills" },
  { path: "/projects", en: "Build a Business project" },
  { path: "/weekly", en: "Weekly challenge" },
  { path: "/portfolio", en: "My Portfolio" },
  { path: "/gym", en: "Mistake Gym" },
  { path: "/progress", en: "Progress" },
  { path: "/settings", en: "Settings (theme, dark mode, courses)" },
];

export function catalogText(courses?: string[], cat?: LearnCourse[]): string {
  const lessons = allLessons(cat).filter((x) => !courses?.length || courses.includes(x.course));
  return [
    "LESSONS (cite as [[lesson:ID]]):",
    ...lessons.map((x) => `- ${x.lesson.id}: ${x.lesson.title.en} (${x.course}, module "${x.module.title.en}")`),
    "PAGES (cite as [[page:PATH]]):",
    ...SATHI_PAGES.map((p) => `- ${p.path}: ${p.en}`),
  ].join("\n");
}

export type SathiLink = { kind: "lesson" | "page"; href: string; label: { en: string; ur: string } };

/** Replace valid tokens with the lesson or page name in the learner's language and return the links; invalid tokens are removed. */
export function resolveTokens(reply: string, cat?: LearnCourse[], lang: "en" | "ur" = "en"): { text: string; links: SathiLink[] } {
  const links: SathiLink[] = [];
  const lessons = new Map(allLessons(cat).map((x) => [x.lesson.id, x]));
  const text = reply.replace(/\[\[(lesson|page):([^\]\s]{1,80})\]\]/g, (_m, kind: string, ref: string) => {
    if (kind === "lesson") {
      const x = lessons.get(ref);
      if (!x) return "";
      if (!links.some((l) => l.href === lessonHref(x.course, ref))) links.push({ kind: "lesson", href: lessonHref(x.course, ref), label: x.lesson.title });
      return `“${x.lesson.title[lang]}”`;
    }
    const pg = SATHI_PAGES.find((p) => p.path === ref);
    if (!pg) return "";
    if (!links.some((l) => l.href === pg.path)) links.push({ kind: "page", href: pg.path, label: { en: pg.en, ur: pg.en } });
    return pg.en;
  });
  return { text: text.replace(/[ \t]{2,}/g, " ").trim(), links };
}
