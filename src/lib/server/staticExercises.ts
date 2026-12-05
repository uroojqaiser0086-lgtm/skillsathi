import "server-only";
import { COURSES } from "@content/index";
import type { ExerciseDef } from "@content/types";

/** Find an exercise (with its answer) in the static content files. Server only. */
export function findStaticExercise(slug: string): (ExerciseDef & { lessonSlug: string }) | null {
  for (const c of COURSES)
    for (const m of c.modules)
      for (const l of m.lessons)
        for (const e of l.exercises) if (e.slug === slug) return { ...e, lessonSlug: l.slug };
  return null;
}
