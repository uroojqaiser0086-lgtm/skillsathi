// One way to work out course progress, used by My learning, the courses overview, course pages,
// History, the Mistake Gym, Settings and the dashboard. It reads the same saved data as the Journey
// map and the Portfolio: Learn lessons done, graded practice passed and lab tasks passed.
import { learnFor } from "@content/learn";
import type { Bi, CourseChoice, LessonProgress, PublicCourse, Submission } from "@/lib/types";
import { courseCompletion, masteryByModule } from "@/lib/path";
import { CATALOG, LAB_META, type Lab } from "@/lib/portfolio/catalog";
import type { Best } from "@/lib/portfolio/report";

export type Part = { done: number; total: number };
export type CourseProgress = { slug: string; learn: Part; graded: Part; lab: Part; done: number; total: number; pct: number; lessonsPct: number; started: boolean };
export type SavedProgress = { progress: Record<string, LessonProgress>; learnDone: Set<string>; best: Record<string, Best> };

const pct = (x: Part) => (x.total ? Math.round((x.done / x.total) * 100) : 0);
export const labOfCourse = (slug: string): Lab | undefined => (Object.keys(LAB_META) as Lab[]).find((l) => LAB_META[l].course === slug);

export function courseProgress(course: PublicCourse, s: SavedProgress): CourseProgress {
  const lessons = learnFor(course.slug)?.modules.flatMap((m) => m.lessons) ?? [];
  const learn = { done: lessons.filter((l) => s.learnDone.has(l.id)).length, total: lessons.length };
  const g = courseCompletion(course, s.progress);
  const graded = { done: g.done, total: g.total };
  const lab = labOfCourse(course.slug);
  const tasks = lab ? CATALOG.filter((c) => c.lab === lab) : [];
  const labs = { done: tasks.filter((c) => s.best[c.id]?.passed).length, total: tasks.length };
  const all = { done: learn.done + graded.done + labs.done, total: learn.total + graded.total + labs.total };
  const started = all.done > 0 || tasks.some((c) => s.best[c.id]) || course.modules.some((m) => m.lessons.some((l) => s.progress[l.id]));
  // a started course never shows 0%
  return { slug: course.slug, learn, graded, lab: labs, ...all, pct: all.done ? Math.max(1, pct(all)) : 0, lessonsPct: pct({ done: learn.done + graded.done, total: learn.total + graded.total }), started };
}

export type TopicRow = { id: string; title: Bi; kind: "lessons" | "practice" | "lab"; value: number; note: string };

/** Mastery by topic: Learn modules, graded practice modules and lab skills, the ones with progress first. */
export function topicRows(course: PublicCourse, s: SavedProgress, subs: Submission[]): TopicRow[] {
  const rows: TopicRow[] = [];
  for (const m of learnFor(course.slug)?.modules ?? []) {
    const x = { done: m.lessons.filter((l) => s.learnDone.has(l.id)).length, total: m.lessons.length };
    rows.push({ id: `l:${m.id}`, title: m.title, kind: "lessons", value: pct(x), note: `${x.done}/${x.total}` });
  }
  for (const m of masteryByModule([course], subs)) rows.push({ id: `g:${m.module.id}`, title: m.module.title, kind: "practice", value: m.mastery, note: `${m.attempted}/${m.total}` });
  const lab = labOfCourse(course.slug);
  if (lab)
    for (const c of CATALOG.filter((x) => x.lab === lab)) {
      const b = s.best[c.id];
      if (b) rows.push({ id: `t:${c.id}`, title: c.title, kind: "lab", value: b.best, note: b.passed ? "✓" : "" });
    }
  return rows.map((r, i) => [r, i] as const).sort(([a, i], [b, j]) => Number(b.value > 0) - Number(a.value > 0) || i - j).map(([r]) => r);
}

/**
 * Is the learner enrolled? What they chose wins. A course they never chose or removed, but have
 * worked in, counts as theirs too, so Settings never offers "Add" for a course they are already doing.
 */
export function isEnrolled(slug: string, choices: CourseChoice[], cp?: CourseProgress): boolean {
  const c = choices.find((x) => x.courseSlug === slug);
  return c ? c.active : Boolean(cp?.started);
}
