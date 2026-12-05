// The n8n grading Code nodes, run here with a small stand-in for n8n's $input / $ / $execution.
// Proves grade-v3.1 gives exactly the same verdicts and feedback as the live grade-v3 and only
// adds the `meta` evidence object (decision D8: keep the hybrid grading unchanged).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cases from "../fixtures/grading-regression-48.json";

const src = (f: string) => readFileSync(join(__dirname, "../../n8n/src", f), "utf8");
type Item = { json: Record<string, any> };

function runPrepare(code: string, lessonId: string, answer: string): Item[] {
  const fn = new Function("$input", code);
  return fn({ all: () => [{ json: { body: { lesson_id: lessonId, answer } } }] });
}
function runFinalize(code: string, prep: Item[], aiOutput: unknown, executionId = "777"): Item[] {
  const fn = new Function("$input", "$", "$execution", code);
  return fn({ all: () => [{ json: { output: aiOutput } }] }, () => ({ all: () => prep }), { id: executionId });
}

const v3 = { prepare: src("grade_prepare.v3.js"), finalize: src("grade_finalize.v3.js") };
const v31 = { prepare: src("grade_prepare.js"), finalize: src("grade_finalize.js") };

const AI_OUTPUTS: unknown[] = [
  { verdict: "correct", conf: 0.9, shown: [], fix: [], follow: null },
  { verdict: "partly", conf: 0.7, shown: [["Slip", "Ghalti"]], fix: [["Fix it", "Theek karein"]], follow: null },
  { verdict: "incorrect", conf: 0.8, shown: [["Wrong", "Ghalat"]], fix: [["Redo", "Dobara"]], follow: null },
  { verdict: "unsure", conf: 0.3, shown: [], fix: [], follow: ["What do you mean?", "Aap ka kya matlab hai?"] },
  { verdict: "unsure", conf: 0.3, shown: [], fix: [], follow: null },
  { verdict: "nonsense" },
  null,
];

describe("n8n grading code: grade-v3.1 matches grade-v3", () => {
  const all = cases as { s: string; e: string; a: string }[];

  it("uses the 48-answer regression set", () => {
    expect(all.length).toBe(48);
  });

  it("Prepare produces the same rules, plus evidence keys", () => {
    for (const c of all) {
      const [a] = runPrepare(v3.prepare, c.s, c.a);
      const [b] = runPrepare(v31.prepare, c.s, c.a);
      const { keys, ...rest } = b.json.rules;
      expect(rest).toEqual(a.json.rules);
      expect(Array.isArray(keys)).toBe(true);
      expect(b.json.rubric).toBe(a.json.rubric);
      expect(b.json.notes).toBe(a.json.notes);
    }
  });

  it("Finalize returns the same verdict and feedback for every case and AI reply", () => {
    let compared = 0;
    for (const c of all) {
      const p3 = runPrepare(v3.prepare, c.s, c.a);
      const p31 = runPrepare(v31.prepare, c.s, c.a);
      for (const out of AI_OUTPUTS) {
        const [a] = runFinalize(v3.finalize, p3, out);
        const [b] = runFinalize(v31.finalize, p31, out);
        const { meta, ...rest } = b.json;
        expect(rest).toEqual(a.json);
        expect(meta).toBeTruthy();
        compared++;
      }
    }
    expect(compared).toBe(48 * AI_OUTPUTS.length);
  });

  it("meta records prompt version, execution id, sizes and which rules fired", () => {
    const prep = runPrepare(v31.prepare, "x2", "=SUM(C2:C9)"); // no Lahore condition: rule forces incorrect
    const [r] = runFinalize(v31.finalize, prep, { verdict: "correct", conf: 0.9, shown: [], fix: [], follow: null }, "4242");
    expect(r.json.verdict).toBe("incorrect");
    expect(r.json.meta).toMatchObject({ prompt_version: "grade-v3.1", execution_id: "4242", forced: true, capped: false, ai_verdict: "correct", gate: false });
    expect(r.json.meta.rules).toContain("lahore");
    expect(r.json.meta.input_chars).toBeGreaterThan(1740);
    expect(r.json.meta.output_chars).toBeGreaterThan(0);
  });

  it("meta marks capped verdicts", () => {
    const prep = runPrepare(v31.prepare, "x1", "SUM(C2:C9)"); // missing "=": capped at partly
    const [r] = runFinalize(v31.finalize, prep, { verdict: "correct", conf: 0.9, shown: [], fix: [], follow: null });
    expect(r.json.verdict).toBe("partly");
    expect(r.json.meta).toMatchObject({ capped: true, forced: false });
    expect(r.json.meta.rules).toContain("eq");
  });

  it("meta marks gated answers with the reason", () => {
    const [short] = runFinalize(v31.finalize, runPrepare(v31.prepare, "s1", "more sales"), null);
    expect(short.json).toMatchObject({ verdict: "unsure", meta: { gate: true, rules: ["gate_too_short"] } });
    const [range] = runFinalize(v31.finalize, runPrepare(v31.prepare, "x1", "=SUM(Sales)"), null);
    expect(range.json.meta.rules).toEqual(["gate_unknown_range"]);
    const [empty] = runFinalize(v31.finalize, runPrepare(v31.prepare, "x1", ""), null);
    expect(empty.json.meta.rules).toEqual(["gate_empty"]);
    const [unknown] = runFinalize(v31.finalize, runPrepare(v31.prepare, "zz9", "hello there"), null);
    expect(unknown.json.meta.rules).toEqual(["gate_unknown_exercise"]);
  });
});
