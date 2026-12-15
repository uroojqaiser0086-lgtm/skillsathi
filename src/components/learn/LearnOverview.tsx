"use client";
// The Learn part of a course page: progress (modules, lessons, completed, remaining, current module),
// a Continue button, links to the lab and final project, and the module list. Lesson completion is
// shown separately from graded mastery further down the page.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, ChevronDown, Circle, FlaskConical, Trophy } from "lucide-react";
import { learnFor, lessonHref } from "@content/learn";
import { courseMeta } from "@/lib/courseMeta";
import { loadLearnDone } from "@/services/learnService";
import { listCourseChoices } from "@/services/courseChoiceService";
import { useApp } from "../AppProvider";
import { Sathi, sathiFor } from "../brand/Sathi";

export function useLearnProgress(courseSlug: string) {
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => {
    loadLearnDone().then(setDone).catch(() => {});
  }, [courseSlug]);
  const course = learnFor(courseSlug);
  const lessons = course?.modules.flatMap((m) => m.lessons.map((l) => ({ m, l }))) ?? [];
  const completed = lessons.filter((x) => done.has(x.l.id)).length;
  const next = lessons.find((x) => !done.has(x.l.id));
  return { course, done, lessons, completed, total: lessons.length, pct: lessons.length ? Math.round((completed / lessons.length) * 100) : 0, next };
}

export function LearnOverview({ courseSlug }: { courseSlug: string }) {
  const { p } = useApp();
  const { course, done, completed, total, pct, next } = useLearnProgress(courseSlug);
  const [open, setOpen] = useState<string | null>(null);
  const [conf, setConf] = useState<string | null>(null);
  useEffect(() => {
    listCourseChoices().then((c) => setConf(c.find((x) => x.courseSlug === courseSlug && x.active)?.confidence ?? null)).catch(() => {});
  }, [courseSlug]);
  useEffect(() => setOpen(next?.m.id ?? null), [next?.m.id]);
  if (!course) return null;
  const meta = courseMeta(courseSlug);

  return (
    <div className="space-y-4" data-testid="learn-overview">
      <section className="card overflow-hidden p-0">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-jade-700">{p({ en: "Your learning progress", ur: "Aap ki seekhne ki progress" })}</p>
            <div className="mt-2 flex items-end gap-3">
              <span className="text-4xl font-extrabold">{pct}%</span>
              <span className="pb-1 text-sm text-muted">{p({ en: `${completed} of ${total} lessons · ${total - completed} left`, ur: `${total} mein se ${completed} lessons · ${total - completed} baaqi` })}</span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-jade-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {course.modules.length} {p({ en: "modules", ur: "modules" })}
              {next && <> · {p({ en: "Current module", ur: "Mojooda module" })}: <b className="text-ink">{p(next.m.title)}</b></>}
            </p>
            {conf && conf !== "beginner" && completed === 0 && (
              <p className="mt-3 rounded-xl bg-lavender/60 p-3 text-sm" data-testid="confidence-hint">
                {conf === "advanced"
                  ? p({ en: "You said you're advanced: skim the lessons you know, or go straight to the lab or the final project.", ur: "Aap ne kaha aap advanced hain: jo lessons aate hain unhein jaldi dekhein, ya seedha lab ya final project par jayein." })
                  : p({ en: "You know some basics: feel free to skip ahead to the modules that are new to you, or practise in the lab.", ur: "Aap kuch bunyad jaante hain: naye modules par seedha jayein ya lab mein practice karein." })}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {next ? (
                <Link href={lessonHref(courseSlug, next.l.id)} className="btn btn-primary" data-testid="learn-continue">
                  {completed ? p({ en: "Continue", ur: "Jaari rakhein" }) : p({ en: "Start learning", ur: "Seekhna shuru karein" })} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <span className="btn btn-ghost pointer-events-none"><CheckCircle2 className="h-4 w-4 text-jade-600" aria-hidden /> {p({ en: "All lessons done", ur: "Saare lessons mukammal" })}</span>
              )}
              {meta.lab && <Link href={meta.lab.href} className="btn btn-ghost"><FlaskConical className="h-4 w-4" aria-hidden /> {p(meta.lab.label)}</Link>}
              {meta.project && <Link href={meta.project.href} className="btn btn-ghost"><Trophy className="h-4 w-4" aria-hidden /> {p({ en: "Final project", ur: "Final project" })}</Link>}
            </div>
          </div>
          <Sathi pose={pct === 100 ? "celebrate" : completed ? "cheer" : "wave"} course={sathiFor(courseSlug)} size={110} title="" aria-hidden />
        </div>
      </section>

      <div className="space-y-2">
        {course.modules.map((m, mi) => {
          const n = m.lessons.filter((l) => done.has(l.id)).length;
          const isOpen = open === m.id;
          return (
            <section key={m.id} className="card overflow-hidden p-0">
              <button type="button" className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : m.id)} data-testid={`learn-module-${m.id}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${n === m.lessons.length ? "bg-jade-500 text-white" : "bg-sand text-ink"}`}>{n === m.lessons.length ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : mi + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{p(m.title)}</span>
                  <span className="block text-sm text-muted">{p(m.blurb)}</span>
                </span>
                <span className="shrink-0 text-xs font-bold text-muted">{n}/{m.lessons.length}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {isOpen && (
                <ol className="border-t border-line">
                  {m.lessons.map((l) => (
                    <li key={l.id}>
                      <Link href={lessonHref(courseSlug, l.id)} className="flex items-center gap-3 px-4 py-3 hover:bg-sand/60" data-testid={`learn-lesson-${l.id}`}>
                        {done.has(l.id) ? <CheckCircle2 className="h-5 w-5 shrink-0 text-jade-600" aria-label={p({ en: "Done", ur: "Mukammal" })} /> : <Circle className="h-5 w-5 shrink-0 text-muted" aria-hidden />}
                        <span className="min-w-0 flex-1 font-semibold">{p(l.title)}</span>
                        <span className="shrink-0 text-xs text-muted">{l.minutes} min</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
