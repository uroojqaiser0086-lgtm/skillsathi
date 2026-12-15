// Tests for the Excel QA fixes (15 Dec): course counts (2), practice results (4),
// language guard (5), name box target (7) and Enter-to-submit (8).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LEARN_BASE, courseOutline, learnFor } from "@content/learn";
import { countText } from "@/lib/plural";
import { sessionResult } from "@/lib/practiceResult";
import { cleanPair, hasUrduScript, languageInstruction, stripUrduScript } from "@/lib/langGuard";
import { makeSubmitGuard, submitsOnEnter } from "@/lib/answerKeys";
import { nameBoxTarget } from "@/lib/excel/nameBox";

const src = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");

describe("2 + 10: course counts come from one source", () => {
  it("courseOutline counts every Learn module and lesson of each course", () => {
    for (const c of LEARN_BASE) {
      const o = courseOutline(c.slug, LEARN_BASE);
      const real = learnFor(c.slug, LEARN_BASE)!;
      expect(o.moduleCount).toBe(real.modules.length);
      expect(o.lessonCount).toBe(real.modules.reduce((a, m) => a + m.lessons.length, 0));
      expect(o.modules.map((m) => m.id)).toEqual(real.modules.map((m) => m.id));
    }
  });
  it("Excel for Work has 7 modules and 16 lessons", () => {
    const o = courseOutline("excel-for-work", LEARN_BASE);
    expect([o.moduleCount, o.lessonCount]).toEqual([7, 16]);
  });
  it("the landing page and /learn both use courseOutline + countText, with no hardcoded numbers", () => {
    for (const f of ["src/components/Landing.tsx", "src/components/CourseList.tsx"]) {
      const s = src(f);
      expect(s).toMatch(/courseOutline|outlines/);
      expect(s).toMatch(/countText\(/);
      expect(s).not.toMatch(/\b\d+ (modules?|lessons?)\b/);
    }
  });
  it("plurals are right in both languages", () => {
    expect(countText(1, "module").en).toBe("1 module");
    expect(countText(7, "module").en).toBe("7 modules");
    expect(countText(1, "lesson").en).toBe("1 lesson");
    expect(countText(16, "lesson").en).toBe("16 lessons");
    expect(countText(16, "lesson").ur).toMatch(/^16 /);
  });
});

describe("4: practice results use the latest answer per question", () => {
  const ids = ["a", "b", "c"];
  it("all latest answers correct -> completed, 100", () => {
    expect(sessionResult(ids, { a: { ok: true, verdict: "correct" }, b: { ok: true, verdict: "correct" }, c: { ok: true, verdict: "correct" } })).toEqual({ completed: true, score: 100, allCorrect: true });
  });
  it("a partly answer lowers the score but still completes", () => {
    const r = sessionResult(ids, { a: { ok: true, verdict: "correct" }, b: { ok: true, verdict: "partly" }, c: { ok: true, verdict: "correct" } });
    expect(r.completed).toBe(true);
    expect(r.allCorrect).toBe(false);
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThan(100);
  });
  it("an unanswered or failed question -> not completed, no score", () => {
    expect(sessionResult(ids, { a: { ok: true, verdict: "correct" }, b: { ok: true, verdict: "correct" } })).toMatchObject({ completed: false, score: null });
    expect(sessionResult(ids, { a: { ok: true, verdict: "correct" }, b: { ok: false }, c: { ok: true, verdict: "correct" } })).toMatchObject({ completed: false, score: null });
  });
  it("Practice uses the session result in Admin Preview and says scores are not recorded", () => {
    const s = src("src/components/exercise/Practice.tsx");
    expect(s).toMatch(/if \(adminPreview\)[\s\S]{0,300}sessionResult\(/);
    expect(s).toContain("Scores, XP and progress are not recorded");
  });
});

describe("5: AI replies stay in the chosen language", () => {
  it("detects Urdu script", () => {
    expect(hasUrduScript("یہ فارمولا درست ہے")).toBe(true);
    expect(hasUrduScript("Yeh formula sahi hai")).toBe(false);
  });
  it("instructions name the language and forbid Urdu script", () => {
    expect(languageInstruction("en")).toMatch(/only in simple English/);
    expect(languageInstruction("ur")).toMatch(/Roman Urdu/);
    expect(languageInstruction("ur")).toMatch(/Never use Urdu or Arabic script/);
  });
  it("strips Urdu-script sentences and keeps the rest", () => {
    expect(stripUrduScript("Use =SUM(B2:B9). یہ آسان ہے۔\nThen press Enter.")).toBe("Use =SUM(B2:B9).\nThen press Enter.");
    expect(stripUrduScript("یہ آسان ہے")).toBe("");
  });
  it("marking feedback in Urdu script falls back to the English text", () => {
    expect(cleanPair("Correct total.", "درست")).toEqual({ en: "Correct total.", ur: "Correct total." });
    expect(cleanPair("Correct total.", "Total sahi hai.")).toEqual({ en: "Correct total.", ur: "Total sahi hai." });
  });
  it("the mentor call sends the rule and retries once when the reply uses Urdu script", async () => {
    process.env.N8N_EXCEL_MENTOR_URL = "https://n8n.test/excel";
    process.env.N8N_API_KEY = "test-key";
    const bodies: Record<string, unknown>[] = [];
    const replies = ["یہ فارمولا درست ہے۔", "Yeh formula sahi hai."];
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: { body: string }) => {
      bodies.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ reply: replies[bodies.length - 1] }), { status: 200 });
    }));
    const { callExcelMentor } = await import("@/lib/server/mentor");
    const r = await callExcelMentor({ question: "Is it right?", lang: "ur", mode: "chat", context: "ctx", history: "" });
    expect(bodies).toHaveLength(2);
    expect(String(bodies[0].context)).toContain("Roman Urdu");
    expect(bodies[0].lang).toBe("ur");
    expect(r.ok && r.reply).toBe("Yeh formula sahi hai.");
  });
  afterEach(() => vi.unstubAllGlobals());
  it("lesson quick checks use the translated label, not hardcoded Roman Urdu", () => {
    expect(src("src/components/learn/LearnLessonView.tsx")).not.toContain('"Jawab durust nahi!"');
  });
});

