// Plain-text context for Sathi (Freelancing Lab). Built on the server from the learner's own
// profile, gig, chosen job and proposal, plus the rule-based checks, so the AI talks about
// THEIR work rather than giving generic freelancing advice. Capped at about 9,000 characters.
import { DURATION_LABEL, EXPERIENCE_LABEL, PROPOSAL_BAND_LABEL, getArt, getCategory, getSubcategory, type FlJob } from "@content/freelance";
import { PACKAGE_IDS, TIMELINES, UNLIMITED_REVISIONS, type FlGig, type FlProfile, type FlProposalInput } from "./model";
import { checkProfile } from "./profileCheck";
import { checkGig } from "./gigCheck";
import { checkProposal } from "./proposalCheck";
import type { FlMentorPage } from "./api";
import { OUTCOME_LABEL } from "./outcome";
import type { OutcomeKind } from "./model";

const PAGE: Record<FlMentorPage, string> = {
  dashboard: "Freelancer dashboard (overview of profile, gigs, saved jobs and proposals)",
  profile: "Editing their freelancer profile",
  gig: "Creating or editing a Fiverr-style gig",
  jobs: "Browsing the Upwork-style job marketplace",
  job: "Reading one job post",
  proposal: "Writing a proposal for a job",
  proposals: "Looking at their submitted proposals and client replies",
};

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + " [...]" : s);

export function profileText(p: FlProfile | null): string {
  if (!p || !p.title) return "LEARNER'S PROFILE: not created yet (no title).";
  const r = checkProfile(p);
  const cat = getCategory(p.category);
  const sub = getSubcategory(p.category, p.subcategory);
  const lines = [
    `LEARNER'S PROFILE (completeness ${r.completeness}%, rule-based quality ${r.quality}/100)`,
    `Name: ${p.displayName} | City: ${p.city || "not set"}, Pakistan | Experience level: ${p.experience} | Hourly rate: ${p.hourlyRate ? `$${p.hourlyRate}/hr` : "not set"}`,
    `Title: ${p.title}`,
    `Niche: ${cat ? cat.name.en : "not chosen"}${sub ? ` > ${sub.name.en}` : ""}`,
    `Skills: ${p.skills.join(", ") || "none"}`,
    `Languages: ${p.languages.map((l) => `${l.name} (${l.level})`).join(", ") || "none"}`,
    `Overview: ${clip(p.overview || "(empty)", 900)}`,
    `Portfolio (${p.portfolio.length}): ${p.portfolio.map((x) => `"${x.title}" [${getArt(x.artId)?.title ?? "no image"}]: ${clip(x.description, 160)}`).join(" | ") || "none"}`,
    `Education: ${p.education.map((e) => `${e.degree} ${e.field}, ${e.school}`).join("; ") || "none"} | Certificates: ${p.certifications.map((c) => c.name).join(", ") || "none"}`,
  ];
  const fixes = r.tips.filter((t) => t.kind !== "good").slice(0, 6);
  if (fixes.length) lines.push(`Rule-based profile checks to improve: ${fixes.map((t) => t.text.en).join(" / ")}`);
  return lines.join("\n");
}

export function gigText(g: FlGig): string {
  const r = checkGig(g);
  const sub = getSubcategory(g.category, g.subcategory);
  const pk = PACKAGE_IDS.map((id) => {
    const p = g.packages[id];
    return `${id.toUpperCase()} "${p.name}": $${p.price}, ${p.deliveryDays} days, ${p.revisions === UNLIMITED_REVISIONS ? "unlimited" : p.revisions} revisions. ${p.description}. Includes: ${p.features.join(", ") || "nothing ticked"}`;
  });
  return [
    `GIG BEING EDITED (rule-based score ${r.score}/100; parts: title ${r.parts.title}, description ${r.parts.description}, pricing ${r.parts.pricing}, gallery ${r.parts.gallery}, FAQs/requirements ${r.parts.extras})`,
    `Title: ${g.title || "(empty)"}`,
    `Category: ${sub ? sub.name.en : "not chosen"}${sub ? ` (typical new-seller Basic price $${sub.priceGuide.basic[0]} to $${sub.priceGuide.basic[1]})` : ""} | Tags: ${g.tags.join(", ") || "none"}`,
    `Description: ${clip(g.description || "(empty)", 1200)}`,
    `Packages:\n${pk.join("\n")}`,
    `Gallery: ${g.gallery.map((a) => getArt(a)?.title ?? a).join(", ") || "no images"}`,
    `FAQs (${g.faqs.length}): ${g.faqs.map((f) => f.q).join(" | ") || "none"}`,
    `Buyer requirements (${g.requirements.length}): ${g.requirements.map((q) => q.q).join(" | ") || "none"}`,
    r.errors.length ? `Blocking errors before publishing: ${r.errors.map((e) => e.text.en).join(" / ")}` : "No blocking errors: it can be published.",
    `Rule-based tips: ${r.tips.filter((t) => t.kind !== "good").slice(0, 6).map((t) => t.text.en).join(" / ") || "none"}`,
  ].join("\n");
}

