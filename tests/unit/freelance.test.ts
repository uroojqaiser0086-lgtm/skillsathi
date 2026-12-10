// Freelancing Lab rules: content integrity, profile/gig/proposal checks, outcomes, Sathi context.
import { describe, expect, it } from "vitest";
import { ART, CATEGORIES, JOBS, getJob, getSubcategory, isScam } from "@content/freelance";
import { emptyGig, emptyProfile, sanitizeGig, sanitizeProfile, sanitizeProposal } from "@/lib/freelance/model";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { checkGig } from "@/lib/freelance/gigCheck";
import { checkProposal } from "@/lib/freelance/proposalCheck";
import { decideOutcome } from "@/lib/freelance/outcome";
import { freelanceMentorContext } from "@/lib/freelance/mentorContext";
import { jobFit } from "@/lib/freelance/match";
import { goodGig, goodProfile, strongProposal, thinProfile, weakProposal } from "../helpers/flFixtures";

const LAWN = getJob("social-media-manager-lawn-brand")!;
const midProposal = () => ({
  ...strongProposal(),
  coverLetter:
    "Hello, I am a social media manager with experience on Instagram and Facebook. I can make a content calendar and design posts in Canva for your brand. I have managed pages for clothing brands before and I know how to increase engagement. I can also write captions. I am available for 20 hours a week and can start immediately. Looking forward to working with you.",
  bid: 9,
  portfolioIds: ["p2"],
  answers: ["I have managed pages for brands before and got good results.", "I will post daily with good hashtags and stories to build excitement."],
});

describe("content", () => {
  it("has a varied set of complete, fictional job posts", () => {
    expect(JOBS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(JOBS.map((j) => j.slug)).size).toBe(JOBS.length);
    expect(new Set(JOBS.map((j) => j.category)).size).toBeGreaterThanOrEqual(6);
    for (const lvl of ["beginner", "intermediate", "advanced"]) expect(JOBS.some((j) => j.learnerLevel === lvl)).toBe(true);
    expect(JOBS.some((j) => j.client.countryCode === "PK") && JOBS.some((j) => j.client.countryCode !== "PK")).toBe(true);
    for (const j of JOBS.filter((x) => !isScam(x))) {
      expect(getSubcategory(j.category, j.subcategory), j.slug).toBeTruthy();
      expect(j.description.join(" ").length, j.slug).toBeGreaterThan(400);
      expect(j.deliverables.length).toBeGreaterThanOrEqual(2);
      expect(j.screening.length).toBeGreaterThanOrEqual(1);
      expect(j.mustAddress.length).toBeGreaterThanOrEqual(3);
      expect(j.keywords.length).toBeGreaterThanOrEqual(8);
      expect(j.budget[0]).toBeLessThanOrEqual(j.budget[1]);
      expect(j.followUp && j.interested && j.rejectReason).toBeTruthy();
    }
  });
  it("sample images and categories are consistent", () => {
    expect(new Set(ART.map((a) => a.id)).size).toBe(ART.length);
    for (const a of ART) expect(CATEGORIES.some((c) => c.id === a.category)).toBe(true);
    for (const c of CATEGORIES) expect(ART.some((a) => a.category === c.id), c.id).toBe(true);
  });
});

describe("profile", () => {
  it("a complete, specific profile scores high; a thin one gets concrete fixes", () => {
    const g = checkProfile(goodProfile());
    expect(g.completeness).toBeGreaterThanOrEqual(90);
    expect(g.quality).toBeGreaterThanOrEqual(80);
    const t = checkProfile(thinProfile());
    expect(t.completeness).toBeLessThan(50);
    const areas = t.tips.filter((x) => x.kind === "fix").map((x) => x.area);
    expect(areas).toEqual(expect.arrayContaining(["title", "overview", "skills", "portfolio", "rate"]));
    expect(t.tips.find((x) => x.area === "overview" && /hardworking|dedicated/.test(x.text.en))).toBeTruthy();
  });
  it("sanitizing drops unknown values and enforces limits", () => {
    const s = sanitizeProfile({ ...goodProfile(), city: "Dubai", category: "hacking", hourlyRate: -5, skills: Array(40).fill("x").map((x, i) => x + i), portfolio: [{ title: "A", artId: "nope" }], avatar: { kind: "avatar", id: "zz" } });
    expect(s.city).toBe("");
    expect(s.category).toBe("");
    expect(s.hourlyRate).toBe(0);
    expect(s.skills.length).toBe(15);
    expect(s.portfolio[0].artId).toBe("");
    expect(s.avatar.kind).toBe("initials");
    expect(sanitizeProfile(null)).toMatchObject({ displayName: "", skills: [] });
    expect(emptyProfile("Ali").displayName).toBe("Ali");
  });
});

