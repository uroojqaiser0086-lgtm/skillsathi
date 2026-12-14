"use client";
// Learn / Practise / Final Project tabs on courses that have a Lab.
import Link from "next/link";
import { BookOpen, Briefcase, FlaskConical, Palette, Sheet, Trophy } from "lucide-react";
import { courseMeta } from "@/lib/courseMeta";
import { labPlatformsFor } from "@content/lab";
import { FREELANCE_COURSE } from "@content/freelance";
import { EXCEL_COURSE } from "@content/excel-lab";
import { DESIGN_COURSE } from "@content/design-lab";
import { useApp } from "../AppProvider";

export function CourseTabs({ courseSlug, active }: { courseSlug: string; active: "learn" | "lab" }) {
  const { p } = useApp();
  const freelance = courseSlug === FREELANCE_COURSE;
  const excel = courseSlug === EXCEL_COURSE;
  const design = courseSlug === DESIGN_COURSE;
  const project = courseMeta(courseSlug).project;
  if (labPlatformsFor(courseSlug).length === 0 && !freelance && !excel && !design) return null;
  const tab = (on: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition sm:flex-none sm:px-5 ${
      on ? "bg-ink text-white" : "text-muted hover:bg-sand hover:text-ink"
    }`;
  return (
    <nav aria-label={p({ en: "Course sections", ur: "Course ke hissay" })} className="mb-4 flex gap-1 overflow-x-auto rounded-2xl border-2 border-line bg-white p-1">
      <Link href={`/learn/${courseSlug}`} className={tab(active === "learn")} aria-current={active === "learn" ? "page" : undefined} data-testid="tab-learn">
        <BookOpen className="h-4 w-4" aria-hidden /> {p({ en: "Learn", ur: "Seekhein" })}
      </Link>
      {design ? (
        <Link href="/design-lab" className={tab(false)} data-testid="tab-design-lab">
          <Palette className="h-4 w-4" aria-hidden /> {p({ en: "Practise: Design Studio", ur: "Practice: Design Studio" })}
        </Link>
      ) : excel ? (
        <Link href="/excel-lab" className={tab(false)} data-testid="tab-excel-lab">
          <Sheet className="h-4 w-4" aria-hidden /> {p({ en: "Practise: Excel Lab", ur: "Practice: Excel Lab" })}
        </Link>
      ) : freelance ? (
        <Link href="/freelance" className={tab(false)} data-testid="tab-freelance-lab">
          <Briefcase className="h-4 w-4" aria-hidden /> {p({ en: "Practise: Freelancing Lab", ur: "Practice: Freelancing Lab" })}
        </Link>
      ) : (
        <Link href={`/learn/${courseSlug}/lab`} className={tab(active === "lab")} aria-current={active === "lab" ? "page" : undefined} data-testid="tab-lab">
          <FlaskConical className="h-4 w-4" aria-hidden /> {p({ en: "Practise: Marketing Lab", ur: "Practice: Marketing Lab" })}
        </Link>
      )}
      {project && (
        <Link href={project.href} className={tab(false)} data-testid="tab-project">
          <Trophy className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Final project", ur: "Final project" })}</span><span className="sm:hidden">{p({ en: "Project", ur: "Project" })}</span>
        </Link>
      )}
    </nav>
  );
}
