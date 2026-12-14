// All Learn modules, by course slug, plus lookups used by course pages, labs ("Learn this
// concept"), the Ask Sathi assistant (real lesson references only) and the admin dashboard.
import type { LearnCourse, LearnLesson, LearnModule } from "./types";
import { EXCEL_LEARN } from "./excel";
import { CANVA_LEARN } from "./canva";
import { MARKETING_LEARN } from "./marketing";
import { FREELANCE_LEARN } from "./freelancing";

export const LEARN: LearnCourse[] = [EXCEL_LEARN, CANVA_LEARN, MARKETING_LEARN, FREELANCE_LEARN];

export const learnFor = (courseSlug: string): LearnCourse | undefined => LEARN.find((c) => c.slug === courseSlug);
export const allLessons = (): { course: string; module: LearnModule; lesson: LearnLesson }[] =>
  LEARN.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ course: c.slug, module: m, lesson: l }))));
export const findLesson = (id: string) => allLessons().find((x) => x.lesson.id === id);
export const lessonHref = (course: string, id: string) => `/learn/${course}/learn/${id}`;

/** Lessons whose tags match any of the given keywords (for "Learn this concept" links). */
export function lessonsForTags(tags: string[], course?: string, max = 3) {
  const want = tags.map((t) => t.toLowerCase());
  return allLessons()
    .filter((x) => (!course || x.course === course) && (x.lesson.tags ?? []).some((t) => want.includes(t.toLowerCase())))
    .slice(0, max);
}
export type { LearnCourse, LearnLesson, LearnModule } from "./types";
