"use client";
import { useEffect, useRef } from "react";
import { liveStreak } from "@/lib/dates";
import { useApp } from "./AppProvider";
import { Ic } from "./ds/Icon";
import { CountUp, flyXP } from "./ds/motion";

/** XP and streak chips shown in the top bar. When the saved XP goes up, "+N XP" flies here. */
export function XpStreak() {
  const { stats, t } = useApp();
  const streak = stats ? liveStreak(stats.currentStreak, stats.lastActiveDate) : 0;
  const xp = stats?.totalXp ?? 0;
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (stats == null) return;
    if (prev.current != null && xp > prev.current) flyXP(xp - prev.current);
    prev.current = xp;
  }, [xp, stats]);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <span title={t("streak")} className="ss-streak max-sm:!hidden" data-testid="streak-chip">
        <Ic name="flame" />
        {streak}
        <span className="sr-only">{t("streak")}</span>
      </span>
      <span title={t("totalXp")} className="ss-xp" data-testid="xp-chip" data-xp-target>
        <Ic name="zap" />
        <CountUp value={xp} />
        <span className="sr-only">XP</span>
      </span>
    </div>
  );
}
