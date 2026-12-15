// Learning path rules shared by the dashboard, path, progress and history pages.
import type { LessonProgress, PublicCourse, PublicLesson, PublicModule, Submission } from "./types";

export type LessonState = "locked" | "available" | "completed";

/** A lesson is available when it is the first in its course or the one before it is completed. */
/**
 * Lesson unlocking. By default a lesson opens when the one before it is complete. An admin can set
 * prerequisites for a lesson (Admin console → Access & Difficulty); then it opens when all of those
 * are complete instead. unlockAll (Admin Preview or "Sequential: OFF") opens everything.
 */
export function lessonStates(course: PublicCourse, progress: Record<string, LessonProgress>, unlockAll = false, prereqs: Record<string, string[]> = {}): Map<string, LessonState> {
  const out = new Map<string, LessonState>();
  let prevDone = true;
  const isDone = (id: string) => progress[id]?.status === "completed";
  for (const m of course.modules)
    for (const l of m.lessons) {
      const done = isDone(l.id);
      const custom = prereqs[l.id];
      const open = custom ? custom.every(isDone) : prevDone;
      out.set(l.id, done ? "completed" : open || unlockAll ? "available" : "locked");
      prevDone = done;
    }
  return out;
}

export function flatLessons(course: PublicCourse): { module: PublicModule; lesson: PublicLesson }[] {
  return course.modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
}

export function nextLesson(course: PublicCourse, progress: Record<string, LessonProgress>, prereqs: Record<string, string[]> = {}) {
  const states = lessonStates(course, progress, false, prereqs);
  return flatLessons(course).find(({ lesson }) => states.get(lesson.id) === "available") ?? null;
}

export function courseCompletion(course: PublicCourse, progress: Record<string, LessonProgress>) {
  const all = flatLessons(course);
  const done = all.filter(({ lesson }) => progress[lesson.id]?.status === "completed").length;
  return { done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 0 };
}

/** Best score (0-100) per exercise, ignoring unsure answers. */
export function bestScores(subs: Submission[]): Map<string, { score: number; lessonId: string }> {
  const m = new Map<string, { score: number; lessonId: string }>();
  for (const s of subs) {
    if (s.score === null) continue;
    const cur = m.get(s.exerciseId);
    if (!cur || s.score > cur.score) m.set(s.exerciseId, { score: s.score, lessonId: s.lessonId });
  }
  return m;
}

export type Mastery = {
  module: PublicModule;
  course: PublicCourse;
  /** Share of all module exercises mastered, 0-100. */
  mastery: number;
  /** Average best score on the exercises tried, 0-100, or null if none tried. */
  attemptedAvg: number | null;
  attempted: number;
  total: number;
};

export function masteryByModule(courses: PublicCourse[], subs: Submission[]): Mastery[] {
  const best = bestScores(subs);
  const out: Mastery[] = [];
  for (const course of courses)
    for (const module of course.modules) {
      const lessonIds = new Set(module.lessons.map((l) => l.id));
      const total = module.lessons.reduce((a, l) => a + l.exerciseCount, 0);
      const scores = [...best.values()].filter((b) => lessonIds.has(b.lessonId)).map((b) => b.score);
      const sum = scores.reduce((a, b) => a + b, 0);
      out.push({
        module,
        course,
        mastery: total ? Math.round(sum / total) : 0,
        attemptedAvg: scores.length ? Math.round(sum / scores.length) : null,
        attempted: scores.length,
        total,
      });
    }
  return out;
}

/** Topics where the learner has tried something and is scoring under 70 on average. */
export function weakAreas(m: Mastery[]): Mastery[] {
  return m.filter((x) => x.attemptedAvg !== null && x.attemptedAvg < 70).sort((a, b) => (a.attemptedAvg ?? 0) - (b.attemptedAvg ?? 0));
}

export function lessonHref(course: PublicCourse, lesson: PublicLesson) {
  return `/learn/${course.slug}/${lesson.slug}`;
}
