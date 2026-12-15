// "1 module", "7 modules", "1 lesson", "16 lessons" in English and Roman Urdu.
import type { Bi } from "./types";

const WORDS = {
  module: { en: ["module", "modules"], ur: ["module", "modules"] },
  lesson: { en: ["lesson", "lessons"], ur: ["lesson", "lessons"] },
  exercise: { en: ["exercise", "exercises"], ur: ["exercise", "exercises"] },
} as const;

export function countText(n: number, kind: keyof typeof WORDS): Bi {
  const w = WORDS[kind];
  const i = n === 1 ? 0 : 1;
  return { en: `${n} ${w.en[i]}`, ur: `${n} ${w.ur[i]}` };
}
