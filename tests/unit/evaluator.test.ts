// Regression tests for the code-marked questions (everything not sent to the AI).
import { describe, expect, it } from "vitest";
import { COURSES } from "@content/index";
import { isAiMarked } from "@/config/marking";
import { evaluateDemo, normaliseFormula } from "@/lib/server/demoEvaluator";
import type { FormulaCriteria } from "@content/types";

const all = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.exercises)));
const codeMarked = all.filter((e) => !isAiMarked(e.slug));
// Known content issues found by these tests, scheduled for the Phase 3 content batch.
// When one is fixed, remove it here and the test keeps it fixed.
const KNOWN_RUBRIC_ISSUES: Record<string, string> = {
  "smm-1-3-q3": "The lesson's own example persona (Bilal, Shahrah-e-Faisal) is marked partly: the location keyword list misses Karachi areas such as Shahrah-e-Faisal and Saddar.",
};

const asEval = (e: (typeof all)[number]) => ({ type: e.type, checkType: e.checkType, options: e.options ?? null, correctAnswer: e.correctAnswer, criteria: e.criteria });

describe("code-marked questions", () => {
  it("cover every non-AI question", () => {
    expect(codeMarked.length).toBe(all.length - 12);
  });

  it("the answer key is marked correct", () => {
    for (const e of codeMarked.filter((x) => x.checkType !== "rubric")) {
      const answer = e.checkType === "formula" ? (e.criteria as FormulaCriteria).accepted[0] : String(e.correctAnswer);
      expect(evaluateDemo(asEval(e), answer).verdict, e.slug).toBe("correct");
    }
  });

  it("keyword-rubric questions mark their own model answer (from the explanation) as correct", () => {
    const rubric = codeMarked.filter((x) => x.checkType === "rubric");
    const failing = rubric
      .map((e) => ({ slug: e.slug, v: evaluateDemo(asEval(e), e.explanation.en.replace(/^Example:\s*/i, "")).verdict }))
      .filter((r) => r.v !== "correct");
    console.log(`rubric model answers: ${rubric.length - failing.length}/${rubric.length} marked correct`, failing);
    expect(failing.map((f) => f.slug).sort()).toEqual(Object.keys(KNOWN_RUBRIC_ISSUES).sort());
  });

  it("a wrong option is marked incorrect with feedback", () => {
    for (const e of codeMarked.filter((x) => x.checkType === "choice")) {
      const wrong = e.options!.find((o) => o.id !== String(e.correctAnswer))!;
      const r = evaluateDemo(asEval(e), wrong.id);
      expect(r.verdict, e.slug).toBe("incorrect");
      expect(r.shown.length + r.fix.length, e.slug).toBeGreaterThan(0);
    }
  });

  it("a formula without the leading = is partly right", () => {
    for (const e of codeMarked.filter((x) => x.checkType === "formula")) {
      const f = (e.criteria as FormulaCriteria).accepted[0].replace(/^=/, "");
      expect(evaluateDemo(asEval(e), f).verdict, e.slug).toBe("partly");
    }
  });

  it("a plain number is not accepted as a formula", () => {
    for (const e of codeMarked.filter((x) => x.checkType === "formula")) expect(evaluateDemo(asEval(e), "52000").verdict, e.slug).toBe("incorrect");
  });

  it("number questions accept the number and reject a different one", () => {
    for (const e of codeMarked.filter((x) => x.checkType === "number")) {
      expect(evaluateDemo(asEval(e), String(e.correctAnswer)).verdict, e.slug).toBe("correct");
      expect(evaluateDemo(asEval(e), String(Number(e.correctAnswer) * 3 + 7)).verdict, e.slug).not.toBe("correct");
    }
  });

  it("empty answers are never correct", () => {
    for (const e of codeMarked) expect(evaluateDemo(asEval(e), "   ").verdict, e.slug).not.toBe("correct");
  });

  it("normaliseFormula ignores spaces and case", () => {
    expect(normaliseFormula(" =sum( c2 : c9 ) ")).toBe("=SUM(C2:C9)");
  });
});
