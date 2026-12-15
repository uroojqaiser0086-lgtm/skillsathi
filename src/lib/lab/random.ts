// Deterministic "randomness": the same campaign always gives the same simulated results,
// on the learner's phone and on the server, while different campaigns vary a little.

/** FNV-1a 32-bit hash of a string. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 generator: returns numbers in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A multiplier in [1 - spread, 1 + spread]. */
export function jitter(next: () => number, spread: number): number {
  return 1 - spread + next() * 2 * spread;
}

/** Short fingerprint of a generated exercise, so the server can confirm it grades the version the page shows. */
export const fingerprint = (o: unknown): string => hash32(JSON.stringify(o)).toString(36);

/**
 * Deterministic shuffle (Fisher-Yates). Use this instead of `arr.sort(() => r() - 0.5)`:
 * a random comparator gives different orders in different JavaScript engines (Safari, Firefox,
 * Chrome, the server), so the page and the server could build different exercise versions.
 */
export function shuffle<T>(arr: readonly T[], r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
