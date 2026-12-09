// Freelancing Lab data model: the learner's profile, gigs and proposals.
// The same shapes are used in the browser, the server routes and the database (jsonb).
// sanitize* functions accept anything (a request body) and return a safe, bounded object,
// so the server never stores more than these limits allow.
import { ALL_SKILLS, ART, AVATARS, AVATAR_COLORS, CATEGORIES, LANGUAGES, PK_CITIES, getSubcategory, type ExperienceLevel } from "@content/freelance";

export const LIMITS = {
  name: 60,
  title: 90,
  overview: 2500,
  skills: 15,
  skill: 40,
  languages: 6,
  portfolio: 8,
  portfolioTitle: 80,
  portfolioDesc: 600,
  education: 4,
  certs: 6,
  text: 120,
  rateMin: 3,
  rateMax: 200,
  gigTitle: 80,
  gigTitleMin: 15,
  gigDesc: 1200,
  gigDescMin: 120,
  tags: 5,
  tag: 20,
  pkgName: 35,
  pkgDesc: 100,
  pkgFeatures: 10,
  priceMin: 5,
  priceMax: 2000,
  deliveryMax: 30,
  revisionsMax: 10, // 11 means unlimited
  gallery: 3,
  faqs: 6,
  faqQ: 120,
  faqA: 600,
  requirements: 5,
  reqQ: 200,
  coverLetter: 5000,
  coverMin: 200,
  answer: 1500,
  attach: 3,
  gigsPerUser: 10,
} as const;

export const UNLIMITED_REVISIONS = 11;

// ---------------------------------------------------------------- profile

export type FlLanguage = { name: string; level: "basic" | "conversational" | "fluent" | "native" };
export type FlPortfolioItem = { id: string; title: string; description: string; artId: string; category: string; skills: string[]; role: string };
export type FlEducation = { id: string; school: string; degree: string; field: string; from: number | null; to: number | null };
export type FlCert = { id: string; name: string; issuer: string; year: number | null };
export type FlAvatarChoice = { kind: "avatar"; id: string } | { kind: "initials"; color: string };

export type FlProfile = {
  displayName: string;
  avatar: FlAvatarChoice;
  title: string;
  category: string; // niche (category id)
  subcategory: string;
  overview: string;
  skills: string[];
  languages: FlLanguage[];
  experience: ExperienceLevel;
  hourlyRate: number;
  city: string;
  portfolio: FlPortfolioItem[];
  education: FlEducation[];
  certifications: FlCert[];
};

export function emptyProfile(displayName = ""): FlProfile {
  return {
    displayName: displayName.slice(0, LIMITS.name),
    avatar: { kind: "initials", color: AVATAR_COLORS[0] },
    title: "",
    category: "",
    subcategory: "",
    overview: "",
    skills: [],
    languages: [
      { name: "English", level: "conversational" },
      { name: "Urdu", level: "native" },
    ],
    experience: "entry",
    hourlyRate: 0,
    city: "",
    portfolio: [],
    education: [],
    certifications: [],
  };
}

// ---------------------------------------------------------------- gig

export type PackageId = "basic" | "standard" | "premium";
export type FlPackage = { name: string; description: string; price: number; deliveryDays: number; revisions: number; features: string[] };
export type FlFaq = { id: string; q: string; a: string };
export type FlRequirement = { id: string; q: string; required: boolean };
export type FlGig = {
  title: string;
  category: string;
  subcategory: string;
  tags: string[];
  description: string;
  packages: Record<PackageId, FlPackage>;
  gallery: string[]; // art ids, first is the cover
  faqs: FlFaq[];
  requirements: FlRequirement[];
};
export type FlGigStatus = "draft" | "published" | "paused";
export type FlGigRecord = { id: string; status: FlGigStatus; gig: FlGig; score: number; publishedAt: string | null; createdAt: string; updatedAt: string };

export const PACKAGE_IDS: PackageId[] = ["basic", "standard", "premium"];

export function emptyGig(): FlGig {
  const pkg = (name: string, days: number, rev: number): FlPackage => ({ name, description: "", price: 0, deliveryDays: days, revisions: rev, features: [] });
  return {
    title: "",
    category: "",
    subcategory: "",
    tags: [],
    description: "",
    packages: { basic: pkg("", 3, 1), standard: pkg("", 3, 2), premium: pkg("", 5, 3) },
    gallery: [],
    faqs: [],
    requirements: [],
  };
}

