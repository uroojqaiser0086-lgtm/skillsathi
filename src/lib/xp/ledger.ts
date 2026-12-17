import { addDays, pkDate } from "@/lib/dates";

/**
 * One XP ledger for every place XP is shown (total, daily goal, chart, week strip).
 * Every way to earn XP writes one of these rows: graded answers, Marketing Lab runs,
 * Freelancing Lab, and practice XP (Excel, Design, Learn lessons, practice activities).
 * The weekly league reads the same four tables on the server.
 */
export type XpSource = "graded" | "marketing_lab" | "freelancing" | "practice";
export type XpEvent = { xp: number; at: string; source: XpSource; detail?: string };

/** Pakistan-time day (YYYY-MM-DD) of an event. */
export const eventDay = (e: Pick<XpEvent, "at">) => pkDate(new Date(e.at));

export function xpTotal(events: XpEvent[]): number {
  return events.reduce((a, e) => a + (e.xp > 0 ? e.xp : 0), 0);
}

/** XP earned on one Pakistan-time day (default: today). */
export function xpOnDay(events: XpEvent[], day: string = pkDate()): number {
  return xpTotal(events.filter((e) => eventDay(e) === day));
}

/** XP per day for the last n days ending today (Pakistan time), oldest first. */
export function xpByDay(events: XpEvent[], n: number, today: string = pkDate()): { day: string; xp: number }[] {
  const per = new Map<string, number>();
  for (const e of events) if (e.xp > 0) per.set(eventDay(e), (per.get(eventDay(e)) ?? 0) + e.xp);
  return Array.from({ length: n }, (_, k) => {
    const d = addDays(today, k - (n - 1));
    return { day: d, xp: per.get(d) ?? 0 };
  });
}

/** Days with any XP-earning activity. */
export function activeDays(events: XpEvent[]): Set<string> {
  return new Set(events.map(eventDay));
}
