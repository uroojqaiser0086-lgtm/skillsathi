// Which exercises are marked by the n8n workflow. All others use the demo evaluator.
export const N8N_EXERCISE_SLUGS = ["x1", "x2", "x3", "s1", "s2", "s3", "f1", "f2", "f3", "c1", "c2", "c3"] as const;

export function isAiMarked(slug: string): boolean {
  return (N8N_EXERCISE_SLUGS as readonly string[]).includes(slug);
}

/** n8n call timeout. */
export const N8N_TIMEOUT_MS = 45_000;
