// Facebook Ads Manager simulation engine. Pure functions: the same campaign gives the same
// results in the browser and on the server (the server's numbers are the ones saved).
//
// How the numbers are linked (all SIMULATED, not real Meta data):
//   spend        = total budget (less if the audience is too small to deliver it)
//   impressions  = spend / CPM x 1000
//   reach        = audience x (1 - e^(-impressions / audience))      people saturate
//   frequency    = impressions / reach
//   link clicks  = impressions x CTR        CTR depends on audience fit, creative, copy, button, fatigue
//   conversions  = link clicks x conversion rate   depends on audience, destination, offer, objective
//   CPC = spend / clicks,  CPA = spend / conversions,  ROAS = revenue / spend
import {
  AGE_BANDS,
  BEHAVIOURS,
  CITIES,
  CTA_FIT,
  GENDER_SHARE,
  INTERESTS,
  LANGUAGES,
  OBJECTIVES,
  PLACEMENTS,
  type Bi,
  type FbCampaignConfig,
  type GoalMetric,
  type LabBusiness,
  type LabChallenge,
  type Objective,
  type Placement,
} from "@content/lab";
import { checkCopy } from "./copyCheck";
import { daysBetween, totalBudget } from "./fbConfig";
import { hash32, jitter, rng } from "./random";

export const SIM_VERSION = "fb-sim-1";

export type Factors = {
  objective: number;
  audience: number;
  creative: number;
  copy: number;
  budget: number;
  destination: number;
  cta: number;
  placements: number;
};

export type SimResult = {
  version: string;
  days: number;
  totalBudget: number;
  spend: number;
  underDelivered: boolean;
  audienceSize: number;
  cpm: number;
  impressions: number;
  reach: number;
  /** People reached who are in the business's market: right cities, ages and gender. */
  marketReach: number;
  frequency: number;
  clicks: number;
  ctr: number; // percent
  cpc: number;
  conversions: number;
  conversionRate: number; // percent of clicks
  cpa: number | null;
  revenue: number;
  roas: number;
  engagements: number;
  resultName: Bi;
  results: number;
  costPerResult: number | null;
  factors: Factors;
  quality: number; // 0 to 100
  daily: { day: number; spend: number; impressions: number; clicks: number; conversions: number }[];
  byPlacement: { placement: Placement; spend: number; impressions: number; clicks: number; ctr: number }[];
};

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const r0 = (v: number) => Math.round(v);
const r2 = (v: number) => Math.round(v * 100) / 100;

// ---------------------------------------------------------------- audience

function cityUsers(ids: string[]): number {
  if (ids.includes("pk")) return CITIES.find((c) => c.id === "pk")!.users;
  return ids.reduce((n, id) => n + (CITIES.find((c) => c.id === id)?.users ?? 0), 0);
}

/** Share of users whose age falls in [min, max], from the age bands. */
export function ageShare(min: number, max: number): number {
  let s = 0;
  for (const b of AGE_BANDS) {
    const lo = Math.max(min, b.from);
    const hi = Math.min(max, b.to);
    if (hi >= lo) s += (b.share * (hi - lo + 1)) / (b.to - b.from + 1);
  }
  return s;
}

/** People who match any of the picked items (Ads Manager treats a list as OR). */
const unionShare = (picked: string[], list: { id: string; share: number }[]) =>
  picked.length === 0 ? 1 : 1 - picked.reduce((p, id) => p * (1 - (list.find((x) => x.id === id)?.share ?? 0)), 1);

/** Estimated audience size (simulated). */
export function audienceSize(c: FbCampaignConfig): number {
  const s = c.adSet;
  const n =
    cityUsers(s.locations) *
    ageShare(s.ageMin, s.ageMax) *
    GENDER_SHARE[s.gender] *
    unionShare(s.interests, INTERESTS) *
    unionShare(s.behaviours, BEHAVIOURS) *
    unionShare(s.languages, LANGUAGES);
  return Math.max(0, Math.round(n));
}

export type Breadth = "too_narrow" | "narrow" | "good" | "broad";
export function breadth(size: number): Breadth {
  if (size < 30_000) return "too_narrow";
  if (size < 150_000) return "narrow";
  if (size <= 6_000_000) return "good";
  return "broad";
}

