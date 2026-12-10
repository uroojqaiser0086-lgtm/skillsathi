import "server-only";
// Shared helpers for /api/design/*: which exercise and seed a request refers to.
import { getDesignExercise, pkDayIndex } from "@content/design-lab";
import { seedFor } from "@/lib/excel/exercise";
import type { DExercise } from "./exercise";

/** The exercise and seed for a request. Daily briefs are shared and only accepted for today (or yesterday, for late-night work). */
export function resolve(exerciseId: unknown, variant: unknown, userKey: string): { ex: DExercise; seed: number; variant: number } | null {
  if (typeof exerciseId !== "string") return null;
  const v = Number(variant);
  if (!Number.isInteger(v) || v < 0 || v > 10000) return null;
  const m = /^ds-daily-(\d{1,5})$/.exec(exerciseId);
  if (m) {
    const day = Number(m[1]);
    const today = pkDayIndex();
    if (day > today || day < today - 1) return null;
    const ex = getDesignExercise(exerciseId)!;
    return { ex, seed: day, variant: 0 };
  }
  const ex = getDesignExercise(exerciseId);
  return ex ? { ex, seed: seedFor(userKey, ex.id, v), variant: v } : null;
}
