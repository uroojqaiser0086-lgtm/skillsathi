"use client";
// Excel Analytics Lab home: three levels (Learn, Practise, Apply), challenge mode, the capstone
// and a free sandbox. Each card shows difficulty, prerequisites, time, objectives and progress.
import { isArchived } from "@/lib/labOverrides";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileSpreadsheet, Flag, Lock, Trophy, Upload, CalendarDays } from "lucide-react";
import { EXCEL_EXERCISES, LEVELS, RUBRIC, getExercise } from "@content/excel-lab";
import type { Exercise } from "@/lib/excel/exercise";
import { useApp } from "../AppProvider";
import { useExcelState } from "./useExcelState";
import type { XlProgress } from "@/services/excelService";

function Card({ ex, progress }: { ex: Exercise; progress: XlProgress }) {
  const { p, appSettings, adminPreview } = useApp();
  if (isArchived(ex.id, appSettings.labOverrides) && !adminPreview) return null;
  const pr = progress[ex.id];
  const missing = ex.prereq.filter((id) => !progress[id]?.passed);
  const levelTone = ex.level === "beginner" ? "bg-sky-50 text-sky-800" : ex.level === "intermediate" ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-800";
  return (
    <Link href={`/excel-lab/${ex.id}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-400 hover:shadow-sm" data-testid={`xl-card-${ex.id}`}>
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold">
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-white">{ex.code}</span>
        <span className={`rounded px-1.5 py-0.5 capitalize ${levelTone}`}>{ex.level}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-slate-500"><Clock className="h-3.5 w-3.5" aria-hidden /> {ex.minutes} min</span>
      </div>
      <h3 className="font-bold text-slate-900">{p(ex.title)}</h3>
      <p className="mt-1 text-[13px] text-slate-600">{p(ex.summary)}</p>
      <ul className="mt-2 space-y-0.5 text-[12px] text-slate-600">
        {ex.objectives.slice(0, 3).map((o, i) => <li key={i}>• {p(o)}</li>)}
      </ul>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-[12px]">
        {pr?.passed ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> {p({ en: `Done · best ${pr.best}%`, ur: `Mukammal · best ${pr.best}%` })}</span>
        ) : pr ? (
          <span className="font-semibold text-amber-700">{p({ en: `Best ${pr.best}% · ${pr.attempts} attempt${pr.attempts > 1 ? "s" : ""}`, ur: `Best ${pr.best}% · ${pr.attempts} koshish` })}</span>
        ) : missing.length ? (
          <span className="inline-flex items-center gap-1 text-slate-500"><Lock className="h-3.5 w-3.5" aria-hidden /> {p({ en: `Best after ${missing.map((m) => getExercise(m)?.code).join(", ")}`, ur: `${missing.map((m) => getExercise(m)?.code).join(", ")} ke baad behtar` })}</span>
        ) : (
          <span className="text-slate-500">{p({ en: "Not started", ur: "Shuru nahi kiya" })}</span>
        )}
        <span className="ml-auto inline-flex items-center gap-1 font-bold text-amber-700">+{ex.xp} XP</span>
        <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden />
      </div>
    </Link>
  );
}

export function ExcelLabHub() {
  const { p } = useApp();
  const { state, error } = useExcelState();
  const progress = state?.progress ?? {};
  const lessons = EXCEL_EXERCISES.filter((e) => e.kind === "lesson");
  const challenges = EXCEL_EXERCISES.filter((e) => e.kind === "challenge");
  const cap = EXCEL_EXERCISES.find((e) => e.kind === "capstone")!;
  const done = EXCEL_EXERCISES.filter((e) => progress[e.id]?.passed).length;
  return (
    <div className="space-y-8 pb-10">
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold text-slate-900">{p({ en: "Excel Analytics Lab", ur: "Excel Analytics Lab" })}</h1>
            <p className="mt-1 max-w-2xl text-[15px] text-slate-700">{p({ en: "Work in a real spreadsheet on data from fictional Pakistani businesses: clean it, analyse it, build dashboards and make recommendations. Every attempt gets a fresh dataset, and your formulas are checked properly: typed-in answers don't count.", ur: "Fictional Pakistani businesses ke data par asal spreadsheet mein kaam karein: saaf karein, tajziya karein, dashboards banayein aur tajaweez dein. Har koshish par naya dataset, aur formulas sahi tareeqay se check hote hain: type kiye jawab nahi maane jate." })}</p>
          </div>
          <div className="rounded-xl bg-white px-4 py-3 text-center ring-1 ring-emerald-200">
            <div className="text-2xl font-extrabold text-emerald-800">{done}/{EXCEL_EXERCISES.length}</div>
            <div className="text-[12px] text-slate-600">{p({ en: "completed", ur: "mukammal" })}</div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/excel-lab/${lessons.find((e) => !progress[e.id]?.passed)?.id ?? cap.id}`} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">{p({ en: "Continue", ur: "Jari rakhein" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          <Link href="/excel-lab/daily" className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100" data-testid="xl-daily"><CalendarDays className="h-4 w-4" aria-hidden /> {p({ en: "Today's Excel task (+20 XP)", ur: "Aaj ka Excel kaam (+20 XP)" })}</Link>
          <Link href="/excel-lab/sandbox" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Upload className="h-4 w-4" aria-hidden /> {p({ en: "Free sandbox (upload your own file)", ur: "Free sandbox (apni file upload karein)" })}</Link>
        </div>
        {error && <p className="mt-3 text-sm text-rose-700">{p({ en: "We couldn't load your progress. You can still practise.", ur: "Aap ki progress load nahi hui. Practice phir bhi kar sakte hain." })}</p>}
      </section>

      {LEVELS.map((lv) => (
        <section key={lv.id}>
          <div className="mb-3 flex items-baseline gap-3">
            <h2 className="text-lg font-extrabold">{p(lv.label)}</h2>
            <p className="text-[13px] text-slate-600">{p(lv.blurb)}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {lessons.filter((e) => e.level === lv.id).map((e) => <Card key={e.id} ex={e} progress={progress} />)}
          </div>
        </section>
      ))}

      <section>
        <div className="mb-3 flex items-baseline gap-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Flag className="h-5 w-5 text-amber-600" aria-hidden /> {p({ en: "Challenge mode", ur: "Challenge mode" })}</h2>
          <p className="text-[13px] text-slate-600">{p({ en: "Realistic scenarios with less hand-holding. Pass at 70% (Find the Mistake: 80%).", ur: "Kam madad wale haqeeqi scenarios. 70% par pass (Find the Mistake: 80%)." })}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {challenges.map((e) => <Card key={e.id} ex={e} progress={progress} />)}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Trophy className="h-10 w-10 shrink-0 text-amber-500" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold">{p(cap.title)}</h2>
            <p className="mt-1 text-[14px] text-slate-700">{p(cap.summary)}</p>
            <p className="mt-2 text-[13px] text-slate-600">{p({ en: "Scored on a rubric:", ur: "Rubric par score:" })} {["cleaning", "formulas", "analysis", "visualisation", "dashboard", "insights"].map((k) => p(RUBRIC[k].label)).join(" · ")}. {p({ en: "Pass at 70%. Improve and resubmit as often as you like.", ur: "70% par pass. Jitni baar chahein behtar karke dobara jama karein." })}</p>
            {progress[cap.id] && <p className="mt-2 text-sm font-semibold text-emerald-700">{p({ en: `Best score ${progress[cap.id].best}%`, ur: `Best score ${progress[cap.id].best}%` })}{progress[cap.id].passed ? " ✓" : ""}</p>}
          </div>
          <Link href={`/excel-lab/${cap.id}`} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"><FileSpreadsheet className="h-4 w-4" aria-hidden /> {p({ en: "Open capstone", ur: "Capstone kholein" })}</Link>
        </div>
      </section>
    </div>
  );
}
