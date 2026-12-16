"use client";
import { countText } from "@/lib/plural";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Lightbulb, Lock, MapPin, Sparkles, Target } from "lucide-react";
import { lessonStates } from "@/lib/path";
import type { LessonBundleClient } from "./lessonTypes";
import { useApp } from "./AppProvider";
import { SampleSheet } from "./SampleSheet";
import { SathiMascot } from "./sathi/SathiMascot";
import { courseIdOf } from "./ds/course";
import { Reveal } from "./ds/motion";

export function LessonView({ bundle }: { bundle: LessonBundleClient }) {
  const { t, p, progress, adminPreview, appSettings, profile } = useApp();
  const isAdminViewer = Boolean(profile?.isAdmin); // "Sample content" is an internal note for admins, not students
  const { course, module, lesson } = bundle;
  const state = lessonStates(course, progress, adminPreview || appSettings.sequentialLessons[course.slug] === false, appSettings.lessonPrereqs).get(lesson.id) ?? "locked";
  const base = `/learn/${course.slug}`;
  const aiCount = lesson.exercises?.filter((e) => e.aiMarked).length ?? 0;

  if (state === "locked") {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-muted" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold">{p(lesson.title)}</h1>
        <p className="mt-2 text-muted">{t("lockedHint")}</p>
        <Link href={base} className="btn btn-primary mt-6">
          {t("backToPath")}
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl" data-course={courseIdOf(course.slug) ?? undefined}>
      <Link href={base} className="inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {t("backToPath")}
      </Link>
      <div className="float-right ml-4 hidden h-28 w-28 sm:block"><SathiMascot course={courseIdOf(course.slug)} size={112} pose="explain" greet /></div>
      <p className="eyebrow mt-4 !text-[var(--ci)]">
        {p(course.name)} · {t("module")} {module.sequence}
        {module.contentLevel === "sample" && isAdminViewer && <span className="ss-tag ml-2 bg-sand text-muted">{t("sample")}</span>}
      </p>
      <h1 className="mt-2 text-[clamp(1.9rem,3.6vw,2.8rem)] font-bold leading-[1.08]">{p(lesson.title)}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-4 w-4" aria-hidden /> {lesson.minutes} {t("minutes")}
        </span>
        <span>
          · {p(countText(lesson.exerciseCount, "exercise"))}
        </span>
        {state === "completed" && (
          <span className="inline-flex items-center gap-1 font-bold text-jade-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden /> {t("completed")}
          </span>
        )}
      </p>

      <Reveal as="section" className="card clear-both mt-6 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Target className="h-5 w-5 text-jade-600" aria-hidden /> {t("objectives")}
        </h2>
        <ul className="mt-3 space-y-2">
          {lesson.objectives.map((o) => (
            <li key={o.en} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-500" aria-hidden />
              {p(o)}
            </li>
          ))}
        </ul>
      </Reveal>

      <section className="mt-6">
        <h2 className="text-xl font-bold">{t("explanation")}</h2>
        <div className="mt-2 space-y-3 text-[1.05rem] leading-relaxed">
          {lesson.explanation.map((para) => (
            <p key={para.en}>{p(para)}</p>
          ))}
        </div>
      </section>

      {lesson.sheet && (
        <section className="mt-6">
          <h2 className="mb-2 text-xl font-bold">{t("sampleSheet")}</h2>
          <SampleSheet sheet={lesson.sheet} caption={t("sampleSheet")} />
        </section>
      )}

      <section className="mt-6 rounded-[16px] border border-gold-200 bg-gold-50 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <MapPin className="h-5 w-5 text-gold-600" aria-hidden /> {t("example")}: {p(lesson.example.title)}
        </h2>
        <p className="mt-2 leading-relaxed">{p(lesson.example.body)}</p>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Lightbulb className="h-5 w-5 text-gold-500" aria-hidden /> {t("takeaways")}
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          {lesson.takeaways.map((k) => (
            <li key={k.en}>{p(k)}</li>
          ))}
        </ul>
      </section>

      <div className="sticky bottom-24 z-10 mt-8 rounded-[16px] border border-line bg-white/95 p-4 shadow-[var(--shadow-2)] backdrop-blur lg:bottom-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            {aiCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-4 w-4 text-gold-500" aria-hidden />
                {p({ en: `${aiCount} written answer here is AI-marked.`, ur: `Yahan ${aiCount} likhit jawab AI se mark hota hai.` })}
              </span>
            ) : (
              p({ en: "Answers in this lesson use simulated marking.", ur: "Is lesson ke jawab simulated marking se check hote hain." })
            )}
          </p>
          <Link href={`${base}/${lesson.slug}/practice`} className="btn btn-primary" data-testid="start-exercises">
            {state === "completed" ? t("practiseAgain") : t("startExercises")} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
