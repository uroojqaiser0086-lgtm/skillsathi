// Tests for the Canva / Design Studio QA fixes (15 Dec): items 2, 3, 4, 5 and 22, each with an
// answer that should pass and one that should fail.
import { describe, expect, it } from "vitest";
import { BRANDS } from "@content/design-lab/kit";
import { goodPost } from "@content/design-lab/layouts";
import { getDesignExercise } from "@content/design-lab";
import { getActivity } from "@content/activities";
import { gradeDesign, designFingerprint, rationaleScore } from "@/lib/design/exercise";
import { checkColours, checkContent, qualityChecks } from "@/lib/design/checks";
import { readStart, secondsLeft } from "@/lib/design/timer";
import { gradeActivity, gradeItem } from "@/lib/activity/grade";
import { instanceFor } from "@/lib/activity/instance";
import { fingerprint } from "@/lib/lab/random";
import type { Page, Project } from "@/lib/design/model";

const bytehub = BRANDS.find((b) => b.id === "bytehub")!;
const withText = (p: Page, id: string, text: string): Page => ({ ...p, els: p.els.map((e) => (e.id === id ? { ...e, text } : e)) });
const proj = (p: Page): Project => ({ pages: [p] });

describe("2: prices are never cut at the comma", () => {
  const items = [{ label: "the offer", any: ["Laptops from Rs 1,45,000"] }];
  it("'Laptops from Rs 1' fails", () => {
    expect(checkContent(withText(goodPost(bytehub, "x"), "headline", "Laptops from Rs 1"), items).ok).toBe(false);
  });
  it("the full price passes, written as Rs 1,45,000, Rs 145,000 or Rs 145000", () => {
    for (const t of ["Laptops from Rs 1,45,000", "Laptops from Rs 145,000", "Laptops from Rs 145000"]) expect(checkContent(withText(goodPost(bytehub, "x"), "headline", t), items).ok, t).toBe(true);
  });
  it("every D1 brief asks for the whole offer", () => {
    const ex = getDesignExercise("ds-d1-hierarchy")!;
    for (let s = 0; s < 40; s++) {
      const inst = ex.make(s);
      const offer = BRANDS.find((b) => b.name === inst.business)!.offers[0];
      expect(inst.tasks[0].text.en).toContain(offer);
    }
  });
});

describe("3: overlapping text can't pass", () => {
  const ex = getDesignExercise("ds-d1-hierarchy")!;
  const inst = ex.make(3);
  const b = BRANDS.find((x) => x.name === inst.business)!;
  it("the business name placed on top of the headline fails, with a lower Layout score", () => {
    const good = goodPost(b, b.offers[0]);
    const head = good.els.find((e) => e.id === "headline")!;
    const bad: Page = { ...good, els: good.els.map((e) => (e.id === "name" ? { ...e, x: head.x, y: head.y } : e)) };
    const g = gradeDesign(ex, inst, proj(bad));
    expect(g.passed).toBe(false);
    expect(g.tasks.some((t) => t.code === "overlap" && !t.ok)).toBe(true);
  });
  it("the same design without overlap passes, and text on its button shape is allowed", () => {
    const g = gradeDesign(ex, inst, proj(goodPost(b, b.offers[0])));
    expect(g.tasks.filter((t) => !t.ok).map((t) => t.id)).toEqual([]);
    expect(g.passed).toBe(true);
  });
  it("live checks and marking agree", () => {
    const good = goodPost(b, b.offers[0]);
    expect(qualityChecks(good).overlap.ok).toBe(true);
  });
});

