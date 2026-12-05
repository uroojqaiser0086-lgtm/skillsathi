import { describe, expect, it } from "vitest";
import { costOf, estimateUsage } from "@/lib/server/aiCost";
import { AI_COMMERCIAL_PRICE } from "@/config/ai";

const reply = { shown: [{ en: "abc", ur: "def" }], fix: [], follow: null };

describe("AI cost (decision D9: actual vs commercial)", () => {
  it("actual cost of the course-provided model is 0 by default, commercial is not", () => {
    const c = costOf(1_000_000, 1_000_000);
    expect(c.actualCost).toBe(0);
    expect(c.commercialCost).toBeCloseTo(AI_COMMERCIAL_PRICE.inputPerM + AI_COMMERCIAL_PRICE.outputPerM, 6);
    expect(c.commercialCost).toBeGreaterThan(0);
  });

  it("uses exact token counts when n8n reports them", () => {
    const u = estimateUsage("hi", reply, { inputTokens: 500, outputTokens: 80 });
    expect(u).toMatchObject({ inputTokens: 500, outputTokens: 80, totalTokens: 580, tokensEstimated: false });
  });

  it("estimates from n8n character counts at 4 characters per token", () => {
    const u = estimateUsage("hi", reply, { inputChars: 2001, outputChars: 400 });
    expect(u).toMatchObject({ inputTokens: 501, outputTokens: 100, tokensEstimated: true });
  });

  it("falls back to a local estimate and names the course model", () => {
    const u = estimateUsage("x".repeat(400), reply, {});
    expect(u.tokensEstimated).toBe(true);
    expect(u.model).toBe("qwen36-35b-a3b");
    expect(u.inputTokens).toBe(Math.ceil((2400 + 400) / 4));
  });

  it("ignores negative or non-numeric hints", () => {
    const u = estimateUsage("hi", reply, { inputTokens: -1, outputTokens: 5 });
    expect(u.tokensEstimated).toBe(true);
  });
});
