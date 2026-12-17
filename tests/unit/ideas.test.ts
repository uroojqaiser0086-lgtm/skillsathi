import { describe, expect, it } from "vitest";
import { getActivity } from "@content/activities";
import { applyIdeaReview, ideaRows } from "@/lib/activity/ideas";
import { gradeActivity } from "@/lib/activity/grade";
import { instanceFor } from "@/lib/activity/instance";
import { recheck } from "@/lib/progress/recheck";
import { isOwnBusiness } from "@/lib/sathi/scope";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FMT = ["Reel", "Carousel", "Story", "Static post", "Live", "Reel", "Poll story"];
const PIL = ["Tips", "Offer", "Behind the scenes", "Customer stories", "Product", "FAQ", "Community"];
const act = getActivity("mk-m3-calendar")!;
const inst = instanceFor(act, "u1", 0);
const week = (ideas: string[]) => DAYS.map((d, i) => [d, PIL[i], FMT[i], ideas[i], "DM us to order"]);
const weak = ["post something nice today", "make a good post again", "talk about our brand here", "write a very nice caption", "share something for people", "post about the new things", "do a post for everyone"];

describe("weak ideas", () => {
  const ans = { week: week(weak) };
  const g = gradeActivity(act, inst, ans);
  const rows = ideaRows(inst.items[0] as never, ans.week);
  it("pass the word rules, then fail when the AI finds most rows weak", () => {
    expect(g.passed).toBe(true);
    const r = applyIdeaReview(act, g, "week", rows, new Set(["r1"]));
    expect(r.passed).toBe(false);
    expect(r.items[0].notes[0].msg.en).toContain("Row 2");
  });
  it("allow one weak row, and keep the rules' score when the AI can't be asked", () => {
    expect(applyIdeaReview(act, g, "week", rows, new Set(["r1", "r2", "r3", "r4", "r5", "r6"])).passed).toBe(true);
    expect(applyIdeaReview(act, g, "week", rows, null).percent).toBe(g.percent);
    expect(rows.map((r) => r.text).join("\n").length).toBeLessThan(2000);
  });
});

describe("old passes", () => {
  const row = (w: string[][]) => ({ lab: "marketing", exercise_id: act.id, variant: 0, percent: 79, result: { percent: 79, passed: true, items: [{ id: "week", score: 0.79, points: 8 }] }, work: { week: w } });
  it("lose their pass only when they were random letters", () => {
    const junk = recheck(row(DAYS.map((d, i) => [d, "hawlkfs", FMT[i], "kjgsz amb lkdj", "qwpz"])), "u1");
    expect(junk).toMatchObject({ percent: 0, result: { passed: false, recheckedFrom: { percent: 79 } } });
    expect(recheck(row(week(weak)), "u1")).toBeNull();
    expect(recheck({ lab: "excel", exercise_id: "xl-a1-pivot", variant: 0, percent: 90, insight: "lkjh wqez mnbv poiu", result: { earned: 18, possible: 20, insight: { score: 0.5, points: 4 } } }, "u1")?.percent).toBe(80);
    expect(recheck({ lab: "excel", exercise_id: "xl-a1-pivot", variant: 0, percent: 90, insight: "Lahore sold the most, so we should move stock there.", result: {} }, "u1")).toBeNull();
  });
});

it("spots questions about the learner's own business", () => {
  for (const q of ["My cafe is in lhr, give me one post idea", "meri dukan ke liye caption likho", "idea for my brother's gym page"]) expect([q, isOwnBusiness(q)]).toEqual([q, true]);
  for (const q of ["Is my calendar good for this business?", "What is a content pillar?", "Why is my answer wrong?"]) expect([q, isOwnBusiness(q)]).toEqual([q, false]);
});
