import "server-only";
import type { Bi } from "@/lib/types";
import { AI_ACTUAL_PRICE, AI_COMMERCIAL_PRICE, AI_MODEL_NAME } from "@/config/ai";

// Token counts and costs for one AI call.
// Order of preference for token counts:
//   1. token counts reported by n8n (exact, tokensEstimated = false)
//   2. prompt/reply character counts reported by n8n, at ~4 characters per token
//   3. a local estimate from the answer and reply size plus the usual prompt size
// Costs are worked out twice: what the project actually pays (course model) and
// what the same tokens would cost commercially (decision D9).

const PROMPT_OVERHEAD_CHARS = Number(process.env.AI_PROMPT_OVERHEAD_CHARS ?? "2400");
const CHARS_PER_TOKEN = 4;

export type UsageHint = {
  model?: string | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  inputChars?: number | null;
  outputChars?: number | null;
  /** Legacy single total from older n8n responses. */
  tokens?: number | null;
};

export type AiUsage = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  tokensEstimated: boolean;
  actualCost: number;
  commercialCost: number;
};

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const len = (items: (Bi | null)[]) => items.reduce((n, b) => n + (b ? b.en.length + b.ur.length : 0), 0);
const ok = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export function costOf(inputTokens: number, outputTokens: number) {
  return {
    actualCost: round6((inputTokens * AI_ACTUAL_PRICE.inputPerM + outputTokens * AI_ACTUAL_PRICE.outputPerM) / 1_000_000),
    commercialCost: round6((inputTokens * AI_COMMERCIAL_PRICE.inputPerM + outputTokens * AI_COMMERCIAL_PRICE.outputPerM) / 1_000_000),
  };
}

export function estimateUsage(answer: string, reply: { shown: Bi[]; fix: Bi[]; follow: Bi | null }, hint: UsageHint = {}): AiUsage {
  let inputTokens: number;
  let outputTokens: number;
  let tokensEstimated = true;
  if (ok(hint.inputTokens) && ok(hint.outputTokens)) {
    inputTokens = Math.round(hint.inputTokens);
    outputTokens = Math.round(hint.outputTokens);
    tokensEstimated = false;
  } else if (ok(hint.inputChars) && ok(hint.outputChars)) {
    inputTokens = Math.ceil(hint.inputChars / CHARS_PER_TOKEN);
    outputTokens = Math.ceil(hint.outputChars / CHARS_PER_TOKEN);
  } else {
    inputTokens = Math.ceil((PROMPT_OVERHEAD_CHARS + answer.length) / CHARS_PER_TOKEN);
    outputTokens = Math.ceil((len([...reply.shown, ...reply.fix, reply.follow]) + 120) / CHARS_PER_TOKEN);
  }
  return {
    model: hint.model || AI_MODEL_NAME,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    tokensEstimated,
    ...costOf(inputTokens, outputTokens),
  };
}
