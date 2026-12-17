// Tests for the 33-item fix list (16 Dec): items 1, 2, 3, 12, 15, 28, 29, 30 and 33.
// Where marking is involved, each has an answer that should pass and one that should fail.
import { afterEach, describe, expect, it, vi } from "vitest";
import { certKind, certShareText, certWording, earnedSkills } from "@/lib/certRule";
import { compareResult, markWritten, obviouslyInvalid } from "@/lib/server/writtenMarker";
import { activeDays, xpByDay, xpOnDay, xpTotal, type XpEvent } from "@/lib/xp/ledger";
import { competencies, type Best } from "@/lib/portfolio/report";
import { CATALOG } from "@/lib/portfolio/catalog";
import { getExercise } from "@content/excel-lab";
import { grade } from "@/lib/excel/exercise";
import type { Workbook } from "@/lib/excel/engine";
import { BRANDS } from "@content/design-lab/kit";
import { goodPost } from "@content/design-lab/layouts";
import { getDesignExercise } from "@content/design-lab";
import { gradeDesign, rationaleScore } from "@/lib/design/exercise";
import { checkContent } from "@/lib/design/checks";
import type { Page, Project } from "@/lib/design/model";
import { getActivity } from "@content/activities";
import { instanceFor } from "@/lib/activity/instance";
import { gradeActivity, gradeItem } from "@/lib/activity/grade";
import type { PublicCourse } from "@/lib/types";

// ---------------------------------------------------------------- 1. certificates
describe("1: certificates only claim what was earned", () => {
  it("certificates issued before the full rule is live say 'passed the graded practice', never 'completed every lesson'", () => {
    const kind = certKind("2026-12-01T10:00:00Z");
    expect(kind).toBe("practice");
    const w = certWording(kind, 9, 16);
    expect(w.line).toBe("has passed the graded practice for");
    expect(w.line).not.toMatch(/every lesson|all lessons/);
    const share = certShareText(kind, "Ali", "Excel for Work", 9, 88);
    expect(share.linkedin).not.toMatch(/completed/i);
    expect(share.whatsapp).not.toMatch(/mukammal/i);
  });
  it("a full certificate names both lessons and graded practice", () => {
    const w = certWording("full", 9, 16);
    expect(w.line).toMatch(/all lessons/);
    expect(w.facts).toEqual(["16 lessons", "9 of 9 graded practice passed"]);
  });
  it("skills come from what the learner did, not the course's whole list", () => {
    const course = { modules: [{ lessons: [{ id: "a", title: { en: "SUM", ur: "SUM" } }, { id: "b", title: { en: "SUMIF", ur: "SUMIF" } }] }] } as unknown as PublicCourse;
    const progress = { a: { status: "completed" } } as never;
    const learn = [{ title: { en: "Cells and ranges", ur: "" }, lessonIds: ["l1", "l2"] }, { title: { en: "Charts", ur: "" }, lessonIds: ["l3"] }];
    const got = earnedSkills(course, progress, learn, new Set(["l1", "l2"])).map((b) => b.en);
    expect(got).toEqual(["SUM", "Cells and ranges"]); // passed: SUM; finished module: Cells and ranges
    expect(got).not.toContain("SUMIF");
    expect(got).not.toContain("Charts");
  });
});

