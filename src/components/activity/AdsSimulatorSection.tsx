"use client";
// The Ads Manager simulator inside the Marketing Studio, so the whole marketing path (organic,
// community, ads analysis, live ad simulations, challenges, capstone) lives in one place.
import Link from "next/link";
import { CheckCircle2, Lock, Megaphone, Zap } from "lucide-react";
import { CHALLENGES, challengeUnlocked, getBusiness } from "@content/lab";
import { useLabRuns } from "../lab/useLabRuns";
import { useApp } from "../AppProvider";

const COURSE = "social-media-management";

export function AdsSimulatorSection() {
  const { p, adminPreview } = useApp();
  const { runs } = useLabRuns();
  const completed = new Set((runs ?? []).filter((r) => r.goalMet).map((r) => r.challengeSlug));
  const list = CHALLENGES.filter((c) => c.goals.length > 0);
  const done = list.filter((c) => completed.has(c.slug)).length;
  return (
    <section data-testid="studio-ads">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-extrabold"><Megaphone className="h-5 w-5 text-indigo-600" aria-hidden /> {p({ en: "Ads Manager simulator", ur: "Ads Manager simulator" })}</h2>
      <p className="mb-3 text-sm text-slate-600">{p({ en: `Run simulated Facebook/Instagram campaigns and hit real goals. ${done} of ${list.length} goals met. Nothing is published and no money is spent.`, ur: `Simulated Facebook/Instagram campaigns chalayein aur goals poore karein. ${list.length} mein se ${done} poore. Kuch publish nahi hota, koi paisa nahi lagta.` })}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const open = adminPreview || challengeUnlocked(c, completed);
          const met = completed.has(c.slug);
          const b = c.businessSlug ? getBusiness(c.businessSlug) : null;
          const body = (
            <div className={`h-full rounded-xl border bg-white p-3 ${open ? "border-slate-200 hover:border-indigo-400" : "border-slate-200 opacity-60"} ${met ? "border-emerald-300" : ""}`}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="uppercase tracking-wide text-slate-500">{c.level}</span>
                <span className="inline-flex items-center gap-1 text-amber-700"><Zap className="h-3 w-3" aria-hidden /> {c.xp} XP</span>
              </div>
              <p className="mt-1 font-bold">{b?.icon ?? "🧪"} {p(c.title)}</p>
              <p className="mt-1 text-xs text-slate-600">{p(c.brief)}</p>
              <p className="mt-2 text-xs font-semibold">
                {met ? <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3 w-3" aria-hidden /> {p({ en: "Goal met", ur: "Goal poora" })}</span> : !open ? <span className="inline-flex items-center gap-1 text-slate-500"><Lock className="h-3 w-3" aria-hidden /> {p({ en: "Locked: meet earlier goals first", ur: "Band: pehle goals poore karein" })}</span> : <span className="text-indigo-700">{p({ en: "Open simulator →", ur: "Simulator kholein →" })}</span>}
              </p>
            </div>
          );
          return open ? <Link key={c.slug} href={`/learn/${COURSE}/lab/${c.platform}?challenge=${c.slug}`} data-testid={`studio-ads-${c.slug}`}>{body}</Link> : <div key={c.slug} aria-disabled="true">{body}</div>;
        })}
      </div>
    </section>
  );
}
