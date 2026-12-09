// Marketing Lab content types. The Lab is modular: each platform simulation (only
// "facebook-ads" for now) registers itself in content/lab/index.ts, and businesses and
// challenges are plain data, so new ones can be added without touching UI code.
import type { Bi } from "../types";

export type { Bi };

export type LabPlatformId = "facebook-ads";

export type LabPlatform = {
  id: LabPlatformId;
  name: Bi;
  tagline: Bi;
  /** Courses that show this platform in their Marketing Lab tab. */
  courses: string[];
};

// ---------------------------------------------------------------- Facebook Ads Manager

export type Objective = "awareness" | "traffic" | "engagement" | "leads" | "sales";
export type Placement = "fb_feed" | "fb_stories" | "fb_reels" | "ig_feed" | "ig_stories" | "ig_reels";
export type Destination = "website" | "whatsapp" | "instant_form" | "page";
export type Cta = "shop_now" | "order_now" | "learn_more" | "sign_up" | "send_whatsapp" | "book_now" | "get_offer" | "contact_us" | "register";
export type CreativeFormat = "image" | "video" | "carousel";
export type Gender = "all" | "men" | "women";

/** The learner's campaign, exactly what the three Ads Manager levels hold. */
export type FbCampaignConfig = {
  businessSlug: string;
  campaign: { name: string; objective: Objective | null };
  adSet: {
    name: string;
    destination: Destination | null;
    locations: string[]; // city ids, or ["pk"] for all of Pakistan
    ageMin: number;
    ageMax: number;
    gender: Gender;
    interests: string[];
    behaviours: string[];
    languages: string[];
    budgetType: "daily" | "lifetime";
    budget: number; // PKR, per day for daily budgets, total for lifetime budgets
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD, inclusive
    placementMode: "advantage" | "manual";
    placements: Placement[];
  };
  ad: {
    name: string;
    creativeId: string | null;
    primaryText: string;
    headline: string;
    description: string;
    cta: Cta | null;
    url: string;
  };
};

export type Creative = {
  id: string;
  format: CreativeFormat;
  /** Vertical (9:16) creatives suit Stories and Reels; square suits Feeds. */
  shape: "square" | "vertical";
  title: Bi;
  /** Text drawn on the sample image. */
  overlay: string;
  sub: string;
  icon: string;
  palette: [string, string];
  /** 0 to 1. Hidden from the learner; revealed in the analysis. */
  quality: number;
  /** Why this creative works or not, shown after the simulation. */
  note: Bi;
};

export type LandingOption = { destination: Destination; url: string; label: Bi };

export type LabBusiness = {
  slug: string;
  name: string;
  icon: string;
  category: Bi;
  city: Bi;
  about: Bi;
  goal: Bi;
  products: { name: Bi; price: number }[];
  offer: Bi;
  /** Average order value in PKR, used for revenue and ROAS. */
  aov: number;
  /** What one lead or sign-up is worth to the business, PKR (lead businesses). */
  leadValue: number;
  /** What a "conversion" is for this business. */
  conversionName: Bi;
  conversionKind: "purchase" | "lead";
  bestObjectives: Objective[];
  /** Simulated cost per 1,000 impressions in PKR before adjustments. */
  baseCpm: number;
  /** Share of link clicks that convert when everything fits. */
  baseCvr: number;
  ideal: {
    ageMin: number;
    ageMax: number;
    gender: Gender;
    cities: string[]; // ["pk"] = nationwide
    interests: string[];
    behaviours: string[];
    note: Bi;
  };
  /** Lower-case words that make ad copy relevant to this business. */
  keywords: string[];
  /** True if the business only serves its own city or area. */
  local: boolean;
  landing: LandingOption[];
  creatives: Creative[];
};

export type ChallengeLevel = "beginner" | "intermediate" | "advanced";
export type GoalMetric = "quality" | "reach" | "conversions" | "roas" | "cpa" | "clicks";

export type LabChallenge = {
  slug: string;
  platform: LabPlatformId;
  level: ChallengeLevel;
  businessSlug: string | null; // null = learner chooses (free practice)
  title: Bi;
  brief: Bi;
  /** All goals must be met. */
  goals: { metric: GoalMetric; op: ">=" | "<="; value: number; label: Bi }[];
  /** Hard limits checked before launch. */
  maxTotalBudget?: number;
  hints: Bi[];
  xp: number;
};
