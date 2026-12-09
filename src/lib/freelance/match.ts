// How well a job fits the learner's profile (rules only), for "Best matches" and the fit card.
import type { FlJob } from "@content/freelance";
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
