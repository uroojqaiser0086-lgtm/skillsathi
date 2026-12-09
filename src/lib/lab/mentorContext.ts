// Builds the plain-text context the Sathi Marketing Mentor receives, so answers are about
// this learner's business, settings and results rather than generic. Server and tests only.
import {
  BEHAVIOURS,
  CITIES,
  CTAS,
  DESTINATIONS,
  INTERESTS,
  LANGUAGES,
  OBJECTIVES,
  PLACEMENTS,
  type FbCampaignConfig,
  type LabBusiness,
  type LabChallenge,
} from "@content/lab";
import type { MentorStep } from "./api";
import { analyse } from "./analyse";
import { checkCopy } from "./copyCheck";
import { daysBetween, hasErrors, totalBudget, validateConfig } from "./fbConfig";
import { audienceSize, breadth, checkGoals, simulate } from "./simulate";

const name = (list: { id: string; name: { en: string } }[], id: string | null) => list.find((x) => x.id === id)?.name.en ?? "not set";
const names = (list: { id: string; name: { en: string } }[], ids: string[]) => (ids.length ? ids.map((i) => name(list, i)).join(", ") : "none (broad)");
const pkr = (n: number) => `PKR ${Math.round(n).toLocaleString("en-PK")}`;

const STEP_NAME: Record<MentorStep, string> = {
  business: "reading the business brief",
  campaign: "campaign level (name and objective)",
  adset: "ad set level (destination, audience, budget, schedule, placements)",
  ad: "ad level (creative, text, button, link)",
  review: "review screen before launch",
  results: "looking at the simulated results",
};

export function mentorContext(c: FbCampaignConfig, b: LabBusiness, ch: LabChallenge, step: MentorStep, launched: boolean): string {
  const s = c.adSet;
  const a = c.ad;
  const days = Math.max(0, daysBetween(s.startDate, s.endDate));
  const total = totalBudget(c);
  const size = audienceSize(c);
  const creative = b.creatives.find((x) => x.id === a.creativeId);
  const issues = validateConfig(c, b, ch);
  const lines: string[] = [];

  lines.push("BUSINESS (fictional)");
  lines.push(`${b.name}: ${b.category.en}, ${b.city.en}.`);
  lines.push(b.about.en);
  lines.push(`Business goal: ${b.goal.en}`);
  lines.push(`Products: ${b.products.map((p) => `${p.name.en} (${p.price ? pkr(p.price) : "free"})`).join("; ")}. Offer: ${b.offer.en}.`);
  lines.push(`Where customers can go: ${b.landing.map((l) => `${name(DESTINATIONS, l.destination)} (${l.url})`).join("; ")}.`);
  lines.push(`Ideal customer (for the mentor only, guide the learner towards it with questions, do not just hand it over): ${b.ideal.note.en}`);

  lines.push("", "CHALLENGE");
  lines.push(`${ch.title.en} (${ch.level}). ${ch.brief.en}`);
  if (ch.goals.length) lines.push(`Targets: ${ch.goals.map((g) => g.label.en).join("; ")}.`);

  lines.push("", `WHERE THE LEARNER IS: ${STEP_NAME[step]}`);
  lines.push("", "CAMPAIGN LEVEL");
  lines.push(`Name: ${c.campaign.name || "empty"}. Objective: ${name(OBJECTIVES, c.campaign.objective)}.`);
  lines.push("", "AD SET LEVEL");
  lines.push(`Conversion location: ${name(DESTINATIONS, s.destination)}.`);
  lines.push(`Locations: ${s.locations.length ? s.locations.map((l) => name(CITIES, l)).join(", ") : "none"}. Age ${s.ageMin}-${s.ageMax}. Gender: ${s.gender}.`);
  lines.push(`Interests: ${names(INTERESTS, s.interests)}. Behaviours: ${names(BEHAVIOURS, s.behaviours)}. Languages: ${names(LANGUAGES, s.languages)}.`);
  lines.push(`Estimated audience size: about ${size.toLocaleString("en-PK")} people (${breadth(size).replace("_", " ")}).`);
  lines.push(
    `Budget: ${s.budgetType} ${pkr(s.budget)}${s.budgetType === "daily" ? " a day" : " in total"}; ${days} days (${s.startDate} to ${s.endDate}); total ${pkr(total)}${days ? `, about ${pkr(total / days)} a day` : ""}.`,
  );
  if (ch.maxTotalBudget) lines.push(`Challenge budget limit: ${pkr(ch.maxTotalBudget)} in total.`);
  lines.push(`Placements: ${s.placementMode === "advantage" ? "Advantage+ (automatic, all six)" : names(PLACEMENTS, s.placements)}.`);
  lines.push("", "AD LEVEL");
  lines.push(`Creative: ${creative ? `${creative.title.en} (${creative.format}, ${creative.shape})` : "not chosen"}.`);
  lines.push(`Primary text: "${a.primaryText.slice(0, 400) || "empty"}"`);
  lines.push(`Headline: "${a.headline || "empty"}". Description: "${a.description || "empty"}". Button: ${name(CTAS, a.cta)}. Link: ${a.url || "none"}.`);

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  if (errors.length) lines.push("", `ERRORS STOPPING LAUNCH: ${errors.map((e) => e.message.en).join(" | ")}`);
  if (warnings.length) lines.push(`WARNINGS: ${warnings.map((e) => e.message.en).join(" | ")}`);
  if (a.primaryText || a.headline) {
    const fixes = checkCopy(c, b).tips.filter((t) => t.kind === "fix").map((t) => t.text.en);
    if (fixes.length) lines.push(`AD COPY CHECKER SAYS: ${fixes.join(" | ")}`);
  }

  if (launched && !hasErrors(issues)) {
    const r = simulate(c, b);
    const g = checkGoals(r, ch);
    const an = analyse(c, b, r);
    lines.push("", "SIMULATED RESULTS (not real Facebook data)");
    lines.push(
      `Spent ${pkr(r.spend)} of ${pkr(r.totalBudget)}${r.underDelivered ? " (could not spend it all: audience too small)" : ""}. Reach ${r.reach.toLocaleString("en-PK")} (in the target market: ${r.marketReach.toLocaleString("en-PK")}). Impressions ${r.impressions.toLocaleString("en-PK")}. Frequency ${r.frequency}. CPM ${pkr(r.cpm)}.`,
    );
    lines.push(
      `Link clicks ${r.clicks.toLocaleString("en-PK")}, CTR ${r.ctr}%, CPC ${pkr(r.cpc)}. ${b.conversionName.en}: ${r.conversions}, conversion rate ${r.conversionRate}%, cost per result ${r.cpa ? pkr(r.cpa) : "n/a"}. Revenue or value ${pkr(r.revenue)}, ROAS ${r.roas}.`,
    );
    lines.push(`Campaign quality ${r.quality}/100. Simulator scores out of 100: ${Object.entries(r.factors).map(([k, v]) => `${k} ${Math.round(v * 100)}`).join(", ")}.`);
    if (g.goals.length) lines.push(`Targets: ${g.goals.map((x) => `${x.label.en}: ${x.met ? "met" : "not met"} (actual ${x.actual ?? "n/a"})`).join("; ")}.`);
    if (an.worked.length) lines.push(`Worked: ${an.worked.map((x) => x.en).join(" ")}`);
    if (an.didnt.length) lines.push(`Didn't work: ${an.didnt.map((x) => x.en).join(" ")}`);
  }
  return lines.join("\n").slice(0, 8000);
}
