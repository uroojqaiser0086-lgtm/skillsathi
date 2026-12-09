// Freelancing Lab content types (Fiverr and Upwork simulation).
// Everything here is fictional: clients, companies, jobs and numbers are invented for practice.
// Jobs and categories are plain data, so new ones can be added without touching UI code.
// Later Lab features (client chat, interviews, negotiation, projects, earnings, reviews,
// challenges) build on the same ids: a job slug, a gig id, a proposal id.
import type { Bi } from "../types";

export type { Bi };

export type ExperienceLevel = "entry" | "intermediate" | "expert";
export type LearnerLevel = "beginner" | "intermediate" | "advanced";
export type JobType = "fixed" | "hourly";
export type JobDuration = "lt1" | "1to3" | "3to6" | "gt6";
export type WeeklyHours = "lt30" | "gt30";
export type ProposalBand = "lt5" | "5to10" | "10to15" | "15to20" | "20to50" | "50plus";

export type FlSubcategory = {
  id: string;
  name: Bi;
  /** Search words that show a gig or proposal is about this service. */
  keywords: string[];
  /** Typical Basic and Premium price on the platforms, in USD, for guidance. */
  priceGuide: { basic: [number, number]; premium: [number, number] };
  /** Deliverables a package can include (learners can add their own too). */
  features: string[];
  tagIdeas: string[];
};

export type FlCategory = {
  id: string;
  name: Bi;
  icon: string; // lucide icon name, mapped in the UI
  skills: string[];
  subcategories: FlSubcategory[];
};

export type FlClient = {
  name: string; // person posting
  company: string;
  industry: string;
  city: string;
  country: string;
  countryCode: string; // ISO-2, for the small flag badge
  localTime: string; // e.g. "GMT+5"
  memberSince: number; // year
  jobsPosted: number;
  hireRate: number; // percent
  openJobs: number;
  totalSpent: number; // USD
  hires: number;
  avgHourly: number | null;
  rating: number | null; // 0 to 5, null when no reviews yet
  reviews: number;
  paymentVerified: boolean;
  size: string;
  about: string;
};

/** A requirement a strong proposal should speak to. `terms` are matched in the cover letter. */
export type FlMustAddress = { id: string; label: Bi; terms: string[] };

export type FlJob = {
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  postedHoursAgo: number;
  type: JobType;
  /** fixed: [amount, amount]; hourly: [min, max] per hour. */
  budget: [number, number];
  duration: JobDuration;
  weeklyHours?: WeeklyHours;
  experience: ExperienceLevel;
  /** How hard this job is to win for a student, used by filters and the outcome model. */
  learnerLevel: LearnerLevel;
  skills: string[];
  description: string[]; // paragraphs
  deliverables: string[];
  niceToHave: string[];
  screening: string[];
  proposals: ProposalBand;
  interviewing: number;
  invitesSent: number;
  lastViewedHoursAgo: number;
  client: FlClient;
  /** Words that show a proposal is about this job. */
  keywords: string[];
  mustAddress: FlMustAddress[];
  /** What the client asks if they need more information (simulated reply). */
  followUp: string;
  /** What the client says if interested (simulated reply). */
  interested: string;
  /** Reason given when the client hires someone else (simulated). */
  rejectReason: string;
};

export type FlArtKind =
  | "social-grid"
  | "logo-set"
  | "flyer"
  | "menu"
  | "excel-dashboard"
  | "spreadsheet"
  | "website"
  | "article"
  | "ad-creative"
  | "va-inbox"
  | "reel"
  | "brand-kit"
  | "slides"
  | "translation"
  | "seo-report"
  | "store";

/** A sample image learners can use in a gig gallery or a portfolio project. Drawn in SVG. */
export type FlArt = {
  id: string;
  kind: FlArtKind;
  title: string;
  brand: string;
  category: string;
  palette: [string, string, string]; // background, main, accent
};

export type FlAvatar = { id: string; skin: string; hair: string; style: "short" | "long" | "hijab" | "cap" | "curly" | "bun"; shirt: string; bg: string };
