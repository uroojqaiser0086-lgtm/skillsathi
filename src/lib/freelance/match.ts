// How well a job fits the learner's profile (rules only), for "Best matches" and the fit card.
import { JOBS, isScam, type FlJob } from "@content/freelance";
import type { FlProfile } from "./model";

const LEVEL = { entry: 0, intermediate: 1, expert: 2 } as const;

export type JobFit = { score: number; matched: string[]; missing: string[]; levelGap: number; sameNiche: boolean };

export function jobFit(job: FlJob, profile: FlProfile | null): JobFit {
  if (!profile) return { score: 0, matched: [], missing: job.skills, levelGap: 0, sameNiche: false };
  const mine = profile.skills.map((s) => s.toLowerCase());
  const matched = job.skills.filter((s) => mine.includes(s.toLowerCase()));
  const missing = job.skills.filter((s) => !mine.includes(s.toLowerCase()));
  const sameNiche = profile.category === job.category;
  const levelGap = LEVEL[profile.experience] - LEVEL[job.experience];
  const score = Math.round(
    100 * Math.min(1, 0.5 * (matched.length / Math.max(1, Math.min(4, job.skills.length))) + (sameNiche ? 0.3 : 0) + (profile.subcategory === job.subcategory ? 0.1 : 0) + (levelGap >= 0 ? 0.1 : levelGap === -1 ? 0.05 : 0)),
  );
  return { score, matched, missing, levelGap, sameNiche };
}

/** Jobs to suggest on the Lab home: best fit first, skipping jobs already applied to. The practice scam
 *  listings stay on the job board (spotting them is the lesson) but the app never recommends one. */
export function recommendedJobs(profile: FlProfile | null, applied: ReadonlySet<string>, limit = 3): { j: FlJob; fit: number }[] {
  return JOBS.filter((j) => !isScam(j) && !applied.has(j.slug))
    .map((j) => ({ j, fit: jobFit(j, profile).score }))
    .sort((a, b) => b.fit - a.fit || Number(b.j.learnerLevel === "beginner") - Number(a.j.learnerLevel === "beginner"))
    .slice(0, limit);
}

/** Ranking for "Best matches" on the job board: scam listings appear, but never above a genuine match. */
export function bestMatchRank(job: FlJob, fit: number): number {
  return isScam(job) ? fit - 100 : fit;
}
