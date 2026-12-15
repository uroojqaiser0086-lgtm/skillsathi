// Timed briefs (Speed Brief): the start time is kept per attempt, so a refresh doesn't restart the clock.
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const timerKey = (userKey: string, exerciseId: string, variant: number) => `ds-timer:${userKey}:${exerciseId}:${variant}`;

/** The saved start time for this attempt, or now (saved) for a new one. */
export function readStart(key: string, store: Store | undefined = typeof localStorage === "undefined" ? undefined : localStorage, now = Date.now()): number {
  try {
    if (!store) return now;
    const v = Number(store.getItem(key));
    if (Number.isFinite(v) && v > 0 && v <= now) return v;
    store.setItem(key, String(now));
    return now;
  } catch {
    return now;
  }
}

/** Seconds left on a timer of `minutes` that started at `started`. */
export const secondsLeft = (minutes: number, started: number, now = Date.now()) => Math.max(0, minutes * 60 - Math.floor((now - started) / 1000));
