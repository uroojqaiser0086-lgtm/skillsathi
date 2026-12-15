"use client";
// A hub for a set of practice activities, grouped, with challenges and a capstone.
import { isArchived } from "@/lib/labOverrides";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2, Clock, Flag, Lock, Trophy } from "lucide-react";
import type { Bi } from "@content/types";
import { getActivity } from "@content/activities";
import type { Activity } from "@/lib/activity/types";
import { useApp } from "../AppProvider";
import { useActivityState } from "./useActivityState";

export function ActivityCard({ a, base, progress }: { a: Activity; base: string; progress: Record<string, { best: number; passed: boolean }> }) {
  const { p, appSettings, adminPreview } = useApp();
  if (isArchived(a.id, appSettings.labOverrides) && !adminPreview) return null;
  const pr = progress[a.id];
  const missing = a.prereq.filter((id) => !progress[id]?.passed);
  const tone = a.level === "beginner" ? "bg-sky-50 text-sky-800" : a.level === "intermediate" ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-800";
  return (
    <Link href={`${base}/${a.id}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-400 hover:shadow-sm" data-testid={`act-card-${a.id}`}>
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold">
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-white">{a.code}</span>
        <span className={`rounded px-1.5 py-0.5 capitalize ${tone}`}>{a.level}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-slate-500"><Clock className="h-3.5 w-3.5" aria-hidden /> {a.minutes} min</span>
      </div>
      <h3 className="font-bold">{p(a.title)}</h3>
      <p className="mt-1 text-[13px] text-slate-600">{p(a.summary)}</p>
      <div className="mt-auto flex items-center gap-2 pt-3 text-[12px]">
        {pr?.passed ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> best {pr.best}%</span> : pr ? <span className="font-semibold text-amber-700">best {pr.best}%</span> : missing.length ? <span className="inline-flex items-center gap-1 text-slate-500"><Lock className="h-3.5 w-3.5" aria-hidden /> {p({ en: `Best after ${missing.map((m) => getActivity(m)?.code).join(", ")}`, ur: `${missing.map((m) => getActivity(m)?.code).join(", ")} ke baad` })}</span> : <span className="text-slate-500">{p({ en: "Not started", ur: "Shuru nahi" })}</span>}
        <span className="ml-auto font-bold text-amber-700">+{a.xp} XP</span>
        <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-700" aria-hidden />
      </div>
    </Link>
  );
}

export function ActivityHub({ lab, base, title, intro, groups, extra, afterLessons }: { lab: string; base: string; title: Bi; intro: Bi; groups: { label: Bi; ids: string[] }[]; extra?: ReactNode; afterLessons?: ReactNode }) {
  const { p } = useApp();
  const { state } = useActivityState(lab);
  const progress = state?.progress ?? {};
  const all = groups.flatMap((g) => g.ids.map((id) => getActivity(id)!)).filter(Boolean);
  const challenges = all.filter((a) => a.kind === "challenge");
  const cap = all.find((a) => a.kind === "capstone");
  const lessonGroups = groups.map((g) => ({ ...g, ids: g.ids.filter((id) => getActivity(id)?.kind === "lesson") })).filter((g) => g.ids.length);
  return (
    <div className="space-y-8 pb-10">
      <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5">
        <h1 className="text-2xl font-extrabold">{p(title)}</h1>
        <p className="mt-1 max-w-3xl text-[15px] text-slate-700">{p(intro)}</p>
        {extra}
      </section>
      {lessonGroups.map((g, i) => (
        <section key={i}>
          <h2 className="mb-3 text-lg font-extrabold">{p(g.label)}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{g.ids.map((id) => <ActivityCard key={id} a={getActivity(id)!} base={base} progress={progress} />)}</div>
        </section>
      ))}
      {afterLessons}
      {challenges.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Flag className="h-5 w-5 text-amber-600" aria-hidden /> {p({ en: "Challenge mode", ur: "Challenge mode" })}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{challenges.map((a) => <ActivityCard key={a.id} a={a} base={base} progress={progress} />)}</div>
        </section>
      )}
      {cap && (
        <section className="flex flex-wrap items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5">
          <Trophy className="h-10 w-10 shrink-0 text-amber-500" aria-hidden />
          <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold">{p(cap.title)}</h2><p className="mt-1 text-[14px] text-slate-700">{p(cap.summary)}</p>{progress[cap.id] && <p className="mt-1 text-sm font-semibold text-emerald-700">best {progress[cap.id].best}%{progress[cap.id].passed ? " ✓" : ""}</p>}</div>
          <Link href={`${base}/${cap.id}`} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">{p({ en: "Open capstone", ur: "Capstone kholein" })}</Link>
        </section>
      )}
    </div>
  );
}
