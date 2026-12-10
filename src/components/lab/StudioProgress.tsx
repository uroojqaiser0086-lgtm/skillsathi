"use client";
// The Marketing Studio's progress inside the course's Marketing Lab tab, so learners see one
// marketing path: Studio lessons, the Ads simulator below, challenges and the capstone.
import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { MARKETING_ACTIVITIES } from "@content/marketing-studio";
import { useActivityState } from "../activity/useActivityState";
import { useApp } from "../AppProvider";

export function StudioProgress() {
  const { p } = useApp();
  const { state } = useActivityState("marketing");
  const prog = state?.progress ?? {};
  const levels = (["beginner", "intermediate", "advanced"] as const).map((lv) => {
    const xs = MARKETING_ACTIVITIES.filter((a) => a.level === lv);
    return { lv, passed: xs.filter((a) => prog[a.id]?.passed).length, total: xs.length };
  });
  const next = MARKETING_ACTIVITIES.find((a) => !prog[a.id]?.passed);
  return (
    <div className="card mb-4 p-5" data-testid="lab-marketing-studio">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700"><FlaskConical className="h-6 w-6" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">{p({ en: "Marketing Studio: the full marketing path", ur: "Marketing Studio: poora marketing raasta" })}</p>
          <p className="text-sm text-muted">{p({ en: "Organic planning, community and crisis, ads analysis, these Ads simulations, challenges and the capstone report, in one place.", ur: "Organic planning, community aur crisis, ads tajziya, yeh Ads simulations, challenges aur capstone report, ek jagah." })}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            {levels.map((l) => <span key={l.lv} className="rounded-lg bg-sand px-2 py-1 capitalize">{l.lv}: {l.passed}/{l.total}</span>)}
          </div>
        </div>
        <Link href={next ? `/marketing-studio/${next.id}` : "/marketing-studio"} className="btn btn-primary btn-sm shrink-0">{p({ en: "Continue", ur: "Jari rakhein" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>
    </div>
  );
}
