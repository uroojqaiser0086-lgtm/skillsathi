// courseService: loads course content for pages. Server only, so correct
// answers and rubrics never reach the browser.
// - Supabase mode: reads courses, modules, lessons and the learner_exercises view
//   (which has no answer or rubric columns) with the signed-in user's session.
// - Demo mode: reads the static files in /content and strips the answers.
import "server-only";
import { COURSES } from "@content/index";
import type { CourseDef, ExerciseDef } from "@content/types";
import { willUseAi } from "@/lib/server/aiConfig";
import { isSupabaseMode } from "@/lib/mode";
import type { PublicCourse, PublicExercise, PublicLesson, PublicModule } from "@/lib/types";
import { createServerSupabase } from "@/lib/supabase/server";

// ---------------------------------------------------------------- static source

function exToPublic(e: ExerciseDef, i: number): PublicExercise {
  return {
    id: e.slug,
    slug: e.slug,
    type: e.type,
    checkType: e.checkType,
    question: e.question,
    scenario: e.scenario ?? null,
    options: e.options ?? null,
    placeholder: e.placeholder ?? null,
    difficulty: e.difficulty,
    aiMarked: willUseAi(e.slug, e.checkType),
    sequence: i + 1,
  };
}

function staticCourse(c: CourseDef, withExercises: boolean): PublicCourse {
  return {
    id: c.slug,
    slug: c.slug,
    name: c.name,
    description: c.description,
    skillCategory: c.skillCategory,
    difficulty: c.difficulty,
    icon: c.icon,
    modules: c.modules.map<PublicModule>((m, mi) => ({
      id: m.slug,
      slug: m.slug,
      title: m.title,
      description: m.description,
      contentLevel: m.contentLevel,
      sequence: mi + 1,
      lessons: m.lessons.map<PublicLesson>((l, li) => ({
        id: l.slug,
        slug: l.slug,
        title: l.title,
        minutes: l.minutes,
        objectives: l.objectives,
        explanation: l.explanation,
        example: l.example,
        takeaways: l.takeaways,
        sheet: l.sheet ?? null,
        sequence: li + 1,
        exerciseCount: l.exercises.length,
        exercises: withExercises ? l.exercises.map(exToPublic) : undefined,
      })),
    })),
  };
}

/** Public course outline from the static files. Safe for the landing page (no login needed). */
export function staticCourseOutlines(): PublicCourse[] {
  return COURSES.filter((c) => c.status === "published").map((c) => staticCourse(c, false));
}

// ---------------------------------------------------------------- database source

type LessonRow = {
  id: string;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  objectives: PublicLesson["objectives"];
  sequence: number;
  module_id: string;
};

async function dbCourses(slug?: string, withExercises = false): Promise<PublicCourse[]> {
  const sb = await createServerSupabase();
  let q = sb
    .from("courses")
    .select("id, slug, name, description, skill_category, difficulty, status, meta, modules(id, slug, title, description, sequence, meta, lessons(id, slug, title, content, objectives, sequence, module_id))")
    .eq("status", "published")
    .order("sort_order");
  if (slug) q = q.eq("slug", slug);
  const { data, error } = await q;
  if (error) throw new Error("Could not load courses: " + error.message);

  let exByLesson = new Map<string, PublicExercise[]>();
  const counts = new Map<string, number>();
  const lessonIds = (data ?? []).flatMap((c) => (c.modules ?? []).flatMap((m: { lessons: LessonRow[] }) => (m.lessons ?? []).map((l) => l.id)));
  if (lessonIds.length) {
    const { data: ex, error: exErr } = await sb
      .from("learner_exercises")
      .select("id, lesson_id, slug, type, check_type, question, options, meta, difficulty, sequence")
      .in("lesson_id", lessonIds)
      .order("sequence");
    if (exErr) throw new Error("Could not load exercises: " + exErr.message);
    exByLesson = new Map();
    for (const e of ex ?? []) {
      counts.set(e.lesson_id, (counts.get(e.lesson_id) ?? 0) + 1);
      if (!withExercises) continue;
      const list = exByLesson.get(e.lesson_id) ?? [];
      list.push({
        id: e.id,
        slug: e.slug,
        type: e.type,
        checkType: e.check_type,
        question: e.question,
        scenario: e.meta?.scenario ?? null,
        placeholder: e.meta?.placeholder ?? null,
        options: e.options,
        difficulty: e.difficulty,
        aiMarked: willUseAi(e.slug, e.check_type),
        sequence: e.sequence,
      });
      exByLesson.set(e.lesson_id, list);
    }
  }

  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    skillCategory: c.skill_category,
    difficulty: c.difficulty,
    icon: c.meta?.icon ?? "megaphone",
    modules: [...(c.modules ?? [])]
      .sort((a, b) => a.sequence - b.sequence)
      .map((m) => ({
        id: m.id,
        slug: m.slug,
        title: { en: m.title, ur: m.meta?.title_ur ?? m.title },
        description: m.description,
        contentLevel: m.meta?.content_level ?? "full",
        sequence: m.sequence,
        lessons: [...((m.lessons ?? []) as LessonRow[])]
          .sort((a, b) => a.sequence - b.sequence)
          .map((l) => {
            const ct = l.content as Record<string, never>;
            return {
              id: l.id,
              slug: l.slug,
              title: ct.title ?? { en: l.title, ur: l.title },
              minutes: ct.minutes ?? 5,
              objectives: l.objectives ?? [],
              explanation: ct.explanation ?? [],
              example: ct.example ?? { title: { en: "", ur: "" }, body: { en: "", ur: "" } },
              takeaways: ct.takeaways ?? [],
              sheet: ct.sheet ?? null,
              sequence: l.sequence,
              exerciseCount: counts.get(l.id) ?? 0,
              exercises: withExercises ? exByLesson.get(l.id) ?? [] : undefined,
            };
          }),
      })),
  }));
}

// ---------------------------------------------------------------- public API

export async function listCourses(): Promise<PublicCourse[]> {
  if (isSupabaseMode) return dbCourses();
  return staticCourseOutlines();
}

/** Every published course with its exercises (no answers). Used by the Mistake Gym. */
export async function listCoursesWithExercises(): Promise<PublicCourse[]> {
  if (isSupabaseMode) return dbCourses(undefined, true);
  return COURSES.filter((c) => c.status === "published").map((c) => staticCourse(c, true));
}

export async function getCourse(slug: string): Promise<PublicCourse | null> {
  if (isSupabaseMode) return (await dbCourses(slug))[0] ?? null;
  const c = COURSES.find((x) => x.slug === slug && x.status === "published");
  return c ? staticCourse(c, false) : null;
}

export type LessonBundle = {
  course: PublicCourse;
  module: PublicModule;
  lesson: PublicLesson;
  prev: PublicLesson | null;
  next: PublicLesson | null;
};

export async function getLesson(courseSlug: string, lessonSlug: string): Promise<LessonBundle | null> {
  let course: PublicCourse | null;
  if (isSupabaseMode) {
    course = (await dbCourses(courseSlug, true))[0] ?? null;
  } else {
    const c = COURSES.find((x) => x.slug === courseSlug);
    course = c ? staticCourse(c, true) : null;
  }
  if (!course) return null;
  const flat = course.modules.flatMap((m) => m.lessons.map((l) => ({ m, l })));
  const i = flat.findIndex((x) => x.l.slug === lessonSlug);
  if (i < 0) return null;
  return {
    course,
    module: flat[i].m,
    lesson: flat[i].l,
    prev: flat[i - 1]?.l ?? null,
    next: flat[i + 1]?.l ?? null,
  };
}
