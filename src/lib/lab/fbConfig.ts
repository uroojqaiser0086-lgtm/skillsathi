// Facebook Ads campaign: defaults, cleaning of untrusted input, dates and validation.
// Shared by the browser (live checks) and the server (before simulating and saving).
import {
  AGE_MAX,
  AGE_MIN,
  BEHAVIOURS,
  CITIES,
  CTAS,
  DESTINATIONS,
  INTERESTS,
  LANGUAGES,
  MAX_DAYS,
  MAX_TOTAL_BUDGET,
  MIN_DAILY_BUDGET,
  OBJECTIVES,
  PLACEMENTS,
  type Bi,
  type Cta,
  type Destination,
  type FbCampaignConfig,
  type LabBusiness,
  type LabChallenge,
  type Objective,
  type Placement,
} from "@content/lab";

export const LIMITS = { name: 80, primaryText: 1000, headline: 120, description: 120, url: 300 } as const;
export const ALL_PLACEMENTS: Placement[] = PLACEMENTS.map((p) => p.id);

export type Level = "campaign" | "adset" | "ad";
export type Issue = { level: Level; field: string; severity: "error" | "warning"; message: Bi };

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function addDaysIso(date: string, days: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

/** Inclusive number of days between two YYYY-MM-DD dates; 0 if invalid. */
export function daysBetween(start: string, end: string): number {
  const a = Date.parse(start + "T12:00:00Z");
  const b = Date.parse(end + "T12:00:00Z");
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000) + 1;
}

export function totalBudget(c: FbCampaignConfig): number {
  const days = Math.max(0, daysBetween(c.adSet.startDate, c.adSet.endDate));
  return c.adSet.budgetType === "daily" ? c.adSet.budget * days : c.adSet.budget;
}

export function emptyConfig(business: LabBusiness, today: string): FbCampaignConfig {
  const start = addDaysIso(today, 1);
  return {
    businessSlug: business.slug,
    campaign: { name: `${business.name} campaign`, objective: null },
    adSet: {
      name: "Ad set 1",
      destination: null,
      locations: [],
      ageMin: AGE_MIN,
      ageMax: AGE_MAX,
      gender: "all",
      interests: [],
      behaviours: [],
      languages: [],
      budgetType: "daily",
      budget: 1000,
      startDate: start,
      endDate: addDaysIso(start, 6),
      placementMode: "advantage",
      placements: [...ALL_PLACEMENTS],
    },
    ad: { name: "Ad 1", creativeId: null, primaryText: "", headline: "", description: "", cta: null, url: "" },
  };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T extends string>(v: unknown, ok: readonly T[]): T | null => (typeof v === "string" && (ok as readonly string[]).includes(v) ? (v as T) : null);
const ids = (v: unknown, ok: string[], max = 20) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok.includes(x)))].slice(0, max) : []);
const int = (v: unknown, lo: number, hi: number, d: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
};
const date = (v: unknown, d: string) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v + "T12:00:00Z")) ? v : d);

/** Turns untrusted JSON into a well-formed config (unknown values dropped, numbers clamped). */
export function sanitizeConfig(raw: unknown, business: LabBusiness, today: string): FbCampaignConfig {
  const base = emptyConfig(business, today);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, Record<string, unknown>>;
  const c = r.campaign ?? {};
  const s = r.adSet ?? {};
  const a = r.ad ?? {};
  const locations = ids(s.locations, CITIES.map((x) => x.id), 12);
  return {
    businessSlug: business.slug,
    campaign: { name: str(c.name, LIMITS.name), objective: oneOf<Objective>(c.objective, OBJECTIVES.map((o) => o.id)) },
    adSet: {
      name: str(s.name, LIMITS.name),
      destination: oneOf<Destination>(s.destination, DESTINATIONS.map((d) => d.id)),
      locations: locations.includes("pk") ? ["pk"] : locations,
      ageMin: int(s.ageMin, AGE_MIN, AGE_MAX, AGE_MIN),
      ageMax: int(s.ageMax, AGE_MIN, AGE_MAX, AGE_MAX),
      gender: oneOf(s.gender, ["all", "men", "women"] as const) ?? "all",
      interests: ids(s.interests, INTERESTS.map((x) => x.id)),
      behaviours: ids(s.behaviours, BEHAVIOURS.map((x) => x.id)),
      languages: ids(s.languages, LANGUAGES.map((x) => x.id)),
      budgetType: s.budgetType === "lifetime" ? "lifetime" : "daily",
      budget: int(s.budget, 0, MAX_TOTAL_BUDGET * 2, base.adSet.budget),
      startDate: date(s.startDate, base.adSet.startDate),
      endDate: date(s.endDate, base.adSet.endDate),
      placementMode: s.placementMode === "manual" ? "manual" : "advantage",
      placements: s.placementMode === "manual" ? (ids(s.placements, ALL_PLACEMENTS) as Placement[]) : [...ALL_PLACEMENTS],
    },
    ad: {
      name: str(a.name, LIMITS.name),
      creativeId: typeof a.creativeId === "string" && business.creatives.some((x) => x.id === a.creativeId) ? a.creativeId : null,
      primaryText: str(a.primaryText, LIMITS.primaryText),
      headline: str(a.headline, LIMITS.headline),
      description: str(a.description, LIMITS.description),
      cta: oneOf<Cta>(a.cta, CTAS.map((x) => x.id)),
      url: str(a.url, LIMITS.url).trim(),
    },
  };
}

