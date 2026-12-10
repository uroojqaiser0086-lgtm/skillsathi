import { describe, expect, it } from "vitest";
import { getActivity, weekIndex, weeklyOpen } from "@content/activities";
import { CROSS_ACTIVITIES, pickBusiness } from "@content/cross";
import { activitySeed, instanceFor } from "@/lib/activity/instance";
import { gradeActivity } from "@/lib/activity/grade";
import { CATALOG } from "@/lib/portfolio/catalog";
import { achievements, competencies } from "@/lib/portfolio/report";

describe("batch 4", () => {
  it("cross-course steps share one business per learner", () => {
    for (const user of ["u1", "u2", "u3", "u4"]) {
      const names = CROSS_ACTIVITIES.map((a) => pickBusiness(activitySeed(a, user, 0)).name);
      expect(new Set(names).size).toBe(1);
      expect(instanceFor(CROSS_ACTIVITIES[0], user, 0).business).toBe(names[0]);
    }
  });
  it("padding a written answer never raises the score", () => {
    const cap = getActivity("cx-capstone")!;
    const inst = instanceFor(cap, "u1", 0);
    const good = { customer: "University students in Lahore who need a quick cheap breakfast because they are busy between classes.", offer: "Deal price Rs 180, cost Rs 95 so margin is about 47%.", marketing: "Instagram reels and WhatsApp orders, Rs 5000 boost for about 7 orders, plus campus flyers in week one.", money: "Break-even is 1000 units a month; with Rs 40,000 monthly profit I repay the loan in 3 months.", risk: "Risk: fewer students in summer. Plan B: I will add delivery to nearby offices." };
    const pad = Object.fromEntries(Object.entries(good).map(([k, v]) => [k, `${v} ${"really very ".repeat(60)}`]));
    expect(gradeActivity(cap, inst, pad).percent).toBeLessThan(gradeActivity(cap, inst, good).percent);
  });
  it("weekly challenges: deterministic, open only this/last week", () => {
    const w = weekIndex();
    expect(getActivity(`wk-${w}`)!.title.en).toBe(getActivity(`wk-${w}`)!.title.en);
    expect(weeklyOpen(`wk-${w}`)).toBe(true);
    expect(weeklyOpen(`wk-${w - 1}`)).toBe(true);
    expect(weeklyOpen(`wk-${w - 2}`)).toBe(false);
    expect(weeklyOpen(`wk-${w + 1}`)).toBe(false);
  });
  it("catalog, competencies and achievements", () => {
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
    const cap = CATALOG.find((c) => c.lab === "cross" && c.kind === "capstone")!;
    const best = { [cap.id]: { id: cap.id, lab: "cross", best: 85, passed: true, attempts: 1, lastAt: "" } };
    expect(competencies(best).find((c) => c.skill === "Business planning")!.score).toBe(85);
    expect(achievements(best, {}).find((a) => a.id === "cap-cross")!.earned).toBe(true);
    expect(achievements(best, {}).find((a) => a.id === "advanced-capstone")!.earned).toBe(false);
  });
});