// ---------------------------------------------------------------- 2. written answers
describe("2: written answers are marked by meaning, never by keywords", () => {
  const rubric = {
    points: ["planning", "creating", "publishing", "engaging", "measuring"].map((p) => ({ any: [p], label: { en: p, ur: p }, fix: { en: `Add ${p}.`, ur: `${p} likhein.` } })),
  };
  const model = { en: "The five parts are planning, creating, publishing, engaging and measuring.", ur: "Paanch hissay planning, creating, publishing, engaging aur measuring hain." };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const marker = (reply: unknown) => {
    vi.stubEnv("N8N_WRITTEN_URL", "https://n8n.test/webhook/written");
    vi.stubEnv("N8N_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(reply), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("PASS: a correct answer in other words is marked correct (the marker's verdict is used)", async () => {
    const f = marker({ verdict: "correct", met: ["p1", "p2", "p3", "p4", "p5"], note: { en: "All five parts, in your own words.", ur: "" }, meta: { execution_id: "1" } });
    const answer = "First you plan what to post, then you make the photos and captions, put them online, chat with followers and check how it went.";
    const r = await markWritten({ en: "Name the five parts", ur: "" }, model, rubric, answer);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.result.verdict).toBe("correct");
    // the answer and the rubric go to the marker; the keyword lists do not
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.answer).toBe(answer);
    expect(body.points.map((p: { id: string }) => p.id)).toEqual(["p1", "p2", "p3", "p4", "p5"]);
    expect(JSON.stringify(body)).not.toContain('"any"');
  });
  it("FAIL: a negated answer that lists the right words is marked incorrect, with feedback from the rubric", async () => {
    marker({ verdict: "incorrect", met: [], note: { en: "You said you don't do these.", ur: "" } });
    const r = await markWritten(null, model, rubric, "I never do planning, creating, publishing, engaging or measuring.");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.result.verdict).toBe("incorrect");
      expect(r.result.fix.map((x) => x.en)).toContain("Add planning.");
    }
  });
  it("FAIL: keyword stuffing is rejected before any AI call", () => {
    expect(obviouslyInvalid("planning creating publishing engaging measuring planning creating publishing engaging measuring")?.verdict).toBe("incorrect");
    expect(obviouslyInvalid("")?.verdict).toBe("incorrect");
    expect(obviouslyInvalid("I plan posts for the week, design them in Canva, post them, reply to comments and check the reach.")).toBeNull();
  });
  it("AI unavailable or limit reached: the model answer is shown and there is no score", async () => {
    vi.stubEnv("N8N_WRITTEN_URL", "https://n8n.test/webhook/written");
    vi.stubEnv("N8N_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad gateway", { status: 502 })));
    const r = await markWritten(null, model, rubric, "Plan, create, post, engage and measure.");
    expect(r.ok).toBe(false);
    for (const why of ["unavailable", "limit"] as const) {
      const c = compareResult(model, why);
      expect(c.verdict).toBe("unsure");
      expect(c.confidence).toBe(0);
      expect(c.shown.map((s) => s.en).join(" ")).toContain("Model answer: The five parts are planning");
    }
  });
  it("demo mode (no AI): a correct written answer is never marked wrong", async () => {
    const { POST } = await import("@/app/api/grade/route");
    const res = await POST(new Request("http://x/api/grade", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ exerciseSlug: "smm-1-1-q3", answer: "First you plan what to post, then you make the photos and captions, put them online, chat with followers and check how it went." }) }));
    const j = await res.json();
    expect(j.ok).toBe(true);
    expect(j.verdict).toBe("unsure");
    expect(j.shown.map((s: { en: string }) => s.en).join(" ")).toMatch(/Model answer/);
  });
});

// ---------------------------------------------------------------- 3. one XP ledger
describe("3: one XP source, Pakistan time", () => {
  // 350 XP in all, earned over the last two days: graded 215, Marketing Lab 130, a Learn lesson 5
  const now = new Date("2026-12-16T12:00:00+05:00");
  const ev = (xp: number, at: string, source: XpEvent["source"]): XpEvent => ({ xp, at, source });
  const events = [
    ev(115, "2026-12-15T10:00:00+05:00", "graded"),
    ev(100, "2026-12-16T09:00:00+05:00", "graded"),
    ev(130, "2026-12-16T10:00:00+05:00", "marketing_lab"),
    ev(5, "2026-12-16T11:00:00+05:00", "practice"),
  ];
  it("total, daily goal and chart agree", () => {
    expect(xpTotal(events)).toBe(350);
    const days = xpByDay(events, 14, "2026-12-16");
    expect(days.reduce((a, d) => a + d.xp, 0)).toBe(350); // was 215: labs and lessons were left out
    expect(xpOnDay(events, "2026-12-16")).toBe(235); // today includes the lab run and the lesson
    expect(days.at(-1)).toEqual({ day: "2026-12-16", xp: 235 });
    expect(now.getTime()).toBeGreaterThan(0);
  });
  it("'today' is Pakistan time: 00:30 PKT counts for the new day even though it is the previous day in UTC", () => {
    const late = [ev(20, "2026-12-15T19:30:00Z", "practice")]; // 00:30 on 16 Dec in Pakistan
    expect(xpOnDay(late, "2026-12-16")).toBe(20);
    expect(xpOnDay(late, "2026-12-15")).toBe(0);
    expect(activeDays(late).has("2026-12-16")).toBe(true);
  });
});

