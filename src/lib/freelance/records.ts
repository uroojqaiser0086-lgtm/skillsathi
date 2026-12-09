// Database rows to app records (used by the server routes and the browser service).
import type { FlProposalRecord } from "./api";
import type { FlGigRecord } from "./model";

export function proposalFromRow(r: Record<string, unknown>, clientMessage: string): FlProposalRecord {
  return {
    id: String(r.id),
    jobSlug: String(r.job_slug),
    status: r.status as FlProposalRecord["status"],
    proposal: r.proposal as FlProposalRecord["proposal"],
    report: r.report as FlProposalRecord["report"],
    score: Number(r.score),
    outcome: r.outcome as FlProposalRecord["outcome"],
    outcomeDetail: (r.outcome_detail ?? { reasons: [], chance: 0, competitors: 0, version: "" }) as FlProposalRecord["outcomeDetail"],
    clientMessage,
    revealAt: String(r.reveal_at),
    aiFeedback: (r.ai_feedback as string | null) ?? null,
    xpAwarded: Number(r.xp_awarded ?? 0),
    createdAt: String(r.created_at),
  };
}

export function gigFromRow(r: Record<string, unknown>): FlGigRecord {
  return {
    id: String(r.id),
    status: r.status as FlGigRecord["status"],
    gig: r.gig as FlGigRecord["gig"],
    score: Number(r.score),
    publishedAt: (r.published_at as string | null) ?? null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
