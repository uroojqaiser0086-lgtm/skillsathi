"use client";
// Design Studio home: today's brief, three levels, What's Wrong With This Design, challenges,
// the branding capstone and a free studio.
import { isArchived } from "@/lib/labOverrides";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Clock, Flag, Lock, PenTool, Trophy } from "lucide-react";
import { DESIGN_EXERCISES, DESIGN_LEVELS, dailyExercise, getDesignExercise, pkDayIndex } from "@content/design-lab";
import type { DExercise } from "@/lib/design/exercise";
import { useApp } from "../AppProvider";
import { PageView } from "./Render";
import { useDesignState } from "./useDesignState";
import type { DsProgress } from "@/services/designService";

function Card({ ex, progress }: { ex: DExercise; progress: DsProgress }) {
  const { p, appSettings, adminPreview } = useApp();
  if (isArchived(ex.id, appSettings.labOverrides) && !adminPreview) return null;
  const pr = progress[ex.id];
  const missing = ex.prereq.filter((id) => !progress[id]?.passed);
  const preview = ex.make(7).project.pages[0];
  const tone = ex.level === "beginner" ? "bg-sky-50 text-sky-800" : ex.level === "intermediate" ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-800";
  return (
    <Link href={`/design-lab/${ex.id}`} className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-violet-400 hover:shadow-sm" data-testid={`ds-card-${ex.id}`}>
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
        {preview.els.length ? <PageView page={preview} className="max-h-24 max-w-24" /> : <PenTool className="h-8 w-8 text-slate-400" aria-hidden />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded bg-slate-900 px-1.5 py-0.5 text-white">{ex.code}</span>
          <span className={`rounded px-1.5 py-0.5 capitalize ${tone}`}>{ex.level}</span>
          <span className="ml-auto inline-flex items-center gap-1 text-slate-500"><Clock className="h-3.5 w-3.5" aria-hidden /> {ex.minutes} min</span>
        </div>
        <h3 className="font-bold leading-snug">{p(ex.title)}</h3>
        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-600">{p(ex.summary)}</p>
        <div className="mt-auto flex items-center gap-2 pt-1.5 text-[12px]">
          {pr?.passed ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> best {pr.best}%</span> : pr ? <span className="font-semibold text-amber-700">best {pr.best}%</span> : missing.length ? <span className="inline-flex items-center gap-1 text-slate-500"><Lock className="h-3.5 w-3.5" aria-hidden /> {p({ en: `Best after ${missing.map((m) => getDesignExercise(m)?.code).join(", ")}`, ur: `${missing.map((m) => getDesignExercise(m)?.code).join(", ")} ke baad` })}</span> : <span className="text-slate-500">{p({ en: "Not started", ur: "Shuru nahi" })}</span>}
          <span className="ml-auto font-bold text-amber-700">+{ex.xp} XP</span>
          <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-violet-700" aria-hidden />
        </div>
      </div>
    </Link>
  );
}

export function DesignHub() {
  const { p } = useApp();
  const { state } = useDesignState();
  const progress = state?.progress ?? {};
  const today = dailyExercise(pkDayIndex());
  const doneToday = progress[today.id]?.passed;
  const lessons = DESIGN_EXERCISES.filter((e) => e.kind === "lesson");
  const wrong = DESIGN_EXERCISES.filter((e) => e.kind === "wrong");
  const challenges = DESIGN_EXERCISES.filter((e) => e.kind === "challenge");
  const cap = DESIGN_EXERCISES.find((e) => e.kind === "capstone")!;
  return (
    <div className="space-y-8 pb-10">
      <section className="grid gap-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-2xl font-extrabold">{p({ en: "Design Studio", ur: "Design Studio" })}</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-700">{p({ en: "Design real posts, posters, stories and brand kits for fictional Pakistani businesses in SkillSathi's own Canva-style editor. Every design is checked against professional rules (contrast, hierarchy, alignment, fonts, colours) and Sathi can look at your design and give feedback.", ur: "SkillSathi ke apne Canva jaise editor mein fictional Pakistani businesses ke liye asal posts, posters, stories aur brand kits banayein. Har design professional usoolon (contrast, hierarchy, alignment, fonts, rang) par check hota hai aur Sathi aap ka design dekh kar feedback de sakta hai." })}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/design-lab/${[...wrong, ...lessons].find((e) => !progress[e.id]?.passed)?.id ?? cap.id}`} className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800">{p({ en: "Continue", ur: "Jari rakhein" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <Link href="/design-lab/studio" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><PenTool className="h-4 w-4" aria-hidden /> {p({ en: "Free studio", ur: "Free studio" })}</Link>
          </div>
        </div>
        <Link href="/design-lab/daily" className="rounded-xl border border-violet-200 bg-white p-4 hover:border-violet-400" data-testid="ds-daily">
          <div className="flex items-center gap-2 text-sm font-bold text-violet-800"><CalendarDays className="h-4 w-4" aria-hidden /> {p({ en: "Today's brief", ur: "Aaj ka brief" })}{doneToday && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="done" />}</div>
          <p className="mt-1 text-[14px] font-semibold">{p(today.summary)}</p>
          <p className="mt-1 text-[12px] text-slate-500">{p({ en: "Same brief for every learner. A new one every midnight (Pakistan time). +20 XP once a day.", ur: "Har learner ke liye ek jaisa brief. Har aadhi raat naya (Pakistan waqt). Din mein ek baar +20 XP." })}</p>
        </Link>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">{p({ en: "What's wrong with this design?", ur: "Is design mein kya ghalat hai?" })}</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{wrong.map((e) => <Card key={e.id} ex={e} progress={progress} />)}</div>
      </section>

      {DESIGN_LEVELS.map((lv) => (
        <section key={lv.id}>
          <div className="mb-3 flex items-baseline gap-3"><h2 className="text-lg font-extrabold">{p(lv.label)}</h2><p className="text-[13px] text-slate-600">{p(lv.blurb)}</p></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{lessons.filter((e) => e.level === lv.id).map((e) => <Card key={e.id} ex={e} progress={progress} />)}</div>
        </section>
      ))}

      <section>
        <div className="mb-3 flex items-baseline gap-3"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Flag className="h-5 w-5 text-amber-600" aria-hidden /> {p({ en: "Challenge mode", ur: "Challenge mode" })}</h2><p className="text-[13px] text-slate-600">{p({ en: "Realistic client situations. Pass at 70%.", ur: "Asal client halaat. 70% par pass." })}</p></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{challenges.map((e) => <Card key={e.id} ex={e} progress={progress} />)}</div>
      </section>

      <section className="flex flex-wrap items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Trophy className="h-10 w-10 shrink-0 text-amber-500" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">{p(cap.title)}</h2>
          <p className="mt-1 text-[14px] text-slate-700">{p(cap.summary)}</p>
          <p className="mt-1 text-[13px] text-slate-600">{p({ en: "Rubric: logo, brand consistency, brief, legibility, layout, hierarchy and your design reasoning. Pass at 70%; improve and resubmit any time; export the package as PDF.", ur: "Rubric: logo, brand yaksaniyat, brief, parhne ki sahulat, layout, hierarchy aur design ki soch. 70% par pass; jab chahein behtar karke dobara jama; package PDF mein export." })}</p>
          {progress[cap.id] && <p className="mt-1 text-sm font-semibold text-emerald-700">best {progress[cap.id].best}%{progress[cap.id].passed ? " ✓" : ""}</p>}
        </div>
        <Link href={`/design-lab/${cap.id}`} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">{p({ en: "Open capstone", ur: "Capstone kholein" })}</Link>
      </section>
    </div>
  );
}
