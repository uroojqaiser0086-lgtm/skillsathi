"use client";
import { Flame, Zap } from "lucide-react";
import { liveStreak } from "@/lib/dates";
import { useApp } from "./AppProvider";

/** XP and streak chips shown in the top bar. */
export function XpStreak() {
  const { stats, t } = useApp();
  const streak = stats ? liveStreak(stats.currentStreak, stats.lastActiveDate) : 0;
  return (
    <div className="flex items-center gap-2">
      <span title={t("streak")} className="inline-flex items-center gap-1 rounded-xl bg-coral-50 px-2.5 py-1.5 text-sm font-bold text-coral-600" data-testid="streak-chip">
        <Flame className="h-4 w-4" aria-hidden />
        {streak}
        <span className="sr-only">{t("streak")}</span>
      </span>
      <span title={t("totalXp")} className="inline-flex items-center gap-1 rounded-xl bg-gold-100 px-2.5 py-1.5 text-sm font-bold text-gold-700" data-testid="xp-chip">
        <Zap className="h-4 w-4" aria-hidden />
        {stats?.totalXp ?? 0} XP
      </span>
    </div>
  );
}
