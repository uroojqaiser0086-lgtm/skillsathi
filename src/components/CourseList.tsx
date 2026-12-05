"use client";
import Link from "next/link";
import { ArrowRight, Briefcase, Megaphone, Palette, Sheet } from "lucide-react";
import { courseCompletion } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { PageTitle, ProgressBar } from "./ui";

export function CourseList({ courses }: { courses: PublicCourse[] }) {
  const { t, p, progress } = useApp();
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle sub={t("tagline")}>{t("paths")}</PageTitle>
      <div className="grid gap-5 md:grid-cols-2">
        {courses.map((c) => {
          const cc = courseCompletion(c, progress);
          const Icon = c.icon === "sheet" ? Sheet : c.icon === "briefcase" ? Briefcase : c.icon === "palette" ? Palette : Megaphone;
          return (
            <Link key={c.id} href={`/learn/${c.slug}`} className="card focus-ring group flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-jade-300" data-testid={`course-${c.slug}`}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-100 text-jade-700">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-4 text-2xl font-extrabold">{p(c.name)}</h2>
              <p className="mt-1 flex-1 text-muted">{p(c.description)}</p>
              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-sm font-semibold">
                  <span>
                    {cc.done}/{cc.total} {t("completed").toLowerCase()}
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