describe("4: explanations are judged on meaning", () => {
  const r = { prompt: { en: "", ur: "" }, minWords: 40, maxWords: 150, points: 3 };
  const design = ["chai", "junction", "karak", "free", "order", "whatsapp"];
  it("random words get no marks", () => {
    const bad = "Colours fonts hierarchy contrast headline banana window spoon lamp elephant carrot pencil cloud bucket table chair colours fonts hierarchy contrast headline audience brand because so that focus balance simple";
    expect(rationaleScore(bad, r, design).score).toBe(0);
  });
  it("an explanation that is about this design and gives reasons passes", () => {
    const good = "I made 'Buy 1 Get 1 Free on Karak Chai' the biggest, boldest text because it is the reason people will click, so students see the deal first. Chai Junction's dark green and gold keep it on brand, and the cream background gives strong contrast so it is readable on a phone. I used only two fonts and left out the address to keep it simple, so the Order on WhatsApp button stands out.";
    expect(rationaleScore(good, r, design).score).toBeGreaterThanOrEqual(0.5);
  });
  it("a keyword list that never mentions the design doesn't get full marks", () => {
    const generic = "The colours and fonts give contrast and a clear hierarchy, so the headline is the focus. Alignment keeps it simple and balanced for the audience, because a simple layout helps the brand and the call to action stand out to people who scroll quickly on their phones.";
    expect(rationaleScore(generic, r, design).score).toBeLessThan(1);
  });
});

describe("5: the Speed Brief timer survives a refresh", () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  it("a refresh keeps the original start time", () => {
    const store = mem();
    const t0 = readStart("k", store, 1_000_000);
    expect(readStart("k", store, 1_000_000 + 4 * 60_000)).toBe(t0);
    expect(secondsLeft(10, t0, 1_000_000 + 4 * 60_000)).toBe(6 * 60);
  });
  it("a new attempt (different key, or Reset clearing it) starts a fresh timer", () => {
    const store = mem();
    readStart("v0", store, 1_000_000);
    expect(readStart("v1", store, 2_000_000)).toBe(2_000_000);
    store.removeItem("v0");
    expect(readStart("v0", store, 3_000_000)).toBe(3_000_000);
  });
});

describe("8: one colour rule", () => {
  it("3 main colours plus black, white and cream pass; 4 main colours fail", () => {
    const base = goodPost(bytehub, "Laptops from Rs 1,45,000");
    expect(checkColours(base).ok).toBe(true);
    const busy: Page = { ...base, els: [...base.els, { ...base.els[0], id: "x1", fill: "#ff0000" }, { ...base.els[0], id: "x2", fill: "#00aa00" }] };
    expect(checkColours(busy).ok).toBe(false);
  });
});

describe("22: Check and Submit agree on the safety drill, version #1", () => {
  const act = getActivity("fl-f2-safety")!;
  it("selecting the unsafe jobs is correct on Check and on Submit", () => {
    const page = instanceFor(act, "student-1", 0);
    const server = instanceFor(act, "student-1", 0);
    expect(fingerprint(page)).toBe(fingerprint(server));
    const q = page.items.find((i) => i.id === "unsafe")!;
    const right = q.k === "choice" ? q.correct : [];
    expect(gradeItem(q, right, { lab: "freelance" }).ok).toBe(true);
    expect(gradeActivity(act, server, { unsafe: right }).items.find((i) => i.id === "unsafe")!.ok).toBe(true);
  });
  it("selecting a safe job as well is marked wrong on both", () => {
    const inst = instanceFor(act, "student-1", 0);
    const q = inst.items.find((i) => i.id === "unsafe")!;
    if (q.k !== "choice") throw new Error();
    const safe = q.options.find((o) => !q.correct.includes(o.id))!.id;
    expect(gradeItem(q, [...q.correct, safe], { lab: "freelance" }).ok).toBe(false);
    expect(gradeActivity(act, inst, { unsafe: [...q.correct, safe] }).items.find((i) => i.id === "unsafe")!.ok).toBe(false);
  });
  it("design briefs also have a stable fingerprint for Submit", () => {
    const ex = getDesignExercise("ds-d1-hierarchy")!;
    expect(designFingerprint(ex.make(7))).toBe(designFingerprint(ex.make(7)));
  });
});
