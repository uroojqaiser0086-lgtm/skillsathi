// XP and score rules. Used by the server route and the demo store.

export type Verdict = "correct" | "partly" | "incorrect" | "unsure";

export const XP_BY_VERDICT: Record<Verdict, number> = {
  correct: 20,
  partly: 10,
  incorrect: 5,
  unsure: 0,
};

/** Score out of 100 saved with each submission. Unsure has no score. */
export const SCORE_BY_VERDICT: Record<Verdict, number | null> = {
  correct: 100,
  partly: 50,
  incorrect: 0,
  unsure: null,
};

/**
 * XP for one exercise is capped at the best verdict ever earned on it, so
 * answering the same question again cannot farm XP. A retry only earns the
 * difference when it improves.
 */
export function xpAward(verdict: Verdict, bestPreviousXp: number): number {
  return Math.max(0, XP_BY_VERDICT[verdict] - bestPreviousXp);
}

/** Default daily XP goal for new learners. */
export const DEFAULT_DAILY_GOAL = 30;
export const DAILY_GOAL_OPTIONS = [20, 30, 50, 80];

/** Time zone used for streaks and "today". */
export const APP_TIME_ZONE = "Asia/Karachi";