describe("7: name box", () => {
  it("resolves addresses and sheet-qualified ranges", () => {
    expect(nameBoxTarget("h577", ["Sheet1"])).toEqual({ sheet: null, range: { r1: 576, c1: 7, r2: 576, c2: 7 } });
    expect(nameBoxTarget("'Data'!A1:B2", ["Sheet1", "Data"])).toEqual({ sheet: 1, range: { r1: 0, c1: 0, r2: 1, c2: 1 } });
    expect(nameBoxTarget("not a cell", ["Sheet1"]).range).toBeNull();
  });
  it("Enter in the name box returns focus to the grid", () => {
    const s = src("src/components/excel/Spreadsheet.tsx");
    expect(s).toMatch(/const jump[\s\S]{0,600}gridRef\.current\?\.focus/);
  });
});

describe("8: Enter submits one-line answers", () => {
  const box = { multiline: false, value: "=SUM(A1:A3)", busy: false };
  it("Enter submits a filled one-line box", () => expect(submitsOnEnter({ key: "Enter" }, box)).toBe(true));
  it("empty answers are ignored", () => expect(submitsOnEnter({ key: "Enter" }, { ...box, value: "   " })).toBe(false));
  it("busy boxes do not submit twice", () => expect(submitsOnEnter({ key: "Enter" }, { ...box, busy: true })).toBe(false));
  it("multi-line boxes keep Enter as a new line", () => expect(submitsOnEnter({ key: "Enter" }, { ...box, multiline: true })).toBe(false));
  it("Shift+Enter and IME composition do not submit", () => {
    expect(submitsOnEnter({ key: "Enter", shiftKey: true }, box)).toBe(false);
    expect(submitsOnEnter({ key: "Enter", isComposing: true }, box)).toBe(false);
  });
  it("the submit guard blocks a second submit until the first ends", () => {
    const g = makeSubmitGuard();
    expect(g.start("q1")).toBe(true);
    expect(g.start("q1")).toBe(false);
    g.end("q1");
    expect(g.start("q1")).toBe(true);
  });
});
