// All Learn modules, by course slug, plus lookups used by course pages, labs ("Learn this
// concept"), the Ask Sathi assistant (real lesson references only) and the admin dashboard.
//
// The lessons written in code are the base catalogue. Admins can edit, add, reorder, draft,
// publish or archive modules and lessons from the admin console; those changes live in the
// database (learn_modules / learn_lessons) and are merged on top with mergeLearn(). In the browser
// the merged catalogue replaces the base one via setLearnCatalog(); on the server, callers pass
// the merged catalogue explicitly (see src/lib/server/learnCatalog.ts), so drafts never leak.
import type { LearnCourse, LearnLesson, LearnModule } from "./types";
import { EXCEL_LEARN } from "./excel";
import { CANVA_LEARN } from "./canva";
import { MARKETING_LEARN } from "./marketing";
import { FREELANCE_LEARN } from "./freelancing";

/** The lessons as written in code. */
export const LEARN_BASE: LearnCourse[] = [EXCEL_LEARN, CANVA_LEARN, MARKETING_LEARN, FREELANCE_LEARN];
/** @deprecated use learnCatalog() — kept for existing imports; always the code catalogue. */
export const LEARN = LEARN_BASE;

let CURRENT: LearnCourse[] = LEARN_BASE;
/** Browser only: swap in the merged catalogue (admin edits). */
export function setLearnCatalog(c: LearnCourse[]) {
  CURRENT = c;
}
export const learnCatalog = () => CURRENT;

export const learnFor = (courseSlug: string, cat: LearnCourse[] = CURRENT): LearnCourse | undefined => cat.find((c) => c.slug === courseSlug);
export const allLessons = (cat: LearnCourse[] = CURRENT): { course: string; module: LearnModule; lesson: LearnLesson }[] =>
  cat.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ course: c.slug, module: m, lesson: l }))));
export const findLesson = (id: string, cat: LearnCourse[] = CURRENT) => allLessons(cat).find((x) => x.lesson.id === id);
export const lessonHref = (course: string, id: string) => `/learn/${course}/learn/${id}`;

/** Lessons whose tags match any of the given keywords (for "Learn this concept" links). */
export function lessonsForTags(tags: string[], course?: string, max = 3, cat: LearnCourse[] = CURRENT) {
  const want = tags.map((t) => t.toLowerCase());
  return allLessons(cat)
    .filter((x) => (!course || x.course === course) && (x.lesson.tags ?? []).some((t) => want.includes(t.toLowerCase())))
    .slice(0, max);
}

// ---------------------------------------------------------------- admin edits

export type ContentStatus = "draft" | "published" | "archived";
export type ModuleRow = { id: string; course_slug: string; title: LearnModule["title"]; blurb: LearnModule["blurb"]; sort: number; status: ContentStatus };
export type LessonRow = { id: string; course_slug: string; module_id: string; sort: number; status: ContentStatus; data: LearnLesson };
/** Where a lesson or module comes from, for the admin editor. */
export type Origin = "code" | "edited" | "new";
export type MergedLesson = LearnLesson & { status?: ContentStatus; origin?: Origin; sort?: number; moduleId?: string };
export type MergedModule = Omit<LearnModule, "lessons"> & { status: ContentStatus; sort: number; origin: Origin; lessons: MergedLesson[] };

/**
 * Code catalogue + database rows. A row with a code id overrides it; a new id adds it. Archived
 * items are always hidden; drafts are included only for admins (includeDrafts).
 */
export function mergeLearn(modules: ModuleRow[], lessons: LessonRow[], includeDrafts: boolean, includeArchived = false): LearnCourse[] {
  const show = (s: ContentStatus) => s === "published" || (includeDrafts && s === "draft") || (includeArchived && s === "archived");
  return LEARN_BASE.map((course) => {
    const mods = new Map<string, MergedModule>();
    course.modules.forEach((m, i) => mods.set(m.id, { ...m, status: "published", sort: (i + 1) * 10, origin: "code", lessons: [] }));
    for (const r of modules.filter((r) => r.course_slug === course.slug)) {
      const base = mods.get(r.id);
      mods.set(r.id, { id: r.id, title: r.title, blurb: r.blurb, lessons: [], status: r.status, sort: r.sort, origin: base ? "edited" : "new" });
    }
    type L = LearnLesson & { status: ContentStatus; origin: Origin; sort: number; moduleId: string };
    const ls = new Map<string, L>();
    course.modules.forEach((m) => m.lessons.forEach((l, i) => ls.set(l.id, { ...l, status: "published", origin: "code", sort: (i + 1) * 10, moduleId: m.id })));
    for (const r of lessons.filter((r) => r.course_slug === course.slug)) {
      const base = ls.get(r.id);
      ls.set(r.id, { ...r.data, id: r.id, status: r.status, origin: base ? "edited" : "new", sort: r.sort, moduleId: r.module_id });
    }
    for (const l of ls.values()) {
      if (!show(l.status)) continue;
      const m = mods.get(l.moduleId);
      if (m) m.lessons.push(l);
    }
    const out = [...mods.values()].filter((m) => show(m.status)).sort((a, b) => a.sort - b.sort);
    for (const m of out) m.lessons.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    return { slug: course.slug, modules: out };
  });
}

export type { LearnCourse, LearnLesson, LearnModule } from "./types";

/** Module and lesson counts for a course, from one place (landing page, /learn, course page). */
export function courseOutline(courseSlug: string, cat: LearnCourse[] = CURRENT) {
  const c = learnFor(courseSlug, cat);
  const modules = (c?.modules ?? []).map((m) => ({ id: m.id, title: m.title, lessons: m.lessons.length }));
  return { modules, moduleCount: modules.length, lessonCount: modules.reduce((a, m) => a + m.lessons, 0) };
}
