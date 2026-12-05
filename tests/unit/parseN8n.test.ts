import { describe, expect, it } from "vitest";
import { parseGradingMeta, parseN8nResponse } from "@/lib/server/n8n";

const base = { verdict: "partly", conf: 0.8, shown: [["A", "B"]], fix: [["C", "D"]], follow: null };

describe("parseN8nResponse", () => {
  it("accepts the old grade-v3 shape without meta", () => {
    const r = parseN8nResponse(base);
    expect(r?.verdict).toBe("partly");
    expect(r?.meta).toBeNull();
  });

  it("accepts an array-wrapped response", () => {
    expect(parseN8nResponse([base])?.verdict).toBe("partly");
  });

  it("reads grade-v3.1 evidence", () => {
    const r = parseN8nResponse({
      ...base,
      meta: { prompt_version: "grade-v3.1", rules: ["eq", "brief"], gate: false, forced: false, capped: true, ai_verdict: "correct", execution_id: 991, input_chars: 2300, output_chars: 210 },
    });
    expect(r?.meta).toEqual({
      promptVersion: "grade-v3.1",
      rules: ["eq", "brief"],
      gate: false,
      forced: false,
      capped: true,
      aiVerdict: "correct",
      executionId: "991",
      inputChars: 2300,
      outputChars: 210,
      inputTokens: null,
      outputTokens: null,
    });
  });

  it("drops malformed evidence field by field but keeps the marking", () => {
    const r = parseN8nResponse({ ...base, meta: { prompt_version: 42, rules: ["ok_rule", "Bad Rule!", 5], input_chars: -1, execution_id: { x: 1 } } });
    expect(r?.verdict).toBe("partly");
    expect(r?.meta?.rules).toEqual(["ok_rule"]);
    expect(r?.meta?.inputChars).toBeNull();
    expect(r?.meta?.executionId).toBeNull();
    expect(r?.meta?.promptVersion).toBe("42");
  });

  it("ignores a meta that is not an object", () => {
    expect(parseN8nResponse({ ...base, meta: "x" })?.meta).toBeNull();
    expect(parseGradingMeta([1, 2])).toBeNull();
  });

  it.each([
    ["no verdict", { conf: 0.5, shown: [], fix: [] }],
    ["unknown verdict", { ...base, verdict: "great" }],
    ["bad confidence", { ...base, conf: "abc" }],
    ["confidence out of range", { ...base, conf: 500 }],
    ["shown not a list", { ...base, shown: "oops" }],
    ["bad pair", { ...base, fix: [[1, 2]] }],
    ["bad follow", { ...base, follow: 7 }],
    ["null", null],
    ["error object from workflow", { error: "The AI reply was not in the expected format", meta: {} }],
  ])("rejects %s", (_n, body) => {
    expect(parseN8nResponse(body)).toBeNull();
  });

  it("accepts a percentage confidence", () => {
    expect(parseN8nResponse({ ...base, conf: 80 })?.confidence).toBe(0.8);
  });
});
