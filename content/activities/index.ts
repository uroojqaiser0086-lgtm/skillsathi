// Registry of every practice activity (Marketing Lab expansion, Freelancing Lab practice,
// cross-course projects), so one API route and one workspace serve them all.
// Weekly challenges: "wk-N" is week N's challenge (PKT weeks from 1 Jan 2026), rotating through
// the challenge pool. XP is paid once per week id, and only this week's or last week's
// challenge can be submitted, so it can't be farmed.
import type { Activity } from "@/lib/activity/types";
import { MARKETING_ACTIVITIES } from "../marketing-studio";
import { FREELANCE_ACTIVITIES } from "../freelance/activities";
import { CROSS_ACTIVITIES } from "../cross";
import { pkDayIndex } from "../design-lab";

export const ACTIVITIES: Activity[] = [...MARKETING_ACTIVITIES, ...FREELANCE_ACTIVITIES, ...CROSS_ACTIVITIES];

export const WEEKLY_XP = 60;
export const weekIndex = (now = Date.now()) => Math.floor(pkDayIndex(now) / 7);
const POOL = ACTIVITIES.filter((a) => a.kind === "challenge" || (a.lab === "cross" && a.kind === "lesson"));

/** "Challenge: scope creep" -> "scope creep", so the weekly title doesn't say "challenge" twice. */
export function bareTitle(t: string): string {
  const out = t.replace(/^\s*(?:weekly\s+)?challenge\s*[:\-–]\s*/i, "").replace(/^\s*hafta\s+war\s+challenge\s*[:\-–]\s*/i, "");
  return out ? out.charAt(0).toUpperCase() + out.slice(1) : t;
}

export function weeklyActivity(week: number): Activity {
  const base = POOL[((week % POOL.length) + POOL.length) % POOL.length];
  return {
    ...base,
    id: `wk-${week}`,
    code: `W${week + 1}`,
    kind: "challenge",
    title: { en: `Weekly challenge: ${bareTitle(base.title.en)}`, ur: `Hafta war challenge: ${bareTitle(base.title.ur)}` },
    xp: WEEKLY_XP,
    prereq: [],
  };
}

/** Only this week's and last week's challenge, and today's or yesterday's daily drill, can be submitted. */
export function weeklyOpen(id: string, now = Date.now()): boolean {
  const d = /^(?:mk|fl)-daily-(\d{1,5})$/.exec(id);
  if (d) {
    const today = pkDayIndex(now);
    return Number(d[1]) === today || Number(d[1]) === today - 1;
  }
  const m = /^wk-(\d{1,4})$/.exec(id);
  if (!m) return true;
  const w = Number(m[1]);
  const cur = weekIndex(now);
  return w === cur || w === cur - 1;
}

// Daily drills (Marketing and Freelancing): one lesson per day from the lab's lesson pool.
export const DAILY_XP = 20;
export function dailyActivity(lab: "mk" | "fl", day: number): Activity | undefined {
  const pool = ACTIVITIES.filter((a) => a.lab === (lab === "mk" ? "marketing" : "freelance") && a.kind === "lesson");
  if (!pool.length) return undefined;
  const base = pool[((day % pool.length) + pool.length) % pool.length];
  return { ...base, id: `${lab}-daily-${day}`, code: "Daily", prereq: [], xp: DAILY_XP, title: { en: `Daily drill: ${base.title.en}`, ur: `Aaj ki mashq: ${base.title.ur}` } };
}
export { pkDayIndex };

export function getActivity(id: string): Activity | undefined {
  const m = /^wk-(\d{1,4})$/.exec(id);
  if (m) return weeklyActivity(Number(m[1]));
  const d = /^(mk|fl)-daily-(\d{1,5})$/.exec(id);
  if (d) return dailyActivity(d[1] as "mk" | "fl", Number(d[2]));
  return ACTIVITIES.find((a) => a.id === id);
}
