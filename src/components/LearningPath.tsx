"use client";
import { useMemo } from "react";
import { FloatingDecor } from "./ds/FloatingDecor";
import { CourseResources } from "./CourseResources";
import { countText } from "@/lib/plural";
import Link from "next/link";
import { Check, Lock, Play, Sparkles } from "lucide-react";
import { courseOutline } from "@content/learn";
import { courseMeta } from "@/lib/courseMeta";
import { Ic } from "./ds/Icon";
import { LevelPill, PlatformBadges } from "./ds/bits";
import { courseIdOf } from "./ds/course";
import { AmbientSkills, CourseScene } from "./ds/ambient";
import { Reveal } from "./ds/motion";
import { courseCompletion, lessonHref, lessonStates } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { useCourseProgress } from "./useCourseProgress";
import { useApp } from "./AppProvider";
import { CertificateCard } from "./CertificateCard";
import { ProgressBar } from "./ui";
import { CourseTabs } from "./lab/CourseTabs";
import { CourseLevels } from "./CourseLevels";
import { LearnOverview } from "./learn/LearnOverview";
import { learnFor } from "@content/learn";

/** The course path, drawn as a route with stations (lessons). */
export function LearningPath({ course }: { course: PublicCourse }) {
  const { t, p, progress, adminPreview, appSettings, profile } = useApp();
  const isAdminViewer = Boolean(profile?.isAdmin); // "Sample content" is an internal note for admins, not students
  const states = lessonStates(course, progress, adminPreview || appSettings.sequentialLessons[course.slug] === false, appSettings.lessonPrereqs);
  const cc = courseCompletion(course, progress);
  const one = useMemo(() => [course], [course]);
  const shared = useCourseProgress(one).byCourse[course.slug];

  const hasLearn = Boolean(learnFor(course.slug));
  const cid = courseIdOf(course.slug) ?? "excel";
  const lc = courseOutline(course.slug);
  const meta = courseMeta(course.slug);
  return (
    <div className="mx-auto max-w-5xl" data-course={cid}>
      <AmbientSkills course={cid} max={4} />
      <header className="ss-coursehead mb-5">
        <CourseScene course={cid} />
        <FloatingDecor variant="course" course={cid} count={6} tone="text-[var(--cc)]" className="!z-0" />
        <div className="inner relative z-[1] p-6 sm:p-9">
          <div className="flex flex-wrap items-center gap-3">
            <PlatformBadges id={cid} label={p({ en: "Course", ur: "Course" })} size={24} />
            <span className="ss-chip !min-h-[30px] flex-wrap !gap-3 !bg-white/70 dark:!bg-white/10">
              <LevelPill level="beg">{p({ en: "Beginner", ur: "Beginner" })}</LevelPill>
              <LevelPill level="int">{p({ en: "Intermediate", ur: "Intermediate" })}</LevelPill>
              <LevelPill level="adv">{p({ en: "Advanced", ur: "Advanced" })}</LevelPill>
            </span>
          </div>
          <h1 className="mt-4 max-w-2xl text-[clamp(2rem,4.2vw,3.2rem)] font-bold leading-[1.05] text-[var(--ci)]">{p(course.name)}</h1>
          <p className="mt-3 max-w-xl text-[1.05rem] text-ink/80">{p(course.description)}</p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink/80">
            {lc.moduleCount > 0 && (
              <span className="inline-flex items-center gap-1.5"><Ic name="list" className="h-4 w-4 text-[var(--ci)]" /> {lc.moduleCount} {p({ en: "modules", ur: "modules" })} · {lc.lessonCount} {p({ en: "Learn lessons", ur: "Learn lessons" })}</span>
            )}
            {meta.lab && <span className="inline-flex items-center gap-1.5"><Ic name="flask" className="h-4 w-4 text-[var(--ci)]" /> {p(meta.lab.label)}</span>}
            <span className="inline-flex items-center gap-1.5"><Ic name="certificate" className="h-4 w-4 text-[var(--ci)]" /> {p({ en: "Certificate", ur: "Certificate" })}</span>
          </div>
        </div>
      </header>
      <CourseTabs courseSlug={course.slug} active="learn" />
      {hasLearn && <LearnOverview courseSlug={course.slug} />}
      <Reveal className={`card p-6 ${hasLearn ? "mt-10" : ""}`} id="graded">
        <p className="eyebrow mb-1">{p({ en: "Graded", ur: "Graded" })}</p>
        <h2 className="text-2xl font-bold">{hasLearn ? p({ en: "Graded practice and certificate", ur: "Graded practice aur certificate" }) : p({ en: "Course path", ur: "Course ka raasta" })}</h2>
        <p className="mt-1 text-sm text-muted">{p({ en: "Short exercises marked by SkillSathi. They count towards mastery. For the certificate, finish every Learn lesson above and pass this graded practice.", ur: "SkillSathi ki check ki hui mashqen. Yeh mastery mein ginti hain. Certificate ke liye upar ke saare Learn lessons mukammal karein aur yeh graded practice pass karein." })}</p>
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar value={cc.pct} label={t("courseCompletion")} />
          <span className="shrink-0 font-mono text-sm font-bold">{cc.pct}%</span>
        </div>
        <p className="mt-1 text-xs text-muted" data-testid="graded-count">{p({ en: `${cc.done} of ${cc.total} graded practice lessons passed`, ur: `${cc.total} mein se ${cc.done} graded practice lessons pass` })}</p>
      </Reveal>
      <CertificateCard course={course} />
      <CourseResources slug={course.slug} />
      <CourseLevels courseSlug={course.slug} lessonPct={shared.lessonsPct} />

      <div className="mt-8 space-y-10">
        {course.modules.map((m) => (
          <section key={m.id} aria-labelledby={`mod-${m.id}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ss-tag bg-[var(--ct)] text-[var(--ci)]">
                {t("module")} {m.sequence}
              </span>
              {m.contentLevel === "sample" && isAdminViewer && <span className="ss-tag bg-sand text-muted">{t("sample")}</span>}
            </div>
            <h2 id={`mod-${m.id}`} className="mt-2 text-2xl font-bold">
              {p(m.title)}
            </h2>
            <p className="text-muted">{p(m.description)}</p>

            <ol className="relative mt-5 space-y-4 pl-8 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-1 before:rounded-full before:bg-[var(--ct)]">
              {m.lessons.map((l) => {
                const s = states.get(l.id) ?? "locked";
                const score = progress[l.id]?.score;
                const node =
                  s === "completed" ? (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cc)] text-white ring-4 ring-[var(--ct)]">
                      <Check className="h-5 w-5" aria-hidden />
                    </span>
                  ) : s === "available" ? (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-ink ring-4 ring-gold-100 shadow-[0_0_0_8px_rgba(232,174,46,.18)]">
                      <Play className="h-5 w-5" aria-hidden />
                    </span>
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-muted ring-4 ring-sand">
                      <Lock className="h-4 w-4" aria-hidden />
                    </span>
                  );
                const body = (
                  <div className={`card flex-1 p-4 ${s === "available" ? "!border-gold-400" : ""} ${s === "locked" ? "opacity-70" : ""}`}>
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
                      <Link href={lessonHref(course, l)} className="focus-ring flex flex-1 rounded-[16px] transition duration-300 hover:-translate-y-0.5 hover:[&>.card]:border-[var(--cc)]" data-testid={`lesson-${l.slug}`}>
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