function locationFit(selected: string[], ideal: string[]): number {
  if (selected.length === 0) return 0;
  if (ideal.includes("pk")) {
    // A national brand: any city is relevant; covering more of the country helps a little.
    const cover = Math.min(1, cityUsers(selected) / cityUsers(["pk"]));
    return 0.75 + 0.25 * Math.sqrt(cover);
  }
  const sel = selected.includes("pk") ? CITIES.filter((c) => c.id !== "pk").map((c) => c.id) : selected;
  const selUsers = selected.includes("pk") ? cityUsers(["pk"]) : cityUsers(sel);
  const inIdeal = cityUsers(sel.filter((id) => ideal.includes(id)));
  const precision = selUsers ? inIdeal / selUsers : 0;
  const coverage = inIdeal / cityUsers(ideal);
  return 0.65 * precision + 0.35 * Math.sqrt(coverage);
}

function listFit(selected: string[], ideal: string[], none: number): number {
  if (selected.length === 0) return none;
  if (ideal.length === 0) return 0.7; // business needs no special targeting: extra filters only narrow it
  const rel = selected.filter((x) => ideal.includes(x)).length;
  if (rel === 0) return 0.15;
  return 0.45 + 0.55 * (rel / selected.length);
}

/** Share of the people reached who are in the business's market (right cities, ages, gender). */
export function marketShare(c: FbCampaignConfig, b: LabBusiness): number {
  const s = c.adSet;
  const i = b.ideal;
  let loc = 1;
  if (!i.cities.includes("pk")) {
    const sel = s.locations.includes("pk") ? CITIES.filter((x) => x.id !== "pk").map((x) => x.id) : s.locations;
    const all = s.locations.includes("pk") ? cityUsers(["pk"]) : cityUsers(sel);
    loc = all ? cityUsers(sel.filter((id) => i.cities.includes(id))) / all : 0;
  }
  const lo = Math.max(s.ageMin, i.ageMin);
  const hi = Math.min(s.ageMax, i.ageMax);
  const age = hi >= lo ? ageShare(lo, hi) / Math.max(1e-9, ageShare(s.ageMin, s.ageMax)) : 0;
  const gender = i.gender === "all" || s.gender === i.gender ? 1 : s.gender === "all" ? GENDER_SHARE[i.gender] : 0;
  return clamp(loc * age * gender);
}

export function audienceFit(c: FbCampaignConfig, b: LabBusiness): number {
  const s = c.adSet;
  const i = b.ideal;
  const loc = locationFit(s.locations, i.cities);
  const inter = Math.max(0, Math.min(s.ageMax, i.ageMax) - Math.max(s.ageMin, i.ageMin) + 1);
  const union = Math.max(s.ageMax, i.ageMax) - Math.min(s.ageMin, i.ageMin) + 1;
  const age = union > 0 ? inter / union : 0;
  const gender =
    i.gender === s.gender ? 1 : i.gender === "all" ? 0.6 : s.gender === "all" ? (i.gender === "men" ? 0.8 : 0.5) : 0.1;
  const interests = listFit(s.interests, i.interests, 0.55);
  const behaviours = listFit(s.behaviours, i.behaviours, 0.65);
  return clamp(0.3 * loc + 0.2 * age + 0.15 * gender + 0.25 * interests + 0.1 * behaviours);
}

// ---------------------------------------------------------------- other factors

const OBJ_FIT: Record<Objective, Record<Objective, number>> = {
  // [what the business needs][what the learner chose]
  sales: { sales: 1, traffic: 0.6, leads: 0.45, engagement: 0.45, awareness: 0.3 },
  leads: { leads: 1, traffic: 0.6, sales: 0.5, engagement: 0.4, awareness: 0.3 },
  awareness: { awareness: 1, traffic: 0.8, engagement: 0.7, sales: 0.5, leads: 0.4 },
  traffic: { traffic: 1, sales: 0.8, awareness: 0.6, engagement: 0.6, leads: 0.5 },
  engagement: { engagement: 1, traffic: 0.7, awareness: 0.6, sales: 0.6, leads: 0.5 },
};

export function objectiveFit(o: Objective | null, b: LabBusiness): number {
  if (!o) return 0;
  return Math.max(...b.bestObjectives.map((best) => OBJ_FIT[best][o]));
}

/** Share of impressions each chosen placement gets. */
export function placementShares(c: FbCampaignConfig): { placement: Placement; share: number }[] {
  const chosen = PLACEMENTS.filter((p) => c.adSet.placements.includes(p.id));
  const young = c.adSet.ageMax <= 34;
  const w = chosen.map((p) => p.weight * (young && p.id.startsWith("ig") ? 1.25 : 1));
  const total = w.reduce((a, x) => a + x, 0) || 1;
  return chosen.map((p, i) => ({ placement: p.id, share: w[i] / total }));
}

