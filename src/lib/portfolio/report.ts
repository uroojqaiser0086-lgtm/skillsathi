// Competency report and achievements, computed only from the learner's own best attempts.
import type { Bi } from "@content/types";
import { CATALOG, LAB_META, type Lab, type Level } from "./catalog";

export type Best = { id: string; lab: string; best: number; passed: boolean; attempts: number; lastAt: string };
export type Competency = { skill: string; score: number; done: number; total: number; band: "strong" | "competent" | "developing" | "not_started" };
export type Achievement = { id: string; title: Bi; body: Bi; earned: boolean; at?: string };

const BAND: Record<Competency["band"], Bi> = {
  strong: { en: "Strong", ur: "Mazboot" },
  competent: { en: "Competent", ur: "Qabil" },
  developing: { en: "Developing", ur: "Behtar ho raha" },
  not_started: { en: "Not started", ur: "Shuru nahi" },
};
/** "Strong" needs 80%+ over at least two attempted exercises (the rule shown on the portfolio). */
export const STRONG_SCORE = 80;
export const STRONG_MIN_EXERCISES = 2;
/** "Competent" needs 60%+ and two passed exercises (one, when only one exercise teaches the skill). */
export const COMPETENT_SCORE = 60;
export const COMPETENT_MIN_PASSED = 2;
export const bandLabel = (b: Competency["band"]) => BAND[b];

/** Per skill: the average best score over exercises that teach it (unattempted ones count as 0 for coverage, not for the score). */
export function competencies(best: Record<string, Best>, labs?: Lab[]): Competency[] {
  const by = new Map<string, { scores: number[]; passed: number; total: number }>();
  for (const c of CATALOG) {
    if (labs && !labs.includes(c.lab)) continue;
    for (const s of c.skills) {
      const cur = by.get(s) ?? { scores: [], passed: 0, total: 0 };
      cur.total++;
      const b = best[c.id];
      if (b) {
        cur.scores.push(b.best);
        if (b.passed) cur.passed++;
      }
      by.set(s, cur);
    }
  }
  return [...by.entries()]
    .map(([skill, v]) => {
      const score = v.scores.length ? Math.round(v.scores.reduce((a, x) => a + x, 0) / v.scores.length) : 0;
      const band: Competency["band"] = !v.scores.length ? "not_started" : score >= STRONG_SCORE && v.scores.length >= STRONG_MIN_EXERCISES ? "strong" : score >= COMPETENT_SCORE && v.passed >= Math.min(COMPETENT_MIN_PASSED, v.total) ? "competent" : "developing";
      return { skill, score, done: v.scores.length, total: v.total, band };
    })
    .sort((a, b) => b.done - a.done || b.score - a.score);
}

export function levelProgress(best: Record<string, Best>, lab: Lab, level: Level) {
  const items = CATALOG.filter((c) => c.lab === lab && c.level === level);
  const passed = items.filter((c) => best[c.id]?.passed).length;
  return { passed, total: items.length, pct: items.length ? Math.round((passed / items.length) * 100) : 0 };
}

export function achievements(best: Record<string, Best>, extra: { freelanceReady?: boolean; contractsDone?: number; fiveStars?: number; weeklies?: number }): Achievement[] {
  const capOf = (lab: Lab) => CATALOG.find((c) => c.lab === lab && c.kind === "capstone");
  const caps: Achievement[] = (["excel", "canva", "marketing", "cross"] as Lab[]).map((lab) => {
    const c = capOf(lab);
    const b = c ? best[c.id] : undefined;
    return { id: `cap-${lab}`, title: { en: `${LAB_META[lab].label.en} capstone`, ur: `${LAB_META[lab].label.ur} capstone` }, body: c ? c.title : { en: "", ur: "" }, earned: !!b?.passed, at: b?.passed ? b.lastAt : undefined };
  });
  const allChallenges = (lab: Lab) => CATALOG.filter((c) => c.lab === lab && c.kind === "challenge");
  const challengeDone = (["excel", "canva", "marketing"] as Lab[]).filter((lab) => allChallenges(lab).length && allChallenges(lab).every((c) => best[c.id]?.passed));
  const capsEarned = caps.filter((c) => c.earned).length;
  return [
    ...caps,
    { id: "fl-ready", title: { en: "Freelance ready", ur: "Freelance ke liye tayyar" }, body: { en: "Readiness report says ready for a first real client", ur: "Readiness report ke mutabiq pehle asal client ke liye tayyar" }, earned: !!extra.freelanceReady },
    { id: "fl-five", title: { en: "Five-star freelancer", ur: "Five-star freelancer" }, body: { en: "A simulated client gave you 5 stars", ur: "Simulated client ne 5 stars diye" }, earned: (extra.fiveStars ?? 0) > 0 },
    { id: "challenger", title: { en: "Challenge finisher", ur: "Challenge mukammal" }, body: { en: "Passed every challenge in a lab", ur: "Kisi lab ke saare challenges paas" }, earned: challengeDone.length > 0 },
    { id: "weekly-3", title: { en: "Three weekly challenges", ur: "Teen hafta war challenges" }, body: { en: "Passed 3 weekly challenges", ur: "3 hafta war challenges paas" }, earned: (extra.weeklies ?? 0) >= 3 },
    { id: "advanced-capstone", title: { en: "Advanced capstone: all-rounder", ur: "Advanced capstone: har fun maula" }, body: { en: "Passed the Build a Business capstone and at least two course capstones", ur: "Business capstone aur kam az kam do course capstones paas" }, earned: caps.find((c) => c.id === "cap-cross")!.earned && capsEarned >= 3 },
  ];
}
