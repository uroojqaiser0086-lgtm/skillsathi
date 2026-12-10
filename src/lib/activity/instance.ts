// Builds an activity instance from the learner and variant, the same way in the browser and on
// the server. Cross-course steps share one business per learner: the seed is adjusted so that
// seed % 5 (the business) comes from the learner alone while the numbers still vary per step.
import type { ActInstance, Activity } from "./types";
import { seedFor } from "@/lib/excel/exercise";

export const CROSS_BUSINESSES = 5;

export function activitySeed(act: Activity, userKey: string, variant: number): number {
  const s = seedFor(userKey, act.id, variant);
  if (act.lab !== "cross") return s;
  const biz = seedFor(userKey, "cx-project", 0) % CROSS_BUSINESSES;
  return s - (s % CROSS_BUSINESSES) + biz;
}

export const instanceFor = (act: Activity, userKey: string, variant: number): ActInstance => act.make(activitySeed(act, userKey, variant));
