// Marketing Lab: Facebook Ads simulation engine, validation, copy checks and goals.
import { describe, expect, it } from "vitest";
import { BUSINESSES, CHALLENGES, getBusiness, getChallenge, challengeUnlocked, type FbCampaignConfig } from "@content/lab";
import { addDaysIso, emptyConfig, sanitizeConfig, totalBudget, validateConfig, hasErrors } from "@/lib/lab/fbConfig";
import { audienceSize, checkGoals, runXp, simulate } from "@/lib/lab/simulate";
import { checkCopy } from "@/lib/lab/copyCheck";
import { analyse } from "@/lib/lab/analyse";

const TODAY = "2026-12-09";

function good(slug: string, budget = 20_000, days = 7): FbCampaignConfig {
  const b = getBusiness(slug)!;
  const c = emptyConfig(b, TODAY);
  const obj = b.bestObjectives[0];
  c.campaign.objective = obj;
  const dest = obj === "awareness" ? "page" : b.landing[0].destination;
  c.adSet.destination = dest;
  c.adSet.locations = [...b.ideal.cities];
  c.adSet.ageMin = b.ideal.ageMin;
  c.adSet.ageMax = b.ideal.ageMax;
  c.adSet.gender = b.ideal.gender;
  c.adSet.interests = b.ideal.interests.slice(0, 3);
  c.adSet.behaviours = b.ideal.behaviours.slice(0, 1);
  c.adSet.budgetType = "lifetime";
  c.adSet.budget = budget;
  c.adSet.endDate = addDaysIso(c.adSet.startDate, days - 1);
  c.ad.creativeId = b.creatives[0].id;
  c.ad.primaryText = `${b.products[0].name.en} for PKR ${b.products[0].price}. ${b.offer.en}. Order now in ${b.ideal.cities[0]}. ${b.keywords.slice(0, 3).join(", ")}`;
  c.ad.headline = `${b.keywords[0]} ${b.keywords[1]}`;
  c.ad.cta = obj === "leads" ? "sign_up" : dest === "whatsapp" ? "send_whatsapp" : obj === "awareness" ? "learn_more" : "shop_now";
  c.ad.url = b.landing.find((l) => l.destination === dest)?.url ?? b.landing[0].url;
  return c;
}

function bad(slug: string, budget = 20_000): FbCampaignConfig {
  const b = getBusiness(slug)!;
  const c = good(slug, budget);
  c.campaign.objective = "engagement";
  c.adSet.destination = "page";
  c.adSet.locations = ["quetta"];
  c.adSet.gender = b.ideal.gender === "women" ? "men" : "women";
  c.adSet.ageMin = 50;
  c.adSet.ageMax = 65;
  c.adSet.interests = ["cricket"];
  c.ad.creativeId = b.creatives[2].id;
  c.ad.primaryText = "BEST DEALS EVER!!!! BUY NOW!!!!";
  c.ad.cta = "contact_us";
  return c;
}

describe("simulation engine", () => {
  it("gives the same result for the same campaign (browser and server agree)", () => {
    const c = good("lawn-and-co");
    expect(simulate(c, getBusiness("lawn-and-co")!)).toEqual(simulate(structuredClone(c), getBusiness("lawn-and-co")!));
  });

  it.each(BUSINESSES.map((b) => b.slug))("keeps the metrics consistent with each other (%s)", (slug) => {
    const b = getBusiness(slug)!;
    for (const c of [good(slug), bad(slug)]) {
      const r = simulate(c, b);
      expect(r.spend).toBeLessThanOrEqual(totalBudget(c) + 1);
      expect(r.reach).toBeLessThanOrEqual(r.impressions);
      expect(r.reach).toBeLessThanOrEqual(r.audienceSize);
      expect(r.marketReach).toBeLessThanOrEqual(r.reach);
      expect(r.frequency).toBeCloseTo(r.impressions / r.reach, 1);
      expect(r.ctr).toBeCloseTo((r.clicks / r.impressions) * 100, 1);
      if (r.clicks > 0) expect(r.cpc).toBeCloseTo(r.spend / r.clicks, 0);
      expect(r.conversions).toBeLessThanOrEqual(r.clicks);
      if (r.conversions > 0) expect(r.cpa!).toBeCloseTo(r.spend / r.conversions, 0);
      expect(r.roas).toBeCloseTo(r.revenue / r.spend, 1);
      expect(r.daily.reduce((a, d) => a + d.conversions, 0)).toBe(r.conversions);
      expect(r.quality).toBeGreaterThanOrEqual(0);
      expect(r.quality).toBeLessThanOrEqual(100);
    }
  });

  it.each(BUSINESSES.map((b) => b.slug))("rewards a well-targeted campaign over a poor one (%s)", (slug) => {
    const b = getBusiness(slug)!;
    const g = simulate(good(slug), b);
    const p = simulate(bad(slug), b);
    expect(g.quality).toBeGreaterThan(p.quality + 30);
    expect(g.ctr).toBeGreaterThan(p.ctr);
    expect(g.conversions).toBeGreaterThan(p.conversions);
  });

  it("counts reach in the wrong city as outside the target market", () => {
    const b = getBusiness("smoky-tikka-house")!;
    const c = good(b.slug);
    c.adSet.locations = ["karachi"];
    expect(simulate(c, b).marketReach).toBe(0);
  });

  it("narrow audiences cost more and tire people out", () => {
    const b = getBusiness("noor-skin")!;
    const broad = good(b.slug, 40_000);
    const narrow = good(b.slug, 40_000);
    narrow.adSet.locations = ["sialkot"];
    narrow.adSet.interests = ["skincare"];
    narrow.adSet.behaviours = ["engaged_shoppers", "frequent_travellers"];
    expect(audienceSize(narrow)).toBeLessThan(audienceSize(broad));
    const rn = simulate(narrow, b);
    const rb = simulate(broad, b);
    expect(rn.cpm).toBeGreaterThan(rb.cpm);
    expect(rn.frequency).toBeGreaterThan(rb.frequency);
  });
});

