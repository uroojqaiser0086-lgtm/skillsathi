import "server-only";
import type { Bi } from "@/lib/types";

// Fallback usage numbers for one AI marking call, used when the n8n workflow
// does not return model / tokens / cost itself. Tokens are estimated at ~4
// characters each; the price is set per million tokens in USD.
const MODEL = process.env.AI_MODEL_NAME || "gpt-4o-mini";
const PRICE_PER_MTOK_USD = Number(process.env.AI_PRICE_PER_MTOK_USD ?? "0.6");
// Rough size of the system prompt + rubric n8n sends with every answer.
const PROMPT_OVERHEAD_CHARS = Number(process.env.AI_PROMPT_OVERHEAD_CHARS ?? "2400");

const len = (items: (Bi | null)[]) => items.reduce((n, b) => n + (b ? b.en.length + b.ur.length : 0), 0);

export function estimateUsage(
  answer: string,
  reply: { shown: Bi[]; fix: Bi[]; follow: Bi | null },
  fromN8n: { model: string | null; tokens: number | null; cost: number | null },
) {
  const tokens = fromN8n.tokens ?? Math.ceil((PROMPT_OVERHEAD_CHARS + answer.length + len([...reply.shown, ...reply.fix, reply.follow]) + 120) / 4);
  const cost = fromN8n.cost ?? Math.round(((tokens * PRICE_PER_MTOK_USD) / 1_000_000) * 1e6) / 1e6;
  return { model: fromN8n.model ?? MODEL, tokens, cost };
}
