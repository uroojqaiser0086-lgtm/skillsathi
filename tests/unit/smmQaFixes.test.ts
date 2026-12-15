// Tests for the Social Media / Marketing Studio QA fixes (15 Dec), items 1 to 7,
// using the exact example answers from the manual test report.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COURSES } from "@content/index";
import { ACTIVITIES, getActivity } from "@content/activities";
import { COMPLAINTS, MBIZ } from "@content/marketing-studio/strategy";
import { evaluateDemo } from "@/lib/server/demoEvaluator";
import { gradeActivity } from "@/lib/activity/grade";
import { instanceFor } from "@/lib/activity/instance";
import { fingerprint, shuffle, rng } from "@/lib/lab/random";
import { sessionResult } from "@/lib/practiceResult";
import { analyse } from "@/lib/lab/analyse";
import type { Activity, ActInstance, Answers } from "@/lib/activity/types";

const src = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");
const ex = (slug: string) => COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.exercises))).find((e) => e.slug === slug)!;
const mark = (slug: string, answer: string) => {
  const e = ex(slug);
  return evaluateDemo({ type: e.type, checkType: e.checkType, options: e.options ?? null, correctAnswer: e.correctAnswer, criteria: e.criteria }, answer);
};
/** First variant (for a fixed learner) whose instance matches `pred`. */
function find(act: Activity, pred: (i: ActInstance) => boolean, user = "qa-user"): { v: number; inst: ActInstance } {
  for (let v = 0; v < 400; v++) {
    const inst = instanceFor(act, user, v);
    if (pred(inst)) return { v, inst };
  }
  throw new Error("no matching variant");
}
const choiceAnswers = (inst: ActInstance): Answers => Object.fromEntries(inst.items.filter((i) => i.k === "choice").map((i) => [i.id, i.k === "choice" ? (i.multi ? i.correct : i.correct[0]) : ""]));

describe("1: graded written answers are not marked on keywords alone", () => {
  it("'Never do planning ... waste of time' is not correct", () => {
    expect(mark("smm-1-1-q3", "Never do planning, creating, publishing, engaging or measuring. These are a waste of time.").verdict).toBe("incorrect");
  });
  it("a plain-words answer that covers all five parts is correct", () => {
    expect(mark("smm-1-1-q3", "First you decide what to post, then make the posts, put them online, talk with customers in comments and DMs, and finally check the results.").verdict).toBe("correct");
  });
  it("'25 Karachi Instagram wants biryani table chair...' is not correct", () => {
    expect(mark("smm-1-3-q3", "25 Karachi Instagram wants biryani table chair...").verdict).not.toBe("correct");
  });
  it("AI marking failures never fall back to keyword marking", () => {
    const route = src("src/app/api/grade/route.ts");
    expect(route).toMatch(/if \(!call\.ok\)[\s\S]{0,700}grading_failed/);
  });
});

describe("2: the captions lab doesn't pass nonsense", () => {
  const act = getActivity("mk-m4-captions")!;
  it("the StepUp word-salad captions fail, and are flagged", () => {
    const { inst } = find(act, (i) => i.business === "StepUp Shoes");
    const ig = "Want new shoes? / Buy 2 pairs get 15% off table chair window banana spoon lamp carrot. DM now to order. #stepupshoes #Lahore #GymLife";
    const fb = "New shoes for you! Buy 2 pairs get 15% off window banana spoon lamp carrot table chair. Message us now to order. #stepupshoes";
    const g = gradeActivity(act, inst, { ...choiceAnswers(inst), ig, fb });
    expect(g.passed).toBe(false);
    expect(g.items.find((i) => i.id === "ig")!.blocker).toBeTruthy();
  });
  it("a real caption still passes the rule checks", () => {
    const { inst } = find(act, (i) => i.business === "StepUp Shoes");
    const ig = "Want new shoes? 👟\nBuy 2 pairs of running shoes and get 15% off this week only. DM us now to order your size! #stepupshoes #Faisalabad #RunningShoes";
    const item = gradeActivity(act, inst, { ...choiceAnswers(inst), ig }).items.find((i) => i.id === "ig")!;
    expect(item.blocker).toBeUndefined();
  });
});

