"use client";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { courseOutline } from "@content/learn";
import { countText } from "@/lib/plural";
import { courseMeta } from "@/lib/courseMeta";
import { Sathi, sathiFor } from "./brand/Sathi";
import { courseCompletion } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { PageTitle, ProgressBar } from "./ui";

export function CourseList({ courses }: { courses: PublicCourse[] }) {
  const { t, p, progress } = useApp();
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle sub={t("tagline")} icon={<BookOpen />} mascot="wave">{t("paths")}</PageTitle>
      <div className="grid gap-5 md:grid-cols-2">
        {courses.map((c) => {
          const cc = courseCompletion(c, progress);
          const meta = courseMeta(c.slug);
          const lc = courseOutline(c.slug);
          return (
            <Link key={c.id} href={`/learn/${c.slug}`} className="card focus-ring group flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-jade-300" data-testid={`course-${c.slug}`}>
              <div className="flex items-start justify-between gap-3">
                <Sathi pose="wave" course={sathiFor(c.slug)} size={72} title="" aria-hidden />
                {lc.moduleCount > 0 && <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-bold" data-testid={`course-count-${c.slug}`}>{p(countText(lc.moduleCount, "module"))} · {p(countText(lc.lessonCount, "lesson"))}</span>}
              </div>
              <h2 className="mt-3 text-2xl font-extrabold">{p(c.name)}</h2>
              <p className="mt-1 flex-1 text-muted">{p(c.description)}</p>
              {meta.skills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{meta.skills.map((s) => <span key={s.en} className="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-line">{p(s)}</span>)}</div>}
              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-sm font-semibold">
                  <span>
                    {p({ en: "Graded practice", ur: "Graded practice" })}: {cc.done}/{cc.total}
                  </span>
                  <span>{cc.pct}%</span>
                </div>
                <ProgressBar value={cc.pct} label={p(c.name)} />
              </div>
              <span className="mt-5 inline-flex items-center gap-1 font-bold text-jade-700">
                {t("continueLearning")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