function creativeFit(c: FbCampaignConfig, b: LabBusiness): number {
  const cr = b.creatives.find((x) => x.id === c.ad.creativeId);
  if (!cr) return 0;
  const auto = c.adSet.placementMode === "advantage";
  const shape = placementShares(c).reduce((sum, { placement, share }) => {
    const vertical = PLACEMENTS.find((p) => p.id === placement)!.vertical;
    let fit = 1;
    if (vertical && cr.shape === "square") fit = auto ? 0.88 : 0.75;
    if (!vertical && cr.shape === "vertical") fit = auto ? 0.9 : 0.8;
    return sum + share * fit;
  }, 0);
  return clamp(cr.quality * shape);
}

function destinationFit(c: FbCampaignConfig, b: LabBusiness): number {
  const o = c.campaign.objective;
  const d = c.adSet.destination;
  if (!o) return 0;
  if (o === "awareness") return 1;
  if (!d) return 0.3;
  let fit: number;
  if (d === b.landing[0].destination) fit = 1;
  else if (o === "leads") fit = d === "instant_form" ? 1 : d === "website" ? 0.85 : 0.75;
  else if (o === "sales") fit = d === "website" ? 1 : d === "whatsapp" ? 0.85 : 0.6;
  else if (o === "engagement") fit = d === "whatsapp" || d === "page" ? 1 : 0.8;
  else fit = d === "website" ? 1 : 0.85;
  const linkNeeded = d !== "instant_form";
  if (linkNeeded && !b.landing.some((l) => l.url === c.ad.url)) fit *= 0.6; // wrong or broken link
  return fit;
}

function ctaFit(c: FbCampaignConfig): number {
  if (!c.ad.cta || !c.campaign.objective) return 0.6;
  const f = CTA_FIT[c.ad.cta];
  const a = f.objectives.includes(c.campaign.objective);
  const d = !c.adSet.destination || f.destinations.includes(c.adSet.destination);
  return a && d ? 1 : a || d ? 0.85 : 0.65;
}

function budgetFit(days: number, daily: number): number {
  const perDay = daily < 500 ? 0.6 : daily < 1000 ? 0.8 : 1;
  const length = days < 3 ? 0.75 : days < 5 ? 0.9 : 1;
  return perDay * length;
}

function placementsFit(c: FbCampaignConfig, b: LabBusiness): number {
  if (c.adSet.placementMode === "advantage") return 1;
  const n = c.adSet.placements.length;
  if (n === 0) return 0;
  const cr = b.creatives.find((x) => x.id === c.ad.creativeId);
  const vertical = PLACEMENTS.filter((p) => c.adSet.placements.includes(p.id) && p.vertical).length;
  const matches = cr ? (cr.shape === "vertical" ? vertical / n : (n - vertical) / n) : 0.5;
  const spread = n === 1 ? 0.75 : n === 2 ? 0.9 : 1;
  return clamp(spread * (0.7 + 0.3 * matches));
}

// ---------------------------------------------------------------- simulation

const BASE_CTR: Record<Objective, number> = { awareness: 0.005, engagement: 0.006, traffic: 0.015, leads: 0.012, sales: 0.011 };
const CPM_MULT: Record<Objective, number> = { awareness: 0.7, engagement: 0.85, traffic: 1, leads: 1.2, sales: 1.35 };
const CVR_MULT: Record<Objective, number> = { sales: 1, leads: 1, traffic: 0.6, engagement: 0.45, awareness: 0.3 };
const ENGAGE_RATE: Record<Objective, number> = { engagement: 0.05, awareness: 0.015, traffic: 0.02, leads: 0.015, sales: 0.015 };

