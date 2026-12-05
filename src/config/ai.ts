// AI usage limits and cost settings shared by every AI feature (roadmap v2.1, Part E).
// Server values can be overridden with environment variables without a code change.

export type AiFeature = "marking" | "tutor" | "generation" | "validation" | "coach" | "report";

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : d;
};

/** Max AI requests one learner can start per minute, across all AI features (in-flight ones included). */
export const AI_BURST_PER_MINUTE = num(process.env.AI_BURST_PER_MINUTE, 6);

/** Max AI requests per Pakistan calendar day across the whole app. Set by the admin in the Vercel env. */
export const AI_GLOBAL_DAILY_CAP = num(process.env.AI_GLOBAL_DAILY_CAP, 2000);

/** A reservation that is never settled stops counting after this many seconds. Must exceed the n8n timeout. */
export const AI_RESERVATION_TTL_S = num(process.env.AI_RESERVATION_TTL_S, 120);

/** Model actually used for AI features (course-provided, called through n8n). */
export const AI_MODEL_NAME = process.env.AI_MODEL_NAME || "qwen36-35b-a3b";

/**
 * Prices in USD per 1M tokens.
 *
 * ACTUAL: what this project really pays. The course provides the model, so the default is 0.
 *
 * COMMERCIAL ESTIMATE: what the same tokens would cost on a paid public API, so the
 * project does not mistake a subsidised model for a free one (decision D9). Default is
 * Alibaba Cloud's first-party list price for Qwen3.6-35B-A3B (international):
 * USD 0.375 input / 2.25 output per 1M tokens (developersdigest.tech model page, citing
 * alibabacloud.com, checked 6 Dec 2026). Cheaper resellers exist (OpenRouter listed
 * USD 0.15 / 1.00 in Nov 2026), so this default is deliberately on the cautious side.
 * Phase 8 re-checks these prices for the cost analysis.
 */
export const AI_ACTUAL_PRICE = {
  inputPerM: num(process.env.AI_ACTUAL_PRICE_IN_PER_MTOK_USD, 0),
  outputPerM: num(process.env.AI_ACTUAL_PRICE_OUT_PER_MTOK_USD, 0),
};
export const AI_COMMERCIAL_PRICE = {
  inputPerM: num(process.env.AI_COMMERCIAL_PRICE_IN_PER_MTOK_USD, 0.375),
  outputPerM: num(process.env.AI_COMMERCIAL_PRICE_OUT_PER_MTOK_USD, 2.25),
};
