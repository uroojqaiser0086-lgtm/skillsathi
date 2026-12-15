// Settings the admin console can change without a code release (stored in app_settings).
import type { Verdict } from "@/config/scoring";

/** Platform learning tools that can be switched off for everyone (key in app_settings "features"). */
export const FEATURES = [
  { key: "mistake_gym", name: "Mistake Gym", what: "Re-practise questions learners got wrong (/gym and the dashboard suggestion)." },
  { key: "daily_drills", name: "Daily drills", what: "The daily Excel task, daily design brief and daily marketing/freelancing drills." },
  { key: "concept_drawer", name: "Learn this concept", what: "The concept reference button on lab exercises." },
  { key: "course_resources", name: "Recommended resources", what: "The admin-chosen links on each course page." },
] as const;
export type FeatureKey = (typeof FEATURES)[number]["key"];
export const featureOn = (features: Record<string, boolean> | undefined, key: FeatureKey) => features?.[key] !== false;

/** XP for graded practice answers by verdict (app_settings "xp_values"). */
export const XP_KEYS: Verdict[] = ["correct", "partly", "incorrect", "unsure"];
export type XpValues = Partial<Record<Verdict, number>>;
export function xpFor(verdict: Verdict, values: XpValues | undefined, fallback: Record<Verdict, number>): number {
  const v = values?.[verdict];
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100 ? Math.round(v) : fallback[verdict];
}

export type CourseResources = Record<string, { title: string; url: string }[]>;
export type AchievementText = Record<string, { title?: { en: string; ur: string }; desc?: { en: string; ur: string } }>;