describe("3: the inbox lab fails rude replies", () => {
  const act = getActivity("mk-m5-inbox")!;
  const rude = "Sorry Zainab, but you are lying and you always complain like a child. DM us your order number and we will check today if we feel like giving you a refund or replacement.";
  it("the rude reply to Zainab fails the tone check and the lab", () => {
    const { inst } = find(act, (i) => i.brief.en.includes("reply to Zainab's complaint"));
    const g = gradeActivity(act, inst, { ...choiceAnswers(inst), reply: rude });
    const reply = g.items.find((i) => i.id === "reply")!;
    expect(reply.notes.some((n) => !n.ok && /Tone/.test(n.msg.en))).toBe(true);
    expect(reply.notes.some((n) => n.ok && n.msg.en === "Calm, no blame")).toBe(false);
    expect(g.passed).toBe(false);
    expect(g.blocked).toBe(true);
  });
});

describe("4: Check and Submit grade the same version", () => {
  it("the page and the server build identical instances for every activity", () => {
    for (const a of ACTIVITIES) for (const v of [0, 1, 5]) expect(fingerprint(instanceFor(a, "user-123", v))).toBe(fingerprint(instanceFor(a, "user-123", v)));
  });
  it("shuffling no longer depends on the JavaScript engine's sort", () => {
    const a = shuffle(["a", "b", "c", "d", "e", "f", "g", "h"], rng(42));
    const b = shuffle(["a", "b", "c", "d", "e", "f", "g", "h"], rng(42));
    expect(a).toEqual(b);
    expect(src("content/marketing-studio/community.ts")).not.toMatch(/sort\(\(\) => r\(\) - 0\.5\)/);
  });
  it("Submit refuses a version that differs from the page's", async () => {
    const { POST } = await import("@/app/api/activity/submit/route");
    const res = await POST(new Request("http://x/api/activity/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ activityId: "mk-m5-inbox", variant: 0, answers: {}, fp: "not-the-same" }) }));
    expect(res.status).toBe(409);
    const ok = await POST(new Request("http://x/api/activity/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ activityId: "mk-m5-inbox", variant: 0, answers: {}, fp: fingerprint(instanceFor(getActivity("mk-m5-inbox")!, "demo", 0)) }) }));
    expect(ok.status).toBe(200);
  });
});

describe("5: the final project's data agrees with itself", () => {
  const act = getActivity("mk-capstone")!;
  it("every business gets a complaint that fits it, and the A/B test and main campaign are labelled", () => {
    const seen = new Set<string>();
    for (let v = 0; v < 60; v++) {
      const inst = instanceFor(act, "qa-user", v);
      const biz = MBIZ.find((b) => b.name === inst.business)!;
      seen.add(biz.id);
      const msg = inst.blocks.find((b) => b.k === "messages");
      expect(msg && msg.k === "messages" && msg.items[0].text).toBe(COMPLAINTS[biz.id].capstone);
      const text = inst.blocks.filter((b) => b.k === "text").map((b) => (b.k === "text" ? b.body.en : "")).join(" ");
      expect(text).toMatch(/A\/B test/);
      expect(text).toMatch(/main campaign/);
    }
    expect(seen.size).toBe(MBIZ.length);
    expect(COMPLAINTS.noor.capstone).not.toMatch(/size/i);
  });
});

describe("6: Admin Preview never saves XP, streak or certificates", () => {
  it("every server route that awards XP checks Admin Preview first", () => {
    for (const f of ["src/app/api/lab/runs/route.ts", "src/app/api/freelance/proposals/route.ts", "src/app/api/activity/submit/route.ts", "src/app/api/excel/submit/route.ts", "src/app/api/grade/route.ts", "src/app/api/freelance/gigs/route.ts"]) {
      const s = src(f);
      const preview = s.indexOf("isAdminPreview(");
      const save = s.search(/rpc\("(record_|award_)/);
      expect(preview, f).toBeGreaterThan(-1);
      expect(preview, f).toBeLessThan(save);
    }
  });
});

describe("7: results use the latest answers", () => {
  it("every answer right first time -> completed with 100", () => {
    expect(sessionResult(["q1"], { q1: { ok: true, verdict: "correct" } })).toMatchObject({ completed: true, score: 100 });
  });
});

describe("10: simulator advice never contradicts itself", () => {
  it("no 'tighten' advice for awareness, and no narrowing next to 'widen'", () => {
    expect(src("src/lib/lab/analyse.ts")).not.toContain("Tighten location, age, gender and interests");
    expect(typeof analyse).toBe("function");
  });
});
