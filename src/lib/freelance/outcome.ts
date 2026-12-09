// Simulated client response to a proposal. Deterministic: the same proposal always gets the
// same outcome, but outcomes depend on proposal quality, profile, experience fit, price and
// competition, so strong proposals usually do better and weak ones usually lose. Even a strong
// proposal can lose on a busy job: freelancing is competitive, and the Lab shows that honestly.
import { PROPOSAL_BAND_LABEL, type Bi, type FlJob } from "@content/freelance";
import { hash32, rng } from "@/lib/lab/random";
import type { FlProfile, OutcomeKind } from "./model";
import type { ProposalReport } from "./proposalCheck";

export const OUTCOME_VERSION = "fl-outcome-1";

const COMPETITION: Record<string, number> = { lt5: 0.85, "5to10": 0.75, "10to15": 0.65, "15to20": 0.58, "20to50": 0.48, "50plus": 0.38 };
const LEVEL = { entry: 0, intermediate: 1, expert: 2 } as const;

export type Outcome = {
  version: string;
  kind: OutcomeKind;
  chance: number; // 0 to 1: chance of a positive reply (interested or shortlisted)
  revealSeconds: number;
  message: string;
  reasons: { kind: "plus" | "minus"; text: Bi }[];
  competitors: number;
};

export function decideOutcome(seed: string, job: FlJob, report: ProposalReport, profile: FlProfile, profileQuality: number): Outcome {
  const next = rng(hash32(OUTCOME_VERSION + seed));
  const gap = LEVEL[profile.experience] - LEVEL[job.experience];
  const expFit = gap === 0 ? 1 : gap > 0 ? 0.85 : gap === -1 ? 0.55 : 0.2;
  const portfolio = report.criteria.find((c) => c.id === "experience")!.score / 100;
  const pricing = report.criteria.find((c) => c.id === "pricing")!.score / 100;
  const fit = 0.6 * (report.total / 100) + 0.15 * (profileQuality / 100) + 0.15 * expFit + 0.1 * portfolio;
  const competition = COMPETITION[job.proposals] ?? 0.7;
  const chance = Math.max(0.02, Math.min(0.75, Math.pow(fit, 2) * competition * (0.75 + 0.25 * pricing)));
  const r = next();
  const r2 = next();
  const mid = report.total >= 50 ? 0.2 : 0.08;
  let kind: OutcomeKind;
  if (r < chance) kind = r2 < (fit >= 0.72 ? 0.6 : 0.4) ? "interested" : "shortlisted";
  else if (r < chance + mid) kind = "more_info";
  else kind = "rejected";

  const competitors = Math.round(PROPOSAL_BAND_LABEL[job.proposals]?.mid ?? 15);
  const reasons: Outcome["reasons"] = [];
  const plus = (en: string, ur: string) => reasons.push({ kind: "plus", text: { en, ur } });
  const minus = (en: string, ur: string) => reasons.push({ kind: "minus", text: { en, ur } });
  if (report.total >= 70) plus(`Your proposal scored ${report.total}/100: it spoke to the client's needs.`, `Aap ke proposal ka score ${report.total}/100 tha: is ne client ki zaroorat ki baat ki.`);
  else if (report.total < 50) minus(`Your proposal scored ${report.total}/100, so it was easy for the client to pass over.`, `Aap ke proposal ka score ${report.total}/100 tha, client ke liye ise chhorna asaan tha.`);
  if (report.missing.length) minus(`It didn't address ${report.missing.length} of the client's key points.`, `Is ne client ki ${report.missing.length} ahem baaton ka zikr nahi kiya.`);
  if (competition <= 0.5) minus(`About ${competitors} freelancers applied, so competition was tough.`, `Taqreeban ${competitors} freelancers ne apply kiya, muqabla sakht tha.`);
  else plus(`Fewer freelancers applied (about ${competitors}), so your proposal was more visible.`, `Kam freelancers ne apply kiya (taqreeban ${competitors}), is liye aap ka proposal zyada nazar aaya.`);
  if (gap < 0) minus(`The client asked for ${job.experience} level; your profile says ${profile.experience}.`, `Client ne ${job.experience} level manga tha; aap ki profile ${profile.experience} kehti hai.`);
  if (pricing < 0.6) minus("Your price was outside what this client expected.", "Aap ki price client ki tawaqo se bahar thi.");
  else if (pricing >= 0.95) plus("Your price fit the client's budget.", "Aap ki price client ke budget mein thi.");
  if (portfolio >= 0.7) plus("Your portfolio and skills matched the work.", "Aap ka portfolio aur skills kaam se milte the.");
  else if (portfolio < 0.4) minus("The client couldn't see similar work in your portfolio.", "Client ko aap ke portfolio mein milta julta kaam nazar nahi aaya.");
  if (profileQuality < 50) minus("Your profile is still thin; clients check it before replying.", "Aap ki profile abhi kamzor hai; clients jawab se pehle ise dekhte hain.");

  const first = job.client.name.split(" ")[0];
  const message =
    kind === "interested"
      ? job.interested
      : kind === "more_info"
        ? job.followUp
        : kind === "shortlisted"
          ? `Thanks for your proposal. You're on my shortlist with ${Math.max(2, Math.min(5, job.interviewing + 1))} other freelancers. I'll review everyone's work samples and get back to you within a few days. ${first}`
          : job.rejectReason;

  return { version: OUTCOME_VERSION, kind, chance: Math.round(chance * 100) / 100, revealSeconds: 20 + Math.floor(next() * 40), message, reasons: reasons.slice(0, 5), competitors };
}

export const OUTCOME_LABEL: Record<OutcomeKind, Bi> = {
  interested: { en: "Client is interested", ur: "Client dilchaspi rakhta hai" },
  more_info: { en: "Client asked for more information", ur: "Client ne mazeed maloomat maangi" },
  shortlisted: { en: "Shortlisted", ur: "Shortlist ho gaye" },
  rejected: { en: "Not selected", ur: "Muntakhib nahi hue" },
};
