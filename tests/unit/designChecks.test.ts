import { describe, expect, it } from "vitest";
import { BRANDS } from "@content/design-lab/kit";
import { FLAWS, flawed, goodPost, type FlawId } from "@content/design-lab/layouts";
import { qualityChecks } from "@/lib/design/checks";
import { rng } from "@/lib/lab/random";

const MATCH: Record<FlawId, string> = { contrast: "contrast", small: "readable", edge: "inside", misalign: "alignment", fonts: "fonts", colours: "colours", overlap: "overlap", hierarchy: "hierarchy" };

describe("design checks", () => {
  it("the base post follows every rule for every brand", () => {
    for (const b of BRANDS) {
      const q = qualityChecks(goodPost(b));
      const bad = Object.entries(q).filter(([, r]) => !r.ok).map(([k, r]) => `${b.id}:${k}:${r.msg.en}`);
      expect(bad).toEqual([]);
    }
  });
  it("each flaw breaks its own rule", () => {
    for (const b of BRANDS)
      for (const f of Object.keys(FLAWS) as FlawId[]) {
        const q = qualityChecks(flawed(b, [f], rng(1))) as Record<string, { ok: boolean }>;
        expect([b.id, f, q[MATCH[f]].ok]).toEqual([b.id, f, false]);
      }
  });
});

import { DESIGN_EXERCISES, getDesignExercise } from "@content/design-lab";
import { gradeDesign } from "@/lib/design/exercise";
import { sanitizeProject } from "@/lib/design/model";
describe("design exercises", () => {
  it("every exercise builds deterministically and grades a starting project without throwing", () => {
    for (const ex of [...DESIGN_EXERCISES, getDesignExercise("ds-daily-340")!])
      for (const seed of [3, 77]) {
        const a = ex.make(seed);
        const strip = (x: unknown) => JSON.stringify(x).replace(/"id":"[a-z0-9]{8}"/g, "");
        expect(strip(sanitizeProject(a.project))).toBe(strip(sanitizeProject(ex.make(seed).project)));
        const g = gradeDesign(ex, a, a.project, {});
        expect(g.tasks.length).toBeGreaterThan(0);
        if (ex.kind !== "challenge" || ex.id !== "ds-ch-e-client") expect(g.passed).toBe(false);
      }
  });
  it("spotting the right flaws scores the spot question fully", () => {
    const ex = getDesignExercise("ds-w1-wrong")!;
    const inst = ex.make(5);
    expect(gradeDesign(ex, inst, inst.project, { spot: inst.spot!.correct }).spot!.score).toBe(1);
  });
});
