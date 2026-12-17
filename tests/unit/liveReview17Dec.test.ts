// Fixes from the live-site review of 17 Dec 2026.
import { describe, expect, it } from "vitest";
import { JOBS, isScam } from "@content/freelance";
import { allLessons } from "@content/learn";
import { PLANS } from "@/config/plans";
import { bestMatchRank, jobFit, recommendedJobs } from "@/lib/freelance/match";
import { emptyProfile } from "@/lib/freelance/model";
import { CATALOG } from "@/lib/portfolio/catalog";
import { competencies, type Best } from "@/lib/portfolio/report";
import { resolveTokens } from "@/lib/sathi/catalog";

const none = new Set<string>();

describe("job recommendations never include a practice scam", () => {
  it("for no profile and for a profile built to match each scam", () => {
    const scams = JOBS.filter(isScam);
    expect(scams.length).toBeGreaterThan(0);
    expect(recommendedJobs(null, none, 100).some((r) => isScam(r.j))).toBe(false);
    for (const s of scams) {
      const prof = { ...emptyProfile("Test"), category: s.category, subcategory: s.subcategory, skills: s.skills };
      const recs = recommendedJobs(prof, none);
      expect(recs).toHaveLength(3);
      expect(recs.some((r) => isScam(r.j))).toBe(false);
      const best = [...JOBS].sort((a, b) => bestMatchRank(b, jobFit(b, prof).score) - bestMatchRank(a, jobFit(a, prof).score))[0];
      expect(isScam(best)).toBe(false);
    }
  });
  it("skips jobs already applied to", () => {
    const first = recommendedJobs(null, none, 1)[0].j.slug;
    expect(recommendedJobs(null, new Set([first]), 100).some((r) => r.j.slug === first)).toBe(false);
  });
});

describe("Competent needs passed work", () => {
  const ids = new Map<string, string[]>();
  for (const c of CATALOG) for (const s of c.skills) ids.set(s, [...(ids.get(s) ?? []), c.id]);
  const [skill, many] = [...ids].find(([, x]) => x.length >= 2)!;
  const [solo, one] = [...ids].find(([, x]) => x.length === 1)!;
  const band = (s: string, list: string[], score: number, passed: boolean) => {
    const best: Record<string, Best> = Object.fromEntries(list.map((id) => [id, { id, lab: "excel", best: score, passed, attempts: 1, lastAt: "" }]));
    return competencies(best).find((c) => c.skill === s)!.band;
  };
  it("63% on one exercise that wasn't passed is Developing", () => expect(band(skill, many.slice(0, 1), 63, false)).toBe("developing"));
  it("one passed exercise of several is still Developing", () => expect(band(skill, many.slice(0, 1), 100, true)).toBe("developing"));
  it("two passed exercises at 70% is Competent", () => expect(band(skill, many.slice(0, 2), 70, true)).toBe("competent"));
  it("a skill taught by a single exercise can still reach Competent", () => expect(band(solo, one, 100, true)).toBe("competent"));
});

describe("Ask Sathi names lessons in the learner's language", () => {
  const x = allLessons().find((l) => l.lesson.title.en !== l.lesson.title.ur)!;
  it("Roman Urdu and English", () => {
    const token = `[[lesson:${x.lesson.id}]]`;
    expect(resolveTokens(token, undefined, "ur").text).toBe(`“${x.lesson.title.ur}”`);
    expect(resolveTokens(token, undefined, "en").text).toBe(`“${x.lesson.title.en}”`);
  });
});

describe("pricing describes the plans as they work", () => {
  it("does not sell recommendations as Premium, or call the shared limit Marketing Mentor", () => {
    const text = JSON.stringify([PLANS.free.features, PLANS.premium.features]);
    expect(text).not.toMatch(/Marketing Mentor|Personalised practice/);
    expect(text).toContain(`${PLANS.free.tutorPerMonth} AI mentor questions`);
    expect(text).toContain(`${PLANS.premium.tutorPerMonth} AI mentor questions`);
  });
});