// ---------------------------------------------------------------- proposal

export type FlProposalInput = {
  jobSlug: string;
  coverLetter: string;
  /** Fixed: total amount. Hourly: rate per hour. USD. */
  bid: number;
  /** Fixed jobs only: delivery estimate. */
  timeline: "lt1w" | "1to2w" | "2to4w" | "1to3m" | "3to6m" | "";
  answers: string[]; // one per screening question, in order
  portfolioIds: string[];
};

export const TIMELINES = [
  { id: "lt1w", days: 5, label: { en: "Less than 1 week", ur: "1 hafte se kam" } },
  { id: "1to2w", days: 10, label: { en: "1 to 2 weeks", ur: "1 se 2 hafte" } },
  { id: "2to4w", days: 21, label: { en: "2 to 4 weeks", ur: "2 se 4 hafte" } },
  { id: "1to3m", days: 60, label: { en: "1 to 3 months", ur: "1 se 3 mahine" } },
  { id: "3to6m", days: 120, label: { en: "3 to 6 months", ur: "3 se 6 mahine" } },
] as const;

export type OutcomeKind = "interested" | "more_info" | "shortlisted" | "rejected";
export type FlProposalStatus = "submitted" | "withdrawn";

// ---------------------------------------------------------------- sanitizers

const str = (v: unknown, n: number) =>
  (typeof v === "string" ? v : "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n?/g, "\n")
    .slice(0, n);
const line = (v: unknown, n: number) => str(v, n).replace(/\s+/g, " ").trim();
const int = (v: unknown, lo: number, hi: number, dflt: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : dflt;
};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const id = (v: unknown, fallback: string) => {
  const s = typeof v === "string" ? v : "";
  return /^[a-z0-9-]{1,40}$/i.test(s) ? s : fallback;
};
const year = (v: unknown) => {
  const n = int(v, 1950, 2035, 0);
  return n === 0 ? null : n;
};
const uniq = (xs: string[]) => Array.from(new Set(xs.filter(Boolean)));
const catOk = (c: string) => CATEGORIES.some((x) => x.id === c);

export function sanitizeProfile(raw: unknown): FlProfile {
  const r = obj(raw);
  const av = obj(r.avatar);
  const avatar: FlAvatarChoice =
    av.kind === "avatar" && AVATARS.some((a) => a.id === av.id)
      ? { kind: "avatar", id: String(av.id) }
      : { kind: "initials", color: AVATAR_COLORS.includes(String(av.color)) ? String(av.color) : AVATAR_COLORS[0] };
  const category = catOk(String(r.category)) ? String(r.category) : "";
  const subcategory = category && getSubcategory(category, String(r.subcategory)) ? String(r.subcategory) : "";
  const skills = uniq(arr(r.skills).map((s) => line(s, LIMITS.skill))).slice(0, LIMITS.skills);
  const langs: FlLanguage[] = [];
  for (const l of arr(r.languages)) {
    const o = obj(l);
    const name = LANGUAGES.includes(String(o.name)) ? String(o.name) : "";
    const level = ["basic", "conversational", "fluent", "native"].includes(String(o.level)) ? (String(o.level) as FlLanguage["level"]) : "conversational";
    if (name && !langs.some((x) => x.name === name)) langs.push({ name, level });
  }
  const portfolio: FlPortfolioItem[] = arr(r.portfolio)
    .slice(0, LIMITS.portfolio)
    .map((p, i) => {
      const o = obj(p);
      return {
        id: id(o.id, `p${i + 1}`),
        title: line(o.title, LIMITS.portfolioTitle),
        description: str(o.description, LIMITS.portfolioDesc).trim(),
        artId: ART.some((a) => a.id === o.artId) ? String(o.artId) : "",
        category: catOk(String(o.category)) ? String(o.category) : "",
        skills: uniq(arr(o.skills).map((s) => line(s, LIMITS.skill))).slice(0, 6),
        role: line(o.role, LIMITS.text),
      };
    })
    .filter((p) => p.title || p.description);
  const seen = new Set<string>();
  for (const p of portfolio) {
    while (seen.has(p.id)) p.id = p.id + "x";
    seen.add(p.id);
  }
  return {
    displayName: line(r.displayName, LIMITS.name),
    avatar,
    title: line(r.title, LIMITS.title),
    category,
    subcategory,
    overview: str(r.overview, LIMITS.overview).trim(),
    skills,
    languages: langs.slice(0, LIMITS.languages),
    experience: ["entry", "intermediate", "expert"].includes(String(r.experience)) ? (String(r.experience) as ExperienceLevel) : "entry",
    hourlyRate: int(r.hourlyRate, 0, LIMITS.rateMax, 0),
    city: PK_CITIES.includes(String(r.city)) ? String(r.city) : "",
    portfolio,
    education: arr(r.education)
      .slice(0, LIMITS.education)
      .map((e, i) => {
        const o = obj(e);
        return { id: id(o.id, `e${i + 1}`), school: line(o.school, LIMITS.text), degree: line(o.degree, LIMITS.text), field: line(o.field, LIMITS.text), from: year(o.from), to: year(o.to) };
      })
      .filter((e) => e.school),
    certifications: arr(r.certifications)
      .slice(0, LIMITS.certs)
      .map((c, i) => {
        const o = obj(c);
        return { id: id(o.id, `c${i + 1}`), name: line(o.name, LIMITS.text), issuer: line(o.issuer, LIMITS.text), year: year(o.year) };
      })
      .filter((c) => c.name),
  };
}

function sanitizePackage(raw: unknown): FlPackage {
  const o = obj(raw);
  return {
    name: line(o.name, LIMITS.pkgName),
    description: line(o.description, LIMITS.pkgDesc),
    price: int(o.price, 0, LIMITS.priceMax, 0),
    deliveryDays: int(o.deliveryDays, 1, LIMITS.deliveryMax, 3),
    revisions: int(o.revisions, 0, UNLIMITED_REVISIONS, 1),
    features: uniq(arr(o.features).map((f) => line(f, 50))).slice(0, LIMITS.pkgFeatures),
  };
}

export function sanitizeGig(raw: unknown): FlGig {
  const r = obj(raw);
  const category = catOk(String(r.category)) ? String(r.category) : "";
  const subcategory = category && getSubcategory(category, String(r.subcategory)) ? String(r.subcategory) : "";
  const p = obj(r.packages);
  return {
    title: line(r.title, LIMITS.gigTitle),
    category,
    subcategory,
    tags: uniq(arr(r.tags).map((t) => line(t, LIMITS.tag).toLowerCase())).slice(0, LIMITS.tags),
    description: str(r.description, LIMITS.gigDesc).trim(),
    packages: { basic: sanitizePackage(p.basic), standard: sanitizePackage(p.standard), premium: sanitizePackage(p.premium) },
    gallery: uniq(arr(r.gallery).map(String).filter((a) => ART.some((x) => x.id === a))).slice(0, LIMITS.gallery),
    faqs: arr(r.faqs)
      .slice(0, LIMITS.faqs)
      .map((f, i) => {
        const o = obj(f);
        return { id: id(o.id, `f${i + 1}`), q: line(o.q, LIMITS.faqQ), a: str(o.a, LIMITS.faqA).trim() };
      })
      .filter((f) => f.q || f.a),
    requirements: arr(r.requirements)
      .slice(0, LIMITS.requirements)
      .map((q, i) => {
        const o = obj(q);
        return { id: id(o.id, `r${i + 1}`), q: line(o.q, LIMITS.reqQ), required: o.required !== false };
      })
      .filter((q) => q.q),
  };
}

export function sanitizeProposal(raw: unknown, screeningCount: number, portfolioIds: string[]): FlProposalInput {
  const r = obj(raw);
  const answers = arr(r.answers).map((a) => str(a, LIMITS.answer).trim());
  return {
    jobSlug: typeof r.jobSlug === "string" ? r.jobSlug.slice(0, 80) : "",
    coverLetter: str(r.coverLetter, LIMITS.coverLetter).trim(),
    bid: int(r.bid, 0, 100_000, 0),
    timeline: TIMELINES.some((t) => t.id === r.timeline) ? (r.timeline as FlProposalInput["timeline"]) : "",
    answers: Array.from({ length: screeningCount }, (_, i) => answers[i] ?? ""),
    portfolioIds: uniq(arr(r.portfolioIds).map(String).filter((x) => portfolioIds.includes(x))).slice(0, LIMITS.attach),
  };
}

export const SKILL_SUGGESTIONS = ALL_SKILLS;

export function newId(prefix: string): string {
  return prefix + Math.random().toString(36).slice(2, 8);
}