// ---------------------------------------------------------------- 12. portfolio Strong rule
describe("12: 'Strong' needs 80%+ over at least two exercises", () => {
  const skill = (() => {
    const counts = new Map<string, string[]>();
    for (const c of CATALOG) for (const s of c.skills) counts.set(s, [...(counts.get(s) ?? []), c.id]);
    const one = [...counts.entries()].find(([, ids]) => ids.length === 1)!;
    const two = [...counts.entries()].find(([, ids]) => ids.length >= 2)!;
    return { one, two };
  })();
  const best = (ids: string[], score: number): Record<string, Best> => Object.fromEntries(ids.map((id) => [id, { id, lab: "excel", best: score, passed: true, attempts: 1, lastAt: "2026-12-16" }]));
  it("FAIL: 1 of 1 exercises at 100% is not Strong", () => {
    const c = competencies(best([skill.one[1][0]], 100)).find((x) => x.skill === skill.one[0])!;
    expect(c.done).toBe(1);
    expect(c.band).not.toBe("strong");
  });
  it("PASS: two exercises at 80%+ is Strong", () => {
    const c = competencies(best(skill.two[1].slice(0, 2), 90)).find((x) => x.skill === skill.two[0])!;
    expect(c.band).toBe("strong");
  });
});

// ---------------------------------------------------------------- 15. Excel B1
describe("15: Excel B1, a typed F3 doesn't fail a correct F4", () => {
  const ex = getExercise("xl-b1-sum")!;
  const inst = ex.make(7);
  const set = (wb: Workbook, cells: Record<string, string>): Workbook => ({ ...wb, sheets: wb.sheets.map((s) => (s.name === "Sales" ? { ...s, cells: { ...s.cells, ...Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { ...(s.cells[k] ?? {}), input: v }])) } } : s)) });
  const raw = (col: string) => inst.wb.sheets[0].cells;
  const total = (col: string) => {
    const cells = raw(col);
    let t = 0;
    for (let r = 2; r <= 15; r++) t += Number(cells[`${col}${r}`]?.input || 0);
    return t;
  };
  const task = (g: ReturnType<typeof grade>, id: string) => g.tasks.find((t) => t.id === id)!;
  it("PASS: F4 =F2/F3 is right even when F3 is a typed number (F3 itself still fails)", () => {
    const g = grade(ex, inst, set(inst.wb, { F2: "=SUM(C2:C15)", F3: String(total("B")), F4: "=F2/F3" }));
    expect(task(g, "avg").ok).toBe(true);
    expect(task(g, "cust").ok).toBe(false);
    expect(task(g, "cust").code).toBe("not_formula");
  });
  it("PASS: all formulas", () => {
    const g = grade(ex, inst, set(inst.wb, { F2: "=SUM(C2:C15)", F3: "=SUM(B2:B15)", F4: "=F2/F3" }));
    expect(["total", "cust", "avg"].every((id) => task(g, id).ok)).toBe(true);
  });
  it("FAIL: a typed number in F4 is still rejected", () => {
    const g = grade(ex, inst, set(inst.wb, { F2: "=SUM(C2:C15)", F3: "=SUM(B2:B15)", F4: `=${total("C")}/${total("B")}` }));
    expect(task(g, "avg").ok).toBe(false);
    expect(task(g, "avg").code).toBe("hardcoded");
  });
});

// ---------------------------------------------------------------- 28-30. Design Studio
const withText = (p: Page, id: string, text: string): Page => ({ ...p, els: p.els.map((e) => (e.id === id ? { ...e, text } : e)) });
const proj = (p: Page): Project => ({ pages: [p] });
const bytehub = BRANDS.find((b) => b.id === "bytehub")!;

describe("28: D1, the whole price is required", () => {
  const ex = getDesignExercise("ds-d1-hierarchy")!;
  const seed = [...Array(200).keys()].find((s) => ex.make(s).business === bytehub.name)!;
  const inst = ex.make(seed);
  it("FAIL: 'Laptops from Rs 1'", () => {
    const g = gradeDesign(ex, inst, proj(withText(goodPost(bytehub, bytehub.offers[0]), "headline", "Laptops from Rs 1")));
    expect(g.passed).toBe(false);
    expect(checkContent(withText(goodPost(bytehub, "x"), "headline", "Laptops from Rs 1"), [{ label: "offer", any: ["Laptops from Rs 1,45,000"] }]).ok).toBe(false);
  });
  it("PASS: 'Laptops from Rs 1,45,000'", () => {
    const g = gradeDesign(ex, inst, proj(goodPost(bytehub, bytehub.offers[0])));
    expect(g.tasks.filter((t) => !t.ok).map((t) => t.id)).toEqual([]);
    expect(g.passed).toBe(true);
  });
});