const E = (level: Level, field: string, en: string, ur: string): Issue => ({ level, field, severity: "error", message: { en, ur } });
const W = (level: Level, field: string, en: string, ur: string): Issue => ({ level, field, severity: "warning", message: { en, ur } });

/** Destinations this business offers for this objective. */
export function destinationsFor(business: LabBusiness, objective: Objective | null): Destination[] {
  if (!objective) return [];
  const offered = business.landing.map((l) => l.destination);
  return DESTINATIONS.filter((d) => d.objectives.includes(objective) && offered.includes(d.id)).map((d) => d.id);
}

/** Errors stop the launch, as in Ads Manager. Warnings are advice. */
export function validateConfig(c: FbCampaignConfig, business: LabBusiness, challenge?: LabChallenge | null): Issue[] {
  const out: Issue[] = [];
  // campaign
  if (!c.campaign.name.trim()) out.push(E("campaign", "name", "Give your campaign a name.", "Campaign ka naam likhein."));
  if (!c.campaign.objective) out.push(E("campaign", "objective", "Choose a campaign objective.", "Campaign objective chunein."));
  // ad set
  const s = c.adSet;
  if (!s.name.trim()) out.push(E("adset", "name", "Give your ad set a name.", "Ad set ka naam likhein."));
  if (c.campaign.objective && !s.destination) out.push(E("adset", "destination", "Choose where people go (conversion location).", "Chunein log kahan jayenge (conversion location)."));
  if (c.campaign.objective && s.destination && !destinationsFor(business, c.campaign.objective).includes(s.destination))
    out.push(E("adset", "destination", "This business can't use that destination with this objective.", "Yeh business is objective ke saath yeh destination use nahi kar sakta."));
  if (s.locations.length === 0) out.push(E("adset", "locations", "Add at least one location.", "Kam az kam ek location shamil karein."));
  if (s.ageMin > s.ageMax) out.push(E("adset", "age", "Minimum age must be below maximum age.", "Kam se kam umar zyada se zyada umar se kam honi chahiye."));
  const days = daysBetween(s.startDate, s.endDate);
  if (days < 1) out.push(E("adset", "dates", "End date must be on or after the start date.", "End date start date ke din ya baad honi chahiye."));
  if (days > MAX_DAYS) out.push(E("adset", "dates", `Keep the campaign to ${MAX_DAYS} days or less in this simulation.`, `Is simulation mein campaign ${MAX_DAYS} din ya kam rakhein.`));
  const total = totalBudget(c);
  const daily = days > 0 ? total / days : 0;
  if (daily < MIN_DAILY_BUDGET)
    out.push(E("adset", "budget", `The budget must be at least PKR ${MIN_DAILY_BUDGET} per day.`, `Budget kam az kam PKR ${MIN_DAILY_BUDGET} rozana hona chahiye.`));
  if (total > MAX_TOTAL_BUDGET) out.push(E("adset", "budget", `Total budget can't be more than PKR ${MAX_TOTAL_BUDGET.toLocaleString("en-PK")}.`, `Kul budget PKR ${MAX_TOTAL_BUDGET.toLocaleString("en-PK")} se zyada nahi ho sakta.`));
  if (challenge?.maxTotalBudget && total > challenge.maxTotalBudget)
    out.push(
      E(
        "adset",
        "budget",
        `This challenge allows PKR ${challenge.maxTotalBudget.toLocaleString("en-PK")} in total. Yours is PKR ${Math.round(total).toLocaleString("en-PK")}.`,
        `Is challenge mein kul PKR ${challenge.maxTotalBudget.toLocaleString("en-PK")} ki ijazat hai. Aap ka PKR ${Math.round(total).toLocaleString("en-PK")} hai.`,
      ),
    );
  if (s.placementMode === "manual" && s.placements.length === 0) out.push(E("adset", "placements", "Pick at least one placement.", "Kam az kam ek placement chunein."));
  // ad
  const a = c.ad;
  if (!a.name.trim()) out.push(E("ad", "name", "Give your ad a name.", "Ad ka naam likhein."));
  if (!a.creativeId) out.push(E("ad", "creative", "Choose an image or video for your ad.", "Ad ke liye image ya video chunein."));
  if (!a.primaryText.trim()) out.push(E("ad", "primaryText", "Write the primary text.", "Primary text likhein."));
  if (!a.headline.trim()) out.push(E("ad", "headline", "Write a headline.", "Headline likhein."));
  if (!a.cta) out.push(E("ad", "cta", "Choose a call-to-action button.", "Call-to-action button chunein."));
  if (s.destination && s.destination !== "instant_form") {
    if (!/^https:\/\/[^\s]+\.[^\s]+$/.test(a.url)) out.push(E("ad", "url", "Add a destination link starting with https://", "https:// se shuru hone wala destination link likhein."));
    else if (!business.landing.some((l) => l.url === a.url))
      out.push(W("ad", "url", "This link isn't one of the business's pages. A wrong link wastes clicks.", "Yeh link business ke pages mein se nahi. Ghalat link clicks zaya karta hai."));
  }
  return out;
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.severity === "error");
