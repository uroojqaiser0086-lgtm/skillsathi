"use client";
// Each course in three levels: Beginner (the lessons plus beginner lab work), Intermediate and
// Advanced (practical lab work, challenges and the capstone). Progress comes from real attempts.
import Link from "next/link";
import { useEffect, useState } from "react";
import { CATALOG, LAB_META, type Lab, type Level } from "@/lib/portfolio/catalog";
import type { Best } from "@/lib/portfolio/report";
import { loadAllBest } from "@/services/portfolioService";
import { useApp } from "./AppProvider";
import { ProgressBar } from "./ui";
import { LevelPill } from "./ds/bits";
import { Reveal } from "./ds/motion";
import { Ic } from "./ds/Icon";

const LEVELS: { id: Level; label: { en: string; ur: string }; blurb: { en: string; ur: string } }[] = [
  { id: "beginner", label: { en: "Beginner", ur: "Beginner" }, blurb: { en: "Lessons and first practical tasks", ur: "Lessons aur pehle practical kaam" } },
  { id: "intermediate", label: { en: "Intermediate", ur: "Intermediate" }, blurb: { en: "Realistic tasks on messy, real-looking data and briefs", ur: "Asal jaise data aur briefs par kaam" } },
  { id: "advanced", label: { en: "Advanced", ur: "Advanced" }, blurb: { en: "Challenges and a capstone you can show employers", ur: "Challenges aur capstone jo aap dikha sakein" } },
];

export function CourseLevels({ courseSlug, lessonPct }: { courseSlug: string; lessonPct: number }) {
  const { p } = useApp();
  const lab = (Object.keys(LAB_META) as Lab[]).find((l) => LAB_META[l].course === courseSlug);
  const [best, setBest] = useState<Record<string, Best> | null>(null);
  useEffect(() => {
    if (lab) loadAllBest().then(setBest).catch(() => setBest({}));
  }, [lab]);
  if (!lab) return null;
  return (
    <section className="mt-6" aria-labelledby="levels-h" data-testid="course-levels">
      <p className="eyebrow">{p({ en: "Levels", ur: "Levels" })}</p>
      <h2 id="levels-h" className="mt-1 text-2xl font-bold">{p({ en: "Your path: three levels", ur: "Aap ka raasta: teen levels" })}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {LEVELS.map((lv, li) => {
          const items = CATALOG.filter((c) => c.lab === lab && c.level === lv.id);
          const passed = best ? items.filter((c) => best[c.id]?.passed).length : 0;
          const labPct = items.length ? Math.round((passed / items.length) * 100) : 0;
          const pct = lv.id === "beginner" ? Math.round((lessonPct + labPct) / 2) : labPct;
          const next = items.find((c) => !best?.[c.id]?.passed) ?? items[0];
          return (
            <Reveal key={lv.id} delay={li * 80} className={`card relative overflow-hidden p-5 ${pct === 100 ? "!border-[var(--cc)]" : ""}`} data-testid={`level-${lv.id}`}>
              <div className="flex items-center justify-between gap-2">
                <LevelPill level={lv.id}>{p(lv.label)}</LevelPill>
                {pct === 100 && <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--cc,var(--color-jade-600))] text-white"><Ic name="check" className="h-3.5 w-3.5" /></span>}
              </div>
              <p className="mt-2 text-sm">{p(lv.blurb)}</p>
              <div className="mt-3 flex items-center gap-2">
                <ProgressBar value={pct} label={p(lv.label)} />
                <span className="font-mono text-sm font-bold">{pct}%</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {lv.id === "beginner" ? `${p({ en: "Lessons and practice", ur: "Lessons aur practice" })} ${lessonPct}% · ` : ""}
                {passed}/{items.length} {p({ en: "lab tasks", ur: "lab kaam" })}
              </p>
              {next && (
                <Link href={next.href} className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[var(--ci,var(--color-jade-700))] hover:underline">
                  {p({ en: "Open", ur: "Kholein" })}: {p(next.title)} <Ic name="arrow" className="h-3.5 w-3.5" />
                </Link>
              )}
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
