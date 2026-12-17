"use client";
// Course catalogue (redesign): one row per course with the course icon tile, platform badges,
// the three levels, real module/lesson counts and real graded progress.
import Link from "next/link";
import { courseOutline } from "@content/learn";
import { countText } from "@/lib/plural";
import { courseMeta } from "@/lib/courseMeta";
import type { CourseProgress } from "@/lib/progress/course";
import { useCourseProgress } from "./useCourseProgress";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { PageTitle } from "./ui";
import { Ic } from "./ds/Icon";
import { CourseTileWithLogos, LevelPill, PlatformBadges, SlimBar } from "./ds/bits";
import { COURSE_ORDER, courseIdOf } from "./ds/course";
import { Reveal, useTilt } from "./ds/motion";
import { AmbientSkills } from "./ds/ambient";

export function CourseList({ courses }: { courses: PublicCourse[] }) {
  const { t, p } = useApp();
  const { byCourse } = useCourseProgress(courses);
  const ordered = [...courses].sort((a, b) => COURSE_ORDER.indexOf(courseIdOf(a.slug) ?? "excel") - COURSE_ORDER.indexOf(courseIdOf(b.slug) ?? "excel"));
  return (
    <div className="mx-auto max-w-5xl">
      <AmbientSkills course={null} max={4} />
      <PageTitle sub={t("tagline")} icon={<Ic name="layers" />} mascot="wave">
        {t("paths")}
      </PageTitle>
      <div className="grid gap-3">
        {ordered.map((c, i) => (
          <Reveal key={c.id} delay={i * 70}>
            <CourseRow c={c} cp={byCourse[c.slug]} />
          </Reveal>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-muted">
        <Ic name="sparkle" className="h-4 w-4" /> {p({ en: "Every path: Beginner → Intermediate → Advanced, a lab and a final project.", ur: "Har raasta: Beginner → Intermediate → Advanced, lab aur final project." })}
      </p>
    </div>
  );
}

function CourseRow({ c, cp }: { c: PublicCourse; cp: CourseProgress }) {
  const { t, p } = useApp();
  const tilt = useTilt<HTMLAnchorElement>();
  const meta = courseMeta(c.slug);
  const lc = courseOutline(c.slug);
  const id = courseIdOf(c.slug) ?? "excel";
  return (
    <Link
      ref={tilt}
      href={`/learn/${c.slug}`}
      data-course={id}
      className="card focus-ring group relative grid grid-cols-[6px_1fr] gap-4 overflow-hidden !p-0 sm:grid-cols-[6px_auto_1fr_auto]"
      data-testid={`course-${c.slug}`}
    >
      <span className="h-full w-[6px] bg-[var(--cc)]" aria-hidden />
      <span className="hidden py-5 sm:block">
        <CourseTileWithLogos id={id} size={52} />
      </span>
      <div className="min-w-0 py-5 pr-4 sm:pr-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[1.35rem] font-bold">{p(c.name)}</h2>
          <PlatformBadges id={id} />
        </div>
        <p className="mt-1 text-muted">{p(c.description)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <LevelPill level="beg">{p({ en: "Beginner", ur: "Beginner" })}</LevelPill>
          <LevelPill level="int">{p({ en: "Intermediate", ur: "Intermediate" })}</LevelPill>
          <LevelPill level="adv">{p({ en: "Advanced", ur: "Advanced" })}</LevelPill>
        </div>
        {meta.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {meta.skills.map((s) => (
              <span key={s.en} className="ss-chip">
                {p(s)}
              </span>
            ))}
          </div>
        )}
        <div className="mt-4 grid gap-1.5 sm:hidden">
          <Stats withId={false} />
        </div>
      </div>
      <div className="hidden w-[230px] content-center gap-2 py-5 pr-5 sm:grid">
        <Stats withId />
      </div>
    </Link>
  );

  function Stats({ withId }: { withId: boolean }) {
    return (
      <>
        {lc.moduleCount > 0 && (
          <span className="font-mono text-[12px] font-semibold text-muted" data-testid={withId ? `course-count-${c.slug}` : undefined}>
            {p(countText(lc.moduleCount, "module"))} · {p(countText(lc.lessonCount, "lesson"))}
          </span>
        )}
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>
            {p({ en: "Your progress", ur: "Aap ki progress" })}
          </span>
          <span className="font-mono" data-testid={withId ? `course-pct-${c.slug}` : undefined}>{cp.pct}%</span>
        </div>
        <SlimBar value={cp.pct} label={p(c.name)} />
        <ProgressParts cp={cp} />
        <span className="mt-1 inline-flex items-center gap-1 font-bold text-[var(--ci)]">
          {t("continueLearning")} <Ic name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
        </span>
      </>
    );
  }
}

/** Where the progress comes from: lessons, graded practice and lab tasks. */
export function ProgressParts({ cp }: { cp: CourseProgress }) {
  const { p } = useApp();
  const parts = [
    { x: cp.learn, en: "Lessons", ur: "Lessons" },
    { x: cp.graded, en: "Graded practice", ur: "Graded practice" },
    { x: cp.lab, en: "Lab tasks", ur: "Lab kaam" },
  ].filter((q) => q.x.total > 0);
  return <span className="text-[12px] leading-snug text-muted">{parts.map((q) => `${p(q)} ${q.x.done}/${q.x.total}`).join(" · ")}</span>;
}
