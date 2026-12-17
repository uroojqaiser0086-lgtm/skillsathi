"use client";
// Mistake Gym: a short workout built only from questions the learner got wrong
// or partly right last time. Fixing one counts towards "mistakes fixed".
import Link from "next/link";
import { useMemo, useState } from "react";
import { Dumbbell, Loader2, Medal, Sparkles, Target } from "lucide-react";
import type { PublicCourse, PublicExercise, PublicLesson, Submission } from "@/lib/types";
import { useApp } from "./AppProvider";
import { LabGymSection, useLabAttempts } from "./labs/LabSections";
import { labGym } from "@/services/labHistory";
import { useCourseProgress } from "./useCourseProgress";
import { Practice, type GymMode } from "./exercise/Practice";
import { useSubmissions } from "./useSubmissions";
import { PageTitle, ProgressBar } from "./ui";

const WORKOUT_SIZE = 8;

type Item = { ex: PublicExercise; lesson: PublicLesson; course: PublicCourse; last: Submission };

/** Latest answer per exercise, and which mistakes were later fixed. */
export function gymSummary(courses: PublicCourse[], subs: Submission[]) {
  const where = new Map<string, { ex: PublicExercise; lesson: PublicLesson; course: PublicCourse }>();
  for (const course of courses)
    for (const m of course.modules) for (const lesson of m.lessons) for (const ex of lesson.exercises ?? []) where.set(ex.id, { ex, lesson, course });

  const latest = new Map<string, Submission>();
  const everMissed = new Set<string>();
  for (const s of subs) {
    if (!latest.has(s.exerciseId)) latest.set(s.exerciseId, s); // subs are newest first
    if (s.verdict === "incorrect" || s.verdict === "partly") everMissed.add(s.exerciseId);
  }
  const missed: Item[] = [];
  let fixed = 0;
  for (const [id, last] of latest) {
    const w = where.get(id);
    if (!w) continue;
    if (last.verdict === "incorrect" || last.verdict === "partly") missed.push({ ...w, last });
    else if (last.verdict === "correct" && everMissed.has(id)) fixed++;
  }
  missed.sort((a, b) => (a.last.verdict === b.last.verdict ? 0 : a.last.verdict === "incorrect" ? -1 : 1));
  return { missed, fixed };
}