describe("gig", () => {
  it("a good gig has no blocking errors and scores high", () => {
    const r = checkGig(goodGig());
    expect(r.errors).toEqual([]);
    expect(r.score).toBeGreaterThanOrEqual(85);
  });
  it("an empty gig is blocked at every step", () => {
    const steps = new Set(checkGig(emptyGig()).errors.map((e) => e.step));
    expect([...steps].sort()).toEqual(["extras", "gallery", "overview", "pricing"]);
  });
  it("blocks contact details and prices that don't go up", () => {
    const g = goodGig();
    g.description += "\nEmail me at ali@gmail.com";
    g.packages.standard.price = 10;
    const fields = checkGig(g).errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(["description", "ladder"]));
  });
  it("flags packages priced too close together and identical packages", () => {
    const g = goodGig();
    g.packages = { basic: { ...g.packages.basic, price: 20 }, standard: { ...g.packages.standard, price: 22, features: g.packages.basic.features }, premium: { ...g.packages.premium, price: 24, features: g.packages.basic.features } };
    const tips = checkGig(g).tips.map((t) => t.text.en).join(" ");
    expect(tips).toMatch(/very close together/);
    expect(tips).toMatch(/same things/);
  });
  it("sanitizing keeps only known images and limits", () => {
    const s = sanitizeGig({ ...goodGig(), gallery: ["ig-chai-grid", "bad", "menu-cafe", "brand-kit", "logo-terra"], tags: Array(9).fill("tag").map((t, i) => t + i) });
    expect(s.gallery).toEqual(["ig-chai-grid", "menu-cafe", "brand-kit"]);
    expect(s.tags.length).toBe(5);
  });
});

describe("proposal", () => {
  it("scores strong > generic > weak against the actual job", () => {
    const s = checkProposal(strongProposal(), LAWN, goodProfile());
    const m = checkProposal(midProposal(), LAWN, goodProfile());
    const w = checkProposal(weakProposal(), LAWN, thinProfile());
    expect(s.total).toBeGreaterThanOrEqual(85);
    expect(m.total).toBeGreaterThan(45);
    expect(m.total).toBeLessThan(80);
    expect(w.total).toBeLessThan(35);
    expect(s.missing).toEqual([]);
    expect(m.missing).toEqual(expect.arrayContaining(["eid", "roman-urdu"]));
  });
  it("gives job-specific notes, not generic ones", () => {
    const w = checkProposal(weakProposal(), LAWN, thinProfile());
    const notes = w.criteria.flatMap((c) => c.notes.map((n) => n.text.en)).join(" ");
    expect(notes).toMatch(/Zarnish Studio/);
    expect(notes).toMatch(/Dear Sir/);
    expect(notes).toMatch(/begging|give me a chance/i);
    expect(notes).toMatch(/below the client's range/);
  });
  it("blocks an incomplete proposal", () => {
    const r = checkProposal({ ...strongProposal(), coverLetter: "Hi", bid: 0, answers: ["", ""] }, LAWN, goodProfile());
    expect(r.errors.length).toBe(3);
  });
  it("sanitizing keeps only the learner's own portfolio and one answer per question", () => {
    const s = sanitizeProposal({ ...strongProposal(), portfolioIds: ["p1", "someone-else"], answers: ["a", "b", "c"] }, 2, ["p1", "p2"]);
    expect(s.portfolioIds).toEqual(["p1"]);
    expect(s.answers).toEqual(["a", "b"]);
  });
});

describe("simulated outcome", () => {
  const rate = (prop: ReturnType<typeof strongProposal>, prof = goodProfile()) => {
    const rep = checkProposal(prop, LAWN, prof);
    const q = checkProfile(prof).quality;
    const kinds = Array.from({ length: 400 }, (_, i) => decideOutcome(`seed-${i}`, LAWN, rep, prof, q).kind);
    return { pos: kinds.filter((k) => k === "interested" || k === "shortlisted").length / 400, rej: kinds.filter((k) => k === "rejected").length / 400 };
  };
  it("is deterministic for the same proposal", () => {
    const rep = checkProposal(strongProposal(), LAWN, goodProfile());
    const a = decideOutcome("x", LAWN, rep, goodProfile(), 90);
    expect(decideOutcome("x", LAWN, rep, goodProfile(), 90)).toEqual(a);
    expect(a.revealSeconds).toBeGreaterThanOrEqual(20);
    expect(a.revealSeconds).toBeLessThan(60);
  });
  it("better proposals win more often, but even strong ones lose sometimes", () => {
    const s = rate(strongProposal());
    const m = rate(midProposal());
    const w = rate(weakProposal(), thinProfile());
    expect(s.pos).toBeGreaterThan(m.pos);
    expect(m.pos).toBeGreaterThan(w.pos);
    expect(s.rej).toBeGreaterThan(0.15);
    expect(w.rej).toBeGreaterThan(0.75);
  });
});

describe("Sathi context and job fit", () => {
  it("includes the learner's own work and hides an unrevealed outcome", () => {
    const ctx = freelanceMentorContext({ page: "proposal", profile: goodProfile(), job: LAWN, proposal: strongProposal(), submitted: { outcome: null, revealed: false } });
    expect(ctx).toContain(goodProfile().title);
    expect(ctx).toContain(LAWN.title);
    expect(ctx).toContain("Zarnish Studio");
    expect(ctx).toContain("SUBMITTED PROPOSAL");
    expect(ctx).toContain("has not replied yet");
    expect(ctx.length).toBeLessThanOrEqual(9500);
    const gctx = freelanceMentorContext({ page: "gig", profile: goodProfile(), gig: goodGig() });
    expect(gctx).toContain("GIG BEING EDITED");
    expect(gctx).toContain("Complete Feed");
  });
  it("ranks jobs in the learner's niche above others", () => {
    const prof = goodProfile();
    const inNiche = jobFit(LAWN, prof).score;
    const other = jobFit(getJob("financial-model-solar-startup")!, prof).score;
    expect(inNiche).toBeGreaterThan(other);
    expect(jobFit(LAWN, null).score).toBe(0);
  });
});
