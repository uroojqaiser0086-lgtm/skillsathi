// Freelancing capstone: a readiness report built only from what the learner actually did in the
// Lab (profile, gigs, proposals, interviews, contracts, safety). Deterministic and explainable.
import type { Bi } from "@content/freelance";

export type ReadinessInput = {
  profileCompleteness: number; // 0-100
  gigsPublished: number;
  bestGigScore: number; // 0-100
  proposals: { score: number; positive: boolean }[];
  contracts: { stage: string; interview?: number; rating?: number | null; revisionRight?: boolean; scopeKept?: boolean; deliveryScore?: number }[];
  safety: { correct: boolean; action: string }[];
};
export type ReadinessArea = { key: string; label: Bi; score: number; evidence: Bi; next: Bi };
export type Readiness = { overall: number; level: "starting" | "building" | "ready"; levelLabel: Bi; areas: ReadinessArea[] };

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (x: number) => Math.round(Math.max(0, Math.min(100, x)));

export function readiness(i: ReadinessInput): Readiness {
  const done = i.contracts.filter((c) => c.stage === "completed");
  const ivs = i.contracts.filter((c) => typeof c.interview === "number").map((c) => c.interview!);
  const ratings = done.map((c) => c.rating ?? 0);
  const scamsReported = i.safety.filter((s) => s.action === "reported" && s.correct).length;
  const scamsApplied = i.safety.filter((s) => s.action === "applied").length;
  const falseAlarms = i.safety.filter((s) => s.action === "reported" && !s.correct).length;
  const propAvg = avg(i.proposals.map((p) => p.score));
  const replyRate = i.proposals.length ? i.proposals.filter((p) => p.positive).length / i.proposals.length : 0;

  const areas: ReadinessArea[] = [
    {
      key: "profile",
      label: { en: "Profile and gigs", ur: "Profile aur gigs" },
      score: pct(i.profileCompleteness * 0.6 + (i.gigsPublished ? i.bestGigScore * 0.4 : 0)),
      evidence: { en: `Profile ${i.profileCompleteness}% complete, ${i.gigsPublished} gig(s) published, best gig ${i.bestGigScore}%.`, ur: `Profile ${i.profileCompleteness}% mukammal, ${i.gigsPublished} gig publish, behtareen gig ${i.bestGigScore}%.` },
      next: i.profileCompleteness < 90 ? { en: "Finish your profile: a clear title, a 2-3 line overview and portfolio pieces.", ur: "Profile mukammal karein: wazeh title, 2-3 line overview aur portfolio." } : { en: "Publish a gig that scores 80%+ on the gig checks.", ur: "Aisi gig publish karein jo gig checks par 80%+ le." },
    },
    {
      key: "proposals",
      label: { en: "Proposals", ur: "Proposals" },
      score: pct(i.proposals.length ? propAvg * 0.7 + replyRate * 30 : 0),
      evidence: { en: `${i.proposals.length} proposal(s), average quality ${Math.round(propAvg)}%, ${Math.round(replyRate * 100)}% got a positive reply.`, ur: `${i.proposals.length} proposal, ausat maiyar ${Math.round(propAvg)}%, ${Math.round(replyRate * 100)}% ko musbat jawab.` },
      next: { en: "Open with the client's problem, mention one result, and answer every screening question.", ur: "Client ke masle se shuru karein, ek nateeja batayein aur har screening sawal ka jawab dein." },
    },
    {
      key: "interview",
      label: { en: "Interviews and negotiation", ur: "Interview aur negotiation" },
      score: pct(avg(ivs)),
      evidence: { en: `${ivs.length} interview(s), average ${Math.round(avg(ivs))}%. ${i.contracts.filter((c) => c.scopeKept).length} time(s) protected your rate by adjusting scope or explaining value.`, ur: `${ivs.length} interview, ausat ${Math.round(avg(ivs))}%.` },
      next: { en: "Give concrete examples and explain your process; when the budget is low, reduce scope instead of your rate.", ur: "Thos misalein dein aur apna tareeqa batayein; budget kam ho to rate ki jagah scope kam karein." },
    },
    {
      key: "delivery",
      label: { en: "Delivery and client care", ur: "Delivery aur client ka khayal" },
      score: pct(done.length ? avg(done.map((c) => c.deliveryScore ?? 0)) * 0.5 + avg(ratings) * 10 : 0),
      evidence: { en: `${done.length} contract(s) completed, average rating ${ratings.length ? avg(ratings).toFixed(1) : "none"}. Handled ${done.filter((c) => c.revisionRight).length} revision(s) correctly.`, ur: `${done.length} contract mukammal, ausat rating ${ratings.length ? avg(ratings).toFixed(1) : "koi nahi"}.` },
      next: { en: "Deliver everything agreed, explain how to use it, and charge for out-of-scope extras politely.", ur: "Sab tay shuda kaam deliver karein, istemal samjhayein aur scope se bahar kaam ka adab se charge karein." },
    },
    {
      key: "safety",
      label: { en: "Safety", ur: "Hifazat" },
      score: pct(scamsReported * 25 - scamsApplied * 25 - falseAlarms * 10 + (scamsReported ? 25 : 0)),
      evidence: { en: `Reported ${scamsReported} scam(s), applied to ${scamsApplied}, ${falseAlarms} false alarm(s).`, ur: `${scamsReported} scam report kiye, ${scamsApplied} par apply kiya, ${falseAlarms} ghalat alarm.` },
      next: { en: "Scan the job board for listings asking for fees, documents, off-platform chat or fake reviews, and report them.", ur: "Job board par fees, documents, platform se bahar chat ya fake reviews maangne wali listings dhoondein aur report karein." },
    },
  ];
  const overall = pct(avg(areas.map((a) => a.score)));
  const ready = overall >= 70 && done.length >= 1 && scamsApplied === 0;
  const level = ready ? "ready" : overall >= 40 ? "building" : "starting";
  const levelLabel: Bi = level === "ready" ? { en: "Ready for a first real client", ur: "Pehle asal client ke liye tayyar" } : level === "building" ? { en: "Building up: a few gaps left", ur: "Tayyari jaari: kuch kami baqi" } : { en: "Getting started", ur: "Shuruaat" };
  return { overall, level, levelLabel, areas };
}
