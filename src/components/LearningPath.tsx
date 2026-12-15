"use client";
import { CourseResources } from "./CourseResources";
import { countText } from "@/lib/plural";
import Link from "next/link";
import { Check, Lock, Play, Sparkles } from "lucide-react";
import { courseCompletion, lessonHref, lessonStates } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { CertificateCard } from "./CertificateCard";
import { ProgressBar } from "./ui";
import { CourseTabs } from "./lab/CourseTabs";
import { CourseLevels } from "./CourseLevels";
import { LearnOverview } from "./learn/LearnOverview";
import { learnFor } from "@content/learn";

/** The course path, drawn as a route with stations (lessons). */
export function LearningPath({ course }: { course: PublicCourse }) {
  const { t, p, progress, adminPreview, appSettings } = useApp();
  const states = lessonStates(course, progress, adminPreview || appSettings.sequentialLessons[course.slug] === false, appSettings.lessonPrereqs);
  const cc = courseCompletion(course, progress);

  const hasLearn = Boolean(learnFor(course.slug));
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-4">
        <h1 className="text-3xl font-extrabold">{p(course.name)}</h1>
        <p className="mt-1 text-muted">{p(course.description)}</p>
      </header>
      <CourseTabs courseSlug={course.slug} active="learn" />
      {hasLearn && <LearnOverview courseSlug={course.slug} />}
      <div className={`card p-6 ${hasLearn ? "mt-10" : ""}`} id="graded">
        <h2 className="text-2xl font-extrabold">{hasLearn ? p({ en: "Graded practice and certificate", ur: "Graded practice aur certificate" }) : p({ en: "Course path", ur: "Course ka raasta" })}</h2>
        <p className="mt-1 text-sm text-muted">{p({ en: "Short exercises marked by SkillSathi. These count towards mastery and the course certificate; reading lessons alone does not.", ur: "SkillSathi ki check ki hui mashqen. Yeh mastery aur certificate mein ginti hain; sirf lessons parhna nahi." })}</p>
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar value={cc.pct} label={t("courseCompletion")} />
          <span className="shrink-0 text-sm font-bold">{cc.pct}%</span>
        </div>
      </div>
      <CertificateCard course={course} />
      <CourseResources slug={course.slug} />
      <CourseLevels courseSlug={course.slug} lessonPct={cc.pct} />

      <div className="mt-8 space-y-10">
        {course.modules.map((m) => (
          <section key={m.id} aria-labelledby={`mod-${m.id}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-ink px-2 py-0.5 text-xs font-bold text-white">
                {t("module")} {m.sequence}
              </span>
              {m.contentLevel === "sample" && <span className="rounded-lg bg-sand px-2 py-0.5 text-xs font-bold text-muted">{t("sample")}</span>}
            </div>
            <h2 id={`mod-${m.id}`} className="mt-2 text-2xl font-extrabold">
              {p(m.title)}
            </h2>
            <p className="text-muted">{p(m.description)}</p>

            <ol className="relative mt-5 space-y-4 pl-8 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-1 before:rounded-full before:bg-line">
              {m.lessons.map((l) => {
                const s = states.get(l.id) ?? "locked";
                const score = progress[l.id]?.score;
                const node =
                  s === "completed" ? (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-jade-500 text-white ring-4 ring-cream">
                      <Check className="h-5 w-5" aria-hidden />
                    </span>
                  ) : s === "available" ? (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-ink ring-4 ring-gold-100">
                      <Play className="h-5 w-5" aria-hidden />
                    </span>
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-muted ring-4 ring-cream">
                      <Lock className="h-4 w-4" aria-hidden />
                    </span>
                  );
                const body = (
                  <div className={`card flex-1 p-4 ${s === "available" ? "border-gold-300" : ""} ${s === "locked" ? "opacity-70" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold">{p(l.title)}</h3>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                          s === "completed" ? "bg-jade-100 text-jade-700" : s === "available" ? "bg-gold-100 text-gold-700" : "bg-sand text-muted"
                        }`}
                        data-testid={`state-${l.slug}`}
                      >
                        {t(s)}
                        {s === "completed" && score != null ? ` · ${score}%` : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {l.minutes} {t("minutes")} · {p(countText(l.exerciseCount, "exercise"))}
                    </p>
                    {s === "locked" && <p className="mt-1 text-xs text-muted">{t("lockedHint")}</p>}
                  </div>
                );
                return (
                  <li key={l.id} className="relative flex items-center gap-4 -ml-8">
                    {node}
                    {s === "locked" ? (
                      <div className="flex flex-1" aria-disabled="true">
                        {body}
                      </div>
                    ) : (
                      <Link href={lessonHref(course, l)} className="focus-ring flex flex-1 rounded-[1.25rem] transition hover:-translate-y-0.5" data-testid={`lesson-${l.slug}`}>
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      <p className="mt-10 flex items-center gap-2 text-sm text-muted">
        <Sparkles className="h-4 w-4" aria-hidden />
        {p({ en: "More modules and paths are added over time.", ur: "Waqt ke saath mazeed modules aur paths shamil honge." })}
      </p>
    </div>
  );
}