describe("29: D1, overlapping text can't pass", () => {
  const ex = getDesignExercise("ds-d1-hierarchy")!;
  const inst = ex.make(11);
  const b = BRANDS.find((x) => x.name === inst.business)!;
  it("FAIL: name on top of the headline", () => {
    const good = goodPost(b, b.offers[0]);
    const head = good.els.find((e) => e.id === "headline")!;
    const g = gradeDesign(ex, inst, proj({ ...good, els: good.els.map((e) => (e.id === "name" ? { ...e, x: head.x, y: head.y } : e)) }));
    expect(g.passed).toBe(false);
    expect(g.percent).toBeLessThan(100);
  });
  it("PASS: the same design with the texts apart", () => {
    expect(gradeDesign(ex, inst, proj(goodPost(b, b.offers[0]))).passed).toBe(true);
  });
});

describe("30: D8, D9 and the capstone, random words get no reasoning marks", () => {
  const random = "Banana window colours spoon lamp fonts elephant carrot hierarchy pencil cloud bucket contrast table chair headline audience brand because so that focus balance simple river mango kettle";
  for (const id of ["ds-d8-thumbnail", "ds-d9-carousel", "ds-capstone"]) {
    const ex = getDesignExercise(id);
    it(`${id}: FAIL random words, PASS a real explanation`, () => {
      expect(ex, id).toBeTruthy();
      const inst = ex!.make(4);
      expect(inst.rationale, id).toBeTruthy();
      expect(rationaleScore(random, inst.rationale!, ["chai", "junction", "order"]).score).toBe(0);
      const good = "I made the Chai Junction offer the biggest, boldest text because it is the reason people stop scrolling, so the audience sees the deal first. The brand's dark green and gold keep it on brand, and the cream background gives strong contrast so it stays readable on a small phone screen. I kept two fonts and plenty of space so the Order on WhatsApp call to action stands out clearly.";
      expect(rationaleScore(good, inst.rationale!, ["chai", "junction", "order"]).score).toBeGreaterThanOrEqual(0.5);
    });
  }
});

// ---------------------------------------------------------------- 33. safety drill
describe("33: Freelancing safety drill, the right listings are 'correct' on Check and Submit", () => {
  const act = getActivity("fl-f2-safety")!;
  it("PASS: exactly the unsafe listings (e.g. B, C and D) in every version", () => {
    for (let v = 0; v < 60; v++) {
      const inst = instanceFor(act, "student", v);
      const q = inst.items.find((i) => i.id === "unsafe")!;
      const ans = q.k === "choice" ? q.correct : [];
      expect(gradeItem(q, ans, { lab: "freelance" }).ok, `v${v}`).toBe(true);
      expect(gradeActivity(act, inst, { unsafe: ans }).items.find((i) => i.id === "unsafe")!.ok, `v${v}`).toBe(true);
      // the same picks in a different order are still right
      expect(gradeItem(q, [...ans].reverse(), { lab: "freelance" }).ok, `v${v} reversed`).toBe(true);
    }
  });
  it("FAIL: missing one unsafe listing, or adding a safe one", () => {
    const inst = instanceFor(act, "student", 3);
    const q = inst.items.find((i) => i.id === "unsafe")!;
    if (q.k !== "choice") throw new Error("unexpected item");
    const safe = q.options.map((o) => o.id).find((id) => !q.correct.includes(id))!;
    expect(gradeItem(q, q.correct.slice(1), { lab: "freelance" }).ok).toBe(false);
    expect(gradeItem(q, [...q.correct, safe], { lab: "freelance" }).ok).toBe(false);
  });
});

// ---------------------------------------------------------------- 24. SUMIF argument order (n8n grade-v3.2)
describe("24: swapped SUMIF ranges get fixed, correct feedback", async () => {
  const { readFileSync } = await import("node:fs");
  const code = readFileSync("n8n/src/grade_prepare.v3.2.js", "utf8");
  const run = (answer: string) => (new Function("$input", code)({ all: () => [{ json: { body: { lesson_id: "x2", answer } } }] }) as { json: { rules: { keys: string[]; force: string | null; replace: boolean; fix: string[][] } } }[])[0].json.rules;
  it("FAIL: =SUMIF(C2:C9,\"Lahore\",A2:A9) is caught with the right order in the fix", () => {
    const r = run('=SUMIF(C2:C9,"Lahore",A2:A9)');
    expect(r.keys).toContain("swap");
    expect(r.replace).toBe(true);
    expect(r.fix[0][0]).toContain('=SUMIF(A2:A9,"Lahore",C2:C9)');
  });
  it("PASS: the correct SUMIF and SUMIFS trigger no rule", () => {
    expect(run('=SUMIF(A2:A9,"Lahore",C2:C9)').keys).toEqual([]);
    expect(run('=SUMIFS(C2:C9,A2:A9,"Lahore")').keys).toEqual([]);
  });
});