export function simulate(c: FbCampaignConfig, b: LabBusiness): SimResult {
  const next = rng(hash32(SIM_VERSION + JSON.stringify(c)));
  const days = Math.max(1, daysBetween(c.adSet.startDate, c.adSet.endDate));
  const budget = totalBudget(c);
  const daily = budget / days;
  const objective = c.campaign.objective ?? "awareness";
  const size = Math.max(1, audienceSize(c));
  const copy = checkCopy(c, b);

  const factors: Factors = {
    objective: objectiveFit(c.campaign.objective, b),
    audience: audienceFit(c, b),
    creative: creativeFit(c, b),
    copy: copy.score,
    budget: budgetFit(days, daily),
    destination: destinationFit(c, b),
    cta: ctaFit(c),
    placements: placementsFit(c, b),
  };

  // Cost per 1,000 impressions
  const shares = placementShares(c);
  const placementCpm = shares.reduce((s, { placement, share }) => s + share * PLACEMENTS.find((p) => p.id === placement)!.cpm, 0) || 1;
  const narrowCpm = size < 50_000 ? 1.5 : size < 200_000 ? 1.25 : size < 1_000_000 ? 1.08 : 1;
  const cpm = b.baseCpm * CPM_MULT[objective] * narrowCpm * placementCpm * (c.adSet.placementMode === "advantage" ? 0.93 : 1) * jitter(next, 0.05);

  // Delivery: at most about 2.5 views per person per day
  let impressions = (budget / cpm) * 1000;
  const maxImpr = size * days * 2.5;
  const underDelivered = impressions > maxImpr;
  if (underDelivered) impressions = maxImpr;
  const spend = (impressions * cpm) / 1000;

  const reach = Math.min(size, size * (1 - Math.exp(-impressions / size)));
  const frequency = reach > 0 ? impressions / reach : 0;
  const fatigue = frequency > 3 ? 1 / (1 + 0.15 * (frequency - 3)) : 1;
  const learn = 0.8 + 0.2 * factors.budget;

  const ctr = clamp(
    BASE_CTR[objective] *
      (0.3 + 0.9 * factors.audience) *
      (0.3 + 0.9 * factors.creative) *
      (0.55 + 0.6 * factors.copy) *
      Math.sqrt(factors.cta) *
      (0.85 + 0.15 * factors.placements) *
      fatigue *
      learn *
      jitter(next, 0.06),
    0.0005,
    0.06,
  );
  const clicks = impressions * ctr;

  const formBoost = objective === "leads" && c.adSet.destination === "instant_form" ? 1.5 : 1;
  const cvr = clamp(
    b.baseCvr *
      (0.25 + 0.9 * factors.audience) *
      factors.destination *
      (copy.offerClear ? 1.1 : 0.9) *
      CVR_MULT[objective] *
      formBoost *
      (0.6 + 0.4 * factors.objective) *
      learn *
      jitter(next, 0.08),
    0,
    0.5,
  );
  const conversions = Math.round(clicks * cvr);
  const value = b.conversionKind === "purchase" ? b.aov : b.leadValue;
  const revenue = conversions * value;
  const engagements = impressions * ENGAGE_RATE[objective] * (0.4 + 0.8 * factors.creative) * (0.5 + 0.5 * factors.audience);

  // What Ads Manager would call the "result" for this objective
  const resultName =
    objective === "sales" || objective === "leads" ? b.conversionName : OBJECTIVES.find((o) => o.id === objective)!.result;
  const results = objective === "awareness" ? reach : objective === "traffic" ? clicks : objective === "engagement" ? engagements : conversions;

  // Campaign quality: a weighted geometric mean, so one weak decision pulls the score down,
  // then curved so only well-built campaigns score in the 80s and 90s.
  const W: [keyof Factors, number][] = [
    ["objective", 0.2],
    ["audience", 0.25],
    ["creative", 0.15],
    ["copy", 0.15],
    ["budget", 0.08],
    ["destination", 0.07],
    ["cta", 0.05],
    ["placements", 0.05],
  ];
  const geo = W.reduce((p, [k, w]) => p * Math.pow(Math.max(0.01, factors[k]), w), 1);
  const quality = Math.round(100 * Math.pow(geo, 1.8));

  // Day by day: the first two days are slower while delivery "learns"
  const ramp = Array.from({ length: days }, (_, d) => (d === 0 ? 0.7 : d === 1 ? 0.9 : 1) * jitter(next, 0.1));
  const rampSum = ramp.reduce((a, x) => a + x, 0);
  let convLeft = conversions;
  const daily_ = ramp.map((w, d) => {
    const share = w / rampSum;
    const conv = d === days - 1 ? convLeft : Math.min(convLeft, Math.round(conversions * share));
    convLeft -= conv;
    return { day: d + 1, spend: r0(spend * share), impressions: r0(impressions * share), clicks: r0(clicks * share), conversions: conv };
  });

  const byPlacement = shares.map(({ placement, share }) => {
    const vertical = PLACEMENTS.find((p) => p.id === placement)!.vertical;
    const cr = b.creatives.find((x) => x.id === c.ad.creativeId);
    const shapeOk = !cr || (cr.shape === "vertical") === vertical;
    const pCtr = ctr * (shapeOk ? 1.12 : 0.8);
    const imp = impressions * share;
    return { placement, spend: r0(spend * share), impressions: r0(imp), clicks: r0(imp * pCtr), ctr: r2(pCtr * 100) };
  });

  // Shown metrics are worked out from the rounded figures on screen, so learners can check
  // them by hand (CPC = spend / clicks, and so on).
  const spendR = r0(spend);
  const imprR = r0(impressions);
  const reachR = r0(reach);
  const clicksR = r0(clicks);
  const resultsR = r0(results);
  return {
    version: SIM_VERSION,
    days,
    totalBudget: r0(budget),
    spend: spendR,
    underDelivered,
    audienceSize: size,
    cpm: imprR > 0 ? r2((spendR / imprR) * 1000) : 0,
    impressions: imprR,
    reach: reachR,
    marketReach: r0(reachR * marketShare(c, b)),
    frequency: reachR > 0 ? r2(imprR / reachR) : 0,
    clicks: clicksR,
    ctr: imprR > 0 ? r2((clicksR / imprR) * 100) : 0,
    cpc: clicksR > 0 ? r2(spendR / clicksR) : 0,
    conversions,
    conversionRate: clicksR > 0 ? r2((conversions / clicksR) * 100) : 0,
    cpa: conversions > 0 ? r2(spendR / conversions) : null,
    revenue: r0(revenue),
    roas: spendR > 0 ? r2(revenue / spendR) : 0,
    engagements: r0(engagements),
    resultName,
    results: resultsR,
    costPerResult: resultsR > 0 ? r2(spendR / resultsR) : null,
    factors,
    quality,
    daily: daily_,
    byPlacement,
  };
}