export function jobText(j: FlJob): string {
  return [
    `JOB POST (fictional client, simulated): "${j.title}"`,
    `Client: ${j.client.name}, ${j.client.company} (${j.client.industry}), ${j.client.city}, ${j.client.country}. ${j.client.about} Hire rate ${j.client.hireRate}%, ${j.client.jobsPosted} jobs posted, rating ${j.client.rating ?? "no reviews yet"}.`,
    `Budget: ${j.type === "fixed" ? `$${j.budget[0]} fixed price` : `$${j.budget[0]} to $${j.budget[1]}/hr`} | Duration: ${DURATION_LABEL[j.duration].en} | Level wanted: ${EXPERIENCE_LABEL[j.experience].en} | Proposals so far: ${PROPOSAL_BAND_LABEL[j.proposals].label}`,
    `Skills wanted: ${j.skills.join(", ")}`,
    `Description: ${j.description.join(" ")}`,
    `Deliverables: ${j.deliverables.join("; ")}`,
    `Screening questions: ${j.screening.map((q, i) => `${i + 1}) ${q}`).join(" ")}`,
    `Key points a strong proposal should address: ${j.mustAddress.map((m) => m.label.en).join("; ")}`,
  ].join("\n");
}

export function proposalText(p: FlProposalInput, j: FlJob, profile: FlProfile, submitted?: { outcome: OutcomeKind | null; revealed: boolean }): string {
  const r = checkProposal(p, j, profile);
  const tl = TIMELINES.find((t) => t.id === p.timeline);
  const lines = [
    `${submitted ? "SUBMITTED PROPOSAL" : "PROPOSAL DRAFT"} (rule-based score ${r.total}/100; ${r.criteria.map((c) => `${c.label.en} ${c.score}`).join(", ")})`,
    `Bid: ${j.type === "fixed" ? `$${p.bid} for the project` : `$${p.bid}/hr`}${tl ? ` | Timeline: ${tl.label.en}` : ""}`,
    `Portfolio attached: ${p.portfolioIds.map((id) => profile.portfolio.find((x) => x.id === id)?.title).filter(Boolean).join(", ") || "none"}`,
    `Cover letter (${r.wordCount} words):\n${clip(p.coverLetter || "(empty)", 3000)}`,
    `Screening answers: ${j.screening.map((q, i) => `Q: ${q} A: ${p.answers[i] || "(empty)"}`).join(" | ")}`,
    `Key points not yet addressed: ${j.mustAddress.filter((m) => r.missing.includes(m.id)).map((m) => m.label.en).join("; ") || "none"}`,
  ];
  if (submitted) lines.push(submitted.revealed && submitted.outcome ? `Simulated client reply: ${OUTCOME_LABEL[submitted.outcome].en}` : "The simulated client has not replied yet. Do not guess the outcome.");
  return lines.join("\n");
}

export function freelanceMentorContext(args: { page: FlMentorPage; profile: FlProfile | null; gig?: FlGig | null; job?: FlJob | null; proposal?: FlProposalInput | null; submitted?: { outcome: OutcomeKind | null; revealed: boolean } }): string {
  const parts = [`WHERE THE LEARNER IS: ${PAGE[args.page]}`, profileText(args.profile)];
  if (args.gig) parts.push(gigText(args.gig));
  if (args.job) parts.push(jobText(args.job));
  if (args.job && args.proposal && args.profile) parts.push(proposalText(args.proposal, args.job, args.profile, args.submitted));
  return parts.join("\n\n").slice(0, 9500);
}
