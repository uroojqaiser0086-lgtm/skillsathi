// Achievement definitions for the admin console. The earning rules live in
// src/lib/portfolio/report.ts (computed from real progress, so they can't be claimed twice);
// admins can rename and re-describe them (app_settings "achievement_text").
import { achievements } from "@/lib/portfolio/report";
import type { AchievementText } from "@/lib/adminConfig";

const RULES: Record<string, string> = {
  "cap-excel": "passing the Excel Lab capstone",
  "cap-canva": "passing the Design Studio capstone",
  "cap-marketing": "passing the Marketing Studio capstone",
  "cap-cross": "passing the Build a Business capstone",
  "fl-ready": "the freelancing readiness report says 'ready'",
  "fl-five": "a simulated client gives 5 stars",
  challenger: "passing every challenge in one lab",
  "weekly-3": "passing 3 weekly challenges",
  "advanced-capstone": "Build a Business capstone plus two course capstones",
};

export const ACHIEVEMENTS = achievements({}, {}).map((a) => ({ id: a.id, title: a.title, desc: a.body, rule: RULES[a.id] ?? "see code" }));

/** Apply admin wording to a computed achievement list. */
export function withAchievementText<T extends { id: string; title: { en: string; ur: string }; body: { en: string; ur: string } }>(list: T[], text: AchievementText = {}): T[] {
  return list.map((a) => ({ ...a, title: text[a.id]?.title ?? a.title, body: text[a.id]?.desc ?? a.body }));
}