// ---------------------------------------------------------------- goals and XP

export function metricValue(r: SimResult, m: GoalMetric): number | null {
  switch (m) {
    case "quality":
      return r.quality;
    case "reach":
      return r.marketReach;
    case "conversions":
      return r.conversions;
    case "roas":
      return r.roas;
    case "cpa":
      return r.cpa;
    case "clicks":
      return r.clicks;
  }
}

export type GoalCheck = { label: Bi; met: boolean; actual: number | null; target: number; op: ">=" | "<=" };

export function checkGoals(r: SimResult, ch: LabChallenge | null | undefined): { goals: GoalCheck[]; allMet: boolean } {
  const goals = (ch?.goals ?? []).map((g) => {
    const actual = metricValue(r, g.metric);
    const met = actual !== null && (g.op === ">=" ? actual >= g.value : actual <= g.value);
    return { label: g.label, met, actual, target: g.value, op: g.op };
  });
  return { goals, allMet: goals.length > 0 && goals.every((g) => g.met) };
}

/** XP this run is worth: full challenge XP when every goal is met, a small amount for trying. */
export function runXp(ch: LabChallenge, allMet: boolean): number {
  if (ch.goals.length === 0) return ch.xp; // free practice: once per business, enforced by the server
  return allMet ? ch.xp : 5;
}

// ---------------------------------------------------------------- live estimate (ad set screen)

/** Rough daily reach range while the learner edits the ad set, like Ads Manager's estimate panel. */
export function estimateDelivery(c: FbCampaignConfig, b: LabBusiness): { size: number; breadth: Breadth; dailyReach: [number, number]; dailyBudget: number } {
  const size = audienceSize(c);
  const days = Math.max(1, daysBetween(c.adSet.startDate, c.adSet.endDate));
  const dailyBudget = totalBudget(c) / days;
  const objective = c.campaign.objective ?? "traffic";
  const narrow = size < 50_000 ? 1.5 : size < 200_000 ? 1.25 : size < 1_000_000 ? 1.08 : 1;
  const cpm = b.baseCpm * CPM_MULT[objective] * narrow * 0.95;
  const impr = (dailyBudget / cpm) * 1000;
  const reach = size > 0 ? size * (1 - Math.exp(-impr / size)) : 0;
  const lo = Math.round((reach * 0.85) / 100) * 100;
  const hi = Math.round((reach * 1.15) / 100) * 100;
  return { size, breadth: breadth(size), dailyReach: [lo, hi], dailyBudget };
}
