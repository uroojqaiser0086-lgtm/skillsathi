import { describe, expect, it } from "vitest";
import { ACTIVITIES, getActivity } from "@content/activities";
import { cleanAnswers, gradeActivity, gradeItem } from "@/lib/activity/grade";

describe("practice activities", () => {
  it("every activity builds deterministically and a blank attempt fails without throwing", () => {
    for (const a of ACTIVITIES)
      for (const seed of [2, 51]) {
        const i1 = a.make(seed);
        const i2 = a.make(seed);
        expect(JSON.stringify(i1.blocks)).toBe(JSON.stringify(i2.blocks));
        const g = gradeActivity(a, i1, cleanAnswers(i1, {}));
        expect(g.passed).toBe(false);
      }
  });
  it("a good Instagram caption meets the rules; length alone doesn't", () => {
    const a = getActivity("mk-m4-captions")!;
    const inst = a.make(4);
    const it = inst.items.find((x) => x.id === "ig")!;
    const biz = inst.business;
    const offer = inst.brief.en.match(/"([^"]+)"/)![1];
    const good = `Eid shopping stress? 🎉\n${offer} at ${biz}. Soft fabric, real colours, fast delivery across Pakistan.\nDM us or order on WhatsApp today!\n#${biz.toLowerCase().replace(/[^a-z]/g, "")} #Lahore #EidShopping`;
    const g = gradeItem(it, good);
    expect(g.notes.filter((n) => !n.ok).map((n) => n.msg.en)).toEqual([]);
    const long = Array(80).fill("lovely").join(" ");
    expect(gradeItem(it, long).score).toBeLessThan(0.3);
  });
});