describe("campaign validation", () => {
  const b = getBusiness("campus-coders")!;
  it("an empty campaign has errors at all three levels", () => {
    const issues = validateConfig(emptyConfig(b, TODAY), b);
    const levels = new Set(issues.filter((i) => i.severity === "error").map((i) => i.level));
    expect(levels).toEqual(new Set(["campaign", "adset", "ad"]));
  });
  it("a complete campaign can launch", () => {
    expect(hasErrors(validateConfig(good(b.slug), b))).toBe(false);
  });
  it("enforces the challenge budget limit", () => {
    const ch = getChallenge("fb-hackathon-leads")!;
    const issues = validateConfig(good(b.slug, 20_000), b, ch);
    expect(issues.some((i) => i.field === "budget" && i.severity === "error")).toBe(true);
  });
  it("refuses a destination the business doesn't offer", () => {
    const c = good("khoya-bakers");
    c.adSet.destination = "website";
    expect(validateConfig(c, getBusiness("khoya-bakers")!).some((i) => i.field === "destination")).toBe(true);
  });
  it("cleans untrusted input: unknown values dropped, numbers clamped, long text cut", () => {
    const c = sanitizeConfig(
      {
        campaign: { name: "x".repeat(500), objective: "hack" },
        adSet: { locations: ["lahore", "mars", "pk"], ageMin: -5, ageMax: 400, interests: ["fashion", "<script>"], budget: "1e12", placements: ["fb_feed"], placementMode: "manual" },
        ad: { creativeId: "nope", cta: "steal" },
      },
      b,
      TODAY,
    );
    expect(c.campaign.name.length).toBe(80);
    expect(c.campaign.objective).toBeNull();
    expect(c.adSet.locations).toEqual(["pk"]);
    expect([c.adSet.ageMin, c.adSet.ageMax]).toEqual([18, 65]);
    expect(c.adSet.interests).toEqual(["fashion"]);
    expect(c.adSet.budget).toBeLessThanOrEqual(1_000_000);
    expect(c.ad.creativeId).toBeNull();
    expect(c.ad.cta).toBeNull();
  });
});

describe("ad copy feedback", () => {
  const b = getBusiness("noor-skin")!;
  it("flags risky medical promises and shouting", () => {
    const c = good(b.slug);
    c.ad.primaryText = "100% CURES ACNE GUARANTEED!!!!!";
    const r = checkCopy(c, b);
    expect(r.score).toBeLessThan(0.4);
    expect(r.tips.some((t) => t.kind === "fix" && /guaranteed|cure/i.test(t.text.en))).toBe(true);
    expect(r.tips.some((t) => /CAPITAL/.test(t.text.en))).toBe(true);
  });
  it("praises clear, relevant copy with an offer", () => {
    const r = checkCopy(good(b.slug), b);
    expect(r.score).toBeGreaterThan(0.7);
    expect(r.offerClear).toBe(true);
  });
  it("every tip is bilingual", () => {
    for (const t of checkCopy(bad(b.slug), b).tips) expect(t.text.en && t.text.ur).toBeTruthy();
  });
});

describe("goals, XP and unlocking", () => {
  it("a well-built campaign meets each beginner challenge; a poor one doesn't", () => {
    for (const ch of CHALLENGES.filter((x) => x.level === "beginner" && x.businessSlug)) {
      const b = getBusiness(ch.businessSlug!)!;
      const budget = ch.maxTotalBudget ?? 10_000;
      expect(checkGoals(simulate(good(b.slug, budget), b), ch).allMet).toBe(true);
      expect(checkGoals(simulate(bad(b.slug, budget), b), ch).allMet).toBe(false);
    }
  });
  it("gives full XP only when every goal is met", () => {
    const ch = getChallenge("fb-lawn-eid-roas")!;
    expect(runXp(ch, true)).toBe(ch.xp);
    expect(runXp(ch, false)).toBe(5);
  });
  it("opens intermediate after 2 beginner goals and advanced after 1 intermediate", () => {
    const inter = getChallenge("fb-lawn-eid-roas")!;
    const adv = getChallenge("fb-sneakers-tight")!;
    expect(challengeUnlocked(inter, new Set(["fb-bakery-first"]))).toBe(false);
    expect(challengeUnlocked(inter, new Set(["fb-bakery-first", "fb-hackathon-leads"]))).toBe(true);
    expect(challengeUnlocked(adv, new Set(["fb-bakery-first", "fb-hackathon-leads"]))).toBe(false);
    expect(challengeUnlocked(adv, new Set(["fb-skincare-cpa"]))).toBe(true);
  });
  it("the analysis always gives next steps in both languages", () => {
    const b = getBusiness("stepup-shoes")!;
    for (const c of [good(b.slug), bad(b.slug)]) {
      const a = analyse(c, b, simulate(c, b));
      expect(a.next.length).toBeGreaterThan(0);
      for (const x of [...a.worked, ...a.didnt, ...a.next]) expect(x.en && x.ur).toBeTruthy();
    }
  });
});
