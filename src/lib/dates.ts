import { APP_TIME_ZONE } from "@/config/scoring";

/** YYYY-MM-DD for a date in Pakistan time. */
export function pkDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** First day of the current month in Pakistan time, YYYY-MM-01. */
export function pkMonth(d: Date = new Date()): string {
  return pkDate(d).slice(0, 7) + "-01";
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** New streak after activity today, given the last active date. */
export function nextStreak(current: number, lastActive: string | null, today: string): number {
  if (lastActive === today) return Math.max(current, 1);
  if (lastActive === addDays(today, -1)) return current + 1;
  return 1;
}

/** Streak to display: it is broken if the learner missed yesterday and today. */
export function liveStreak(current: number, lastActive: string | null, today: string = pkDate()): number {
  if (!lastActive) return 0;
  if (lastActive === today || lastActive === addDays(today, -1)) return current;
  return 0;
}

export function formatDate(iso: string, lang: "en" | "ur" = "en"): string {
  return new Intl.DateTimeFormat(lang === "ur" ? "en-GB" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: APP_TIME_ZONE }).format(new Date(iso));
}
