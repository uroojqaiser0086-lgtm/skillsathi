"use client";
// Learn / Practise / Final Project tabs on courses that have a Lab.
import Link from "next/link";
import { Ic } from "../ds/Icon";
import { courseIdOf } from "../ds/course";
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
  const tab = (_on: boolean) => "focus-ring";
  return (
    <nav aria-label={p({ en: "Course sections", ur: "Course ke hissay" })} className="ss-tabs mb-5" data-course={courseIdOf(courseSlug) ?? undefined}>
      <Link href={`/learn/${courseSlug}`} className={tab(active === "learn")} aria-current={active === "learn" ? "page" : undefined} data-testid="tab-learn">
        <Ic name="book" /> {p({ en: "Learn", ur: "Seekhein" })}
      </Link>
      {design ? (
        <Link href="/design-lab" className={tab(false)} data-testid="tab-design-lab">
          <Ic name="dumbbell" /> {p({ en: "Practise: Design Studio", ur: "Practice: Design Studio" })}
        </Link>
      ) : excel ? (
        <Link href="/excel-lab" className={tab(false)} data-testid="tab-excel-lab">
          <Ic name="dumbbell" /> {p({ en: "Practise: Excel Lab", ur: "Practice: Excel Lab" })}
        </Link>
      ) : freelance ? (
        <Link href="/freelance" className={tab(false)} data-testid="tab-freelance-lab">
          <Ic name="dumbbell" /> {p({ en: "Practise: Freelancing Lab", ur: "Practice: Freelancing Lab" })}
        </Link>
      ) : (
        <Link href={`/learn/${courseSlug}/lab`} className={tab(active === "lab")} aria-current={active === "lab" ? "page" : undefined} data-testid="tab-lab">
          <Ic name="flask" /> {p({ en: "Practise: Marketing Lab", ur: "Practice: Marketing Lab" })}
        </Link>
      )}
      {project && (
        <Link href={project.href} className={tab(false)} data-testid="tab-project">
          <Ic name="flag" /> <span className="hidden sm:inline">{p({ en: "Final project", ur: "Final project" })}</span><span className="sm:hidden">{p({ en: "Project", ur: "Project" })}</span>
        </Link>
      )}
      <Link href={`/journey?course=${courseSlug}`} className="focus-ring" data-testid="tab-journey">
        <Ic name="journey" /> {p({ en: "Journey map", ur: "Journey map" })}
      </Link>
    </nav>
  );
}