export function MistakeGym({ courses }: { courses: PublicCourse[] }) {
  const { p } = useApp();
  const { subs, error } = useSubmissions();
  const [workout, setWorkout] = useState<Item[] | null>(null);
  const { missed, fixed } = useMemo(() => gymSummary(courses, subs ?? []), [courses, subs]);
  // Lab tasks count too: tried but not passed yet = to fix, passed after a miss = fixed.
  const { rows } = useLabAttempts();
  const labs = useMemo(() => labGym(rows ?? []), [rows]);
  const { byCourse, loaded } = useCourseProgress(courses);
  const toFix = missed.length + labs.open.length;
  const allFixed = fixed + labs.fixed;
  const strength = toFix + allFixed ? Math.round((allFixed / (toFix + allFixed)) * 100) : 100;
  const sum = Object.values(byCourse).reduce((a, c) => ({ learn: a.learn + c.learn.done, graded: a.graded + c.graded.done, lab: a.lab + c.lab.done }), { learn: 0, graded: 0, lab: 0 });

  if (workout) {
    const first = workout[0];
    const lesson: PublicLesson = {
      ...first.lesson,
      id: "mistake-gym",
      slug: "mistake-gym",
      title: { en: "Mistake Gym", ur: "Mistake Gym" },
      sheet: null,
      exerciseCount: workout.length,
      exercises: workout.map((w) => w.ex),
    };
    const gym: GymMode = {
      lessonOf: Object.fromEntries(workout.map((w) => [w.ex.id, w.lesson.id])),
      sheetOf: Object.fromEntries(workout.map((w) => [w.ex.id, w.lesson.sheet ?? null])),
      backHref: "/gym",
    };
    return (
      <div key={workout.map((w) => w.ex.id).join()}>
        <Practice bundle={{ course: first.course, module: first.course.modules[0], lesson, next: null }} gym={gym} />
        <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-muted">
          {p({ en: "Tip: AI-marked questions use your monthly AI answers.", ur: "Tip: AI-marked sawal aap ke mahana AI jawab use karte hain." })}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl" data-testid="gym-page">
      <PageTitle icon={<Dumbbell />} mascot="support" sub={p({ en: "Short workouts made only from questions you got wrong. Fix them, get stronger.", ur: "Sirf un sawalon se bana workout jo aap se ghalat hue. Theek karein, mazboot banein." })}>
        Mistake Gym
      </PageTitle>
      {error && <p className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-muted"><Target className="h-4 w-4" aria-hidden /> {p({ en: "To fix", ur: "Theek karne hain" })}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-coral-600" data-testid="gym-to-fix">{subs && rows ? toFix : "-"}</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-muted"><Medal className="h-4 w-4" aria-hidden /> {p({ en: "Mistakes fixed", ur: "Ghaltiyan theek kin" })}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-jade-700" data-testid="gym-fixed">{subs && rows ? allFixed : "-"}</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-muted"><Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Gym strength", ur: "Gym taqat" })}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-gold-600">{subs ? `${strength}%` : "-"}</p>
          <div className="mt-2"><ProgressBar value={strength} tone="gold" label="Gym strength" /></div>
        </div>
      </div>

      {loaded && (
        <p className="mt-3 text-sm text-muted" data-testid="gym-progress">
          {p({ en: `Your work so far: ${sum.learn} lessons, ${sum.graded} graded practice lessons and ${sum.lab} lab tasks finished.`, ur: `Ab tak: ${sum.learn} lessons, ${sum.graded} graded practice lessons aur ${sum.lab} lab kaam mukammal.` })}
        </p>
      )}

      <section className="jaali mt-5 overflow-hidden rounded-[1.5rem] bg-coral-700 p-6 text-white">
        {!subs ? (
          <p className="flex items-center gap-2 font-semibold"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Loading your answers…", ur: "Aap ke jawab load ho rahe hain…" })}</p>
        ) : missed.length === 0 && labs.open.length > 0 ? (
          <>
            <h2 className="text-2xl font-extrabold">{p({ en: `${labs.open.length} lab ${labs.open.length === 1 ? "task" : "tasks"} to fix`, ur: `${labs.open.length} lab kaam theek karne hain` })}</h2>
            <p className="mt-1 text-white/90">{p({ en: "Your question answers are all fixed. These lab tasks haven't passed yet: open one, read the tip and try again.", ur: "Sawalon ke jawab sab theek hain. Yeh lab kaam abhi pass nahi: ek kholein, tip parhein aur dobara koshish karein." })}</p>
            <a href="#gym-labs" className="btn btn-gold mt-4">{p({ en: "See lab tasks", ur: "Lab kaam dekhein" })}</a>
          </>
        ) : missed.length === 0 ? (
          <>
            <h2 className="text-2xl font-extrabold">{p({ en: "Nothing to fix. Well done!", ur: "Theek karne ko kuch nahi. Shabash!" })}</h2>
            <p className="mt-1 text-white/90">{p({ en: "Every question you tried is right. Do a new lesson and come back if something trips you up.", ur: "Har sawal sahi hai. Naya lesson karein, koi ghalti ho to wapas aayein." })}</p>
            <Link href="/learn" className="btn btn-gold mt-4">{p({ en: "Go to lessons", ur: "Lessons par jayein" })}</Link>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-extrabold">
              {p({ en: `Today's workout: ${Math.min(WORKOUT_SIZE, missed.length)} questions`, ur: `Aaj ka workout: ${Math.min(WORKOUT_SIZE, missed.length)} sawal` })}
            </h2>
            <p className="mt-1 text-white/90">{p({ en: "Wrong answers first, then the partly right ones. Read the tip, then try again.", ur: "Pehle ghalat jawab, phir aadhe sahi. Tip parhein, phir dobara koshish karein." })}</p>
            <button className="btn btn-gold mt-4" onClick={() => setWorkout(missed.slice(0, WORKOUT_SIZE))} data-testid="gym-start">
              <Dumbbell className="h-4 w-4" aria-hidden /> {p({ en: "Start workout", ur: "Workout shuru karein" })}
            </button>
          </>
        )}
      </section>

      {missed.length > 0 && (
        <section className="card mt-5 p-5">
          <h2 className="text-xl font-extrabold">{p({ en: "Your mistakes", ur: "Aap ki ghaltiyan" })}</h2>
          <ul className="mt-3 divide-y divide-line" data-testid="gym-list">
            {missed.map(({ ex, lesson, last }) => (
              <li key={ex.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold">{p(ex.question)}</p>
                  <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold ${last.verdict === "incorrect" ? "bg-coral-50 text-coral-700" : "bg-gold-100 text-gold-700"}`}>
                    {last.verdict === "incorrect" ? p({ en: "Wrong", ur: "Ghalat" }) : p({ en: "Partly right", ur: "Aadha sahi" })}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted">{p(lesson.title)}</p>
                {last.feedback?.fix?.[0] && <p className="mt-1 text-sm text-ink/80">💡 {p(last.feedback.fix[0])}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <LabGymSection />
    </div>
  );
}
