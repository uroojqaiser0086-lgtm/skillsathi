// Request and response shapes for /api/freelance/*.
import type { Bi } from "@content/freelance";
import type { FlGig, FlGigRecord, FlProfile, FlProposalInput, OutcomeKind } from "./model";
import type { GigIssue } from "./gigCheck";
import type { ProposalReport } from "./proposalCheck";
import type { Outcome } from "./outcome";

export type Fail = { ok: false; code: string; message: Bi; issues?: GigIssue[]; errors?: Bi[]; retryAfterS?: number; usage?: { used: number; limit: number } };

export type ProfileSaveResponse = { ok: true; profile: FlProfile; completeness: number; quality: number; xpAwarded: number } | Fail;

export type GigAction = "save" | "publish" | "unpublish" | "delete";
export type GigRequest = { action: GigAction; id?: string; gig?: unknown };
export type GigResponse = { ok: true; record: FlGigRecord | null; xpAwarded: number } | Fail;

export type SavedJobResponse = { ok: true; saved: boolean } | Fail;

/** A proposal as stored and shown in the app. `outcome` is hidden by the UI until revealAt. */
export type FlProposalRecord = {
  id: string;
  jobSlug: string;
  status: "submitted" | "withdrawn";
  proposal: FlProposalInput;
  report: ProposalReport;
  score: number;
  outcome: OutcomeKind;
  outcomeDetail: Pick<Outcome, "reasons" | "chance" | "competitors" | "version">;
  clientMessage: string;
  revealAt: string;
  aiFeedback: string | null;
  xpAwarded: number;
  createdAt: string;
};

export type ProposalSubmitRequest = { action: "submit"; requestId: string; proposal: unknown; profile?: unknown };
export type ProposalWithdrawRequest = { action: "withdraw"; id: string };
export type ProposalResponse = { ok: true; record: FlProposalRecord; duplicate: boolean } | { ok: true; withdrawn: string } | Fail;

export type FlMentorPage = "dashboard" | "profile" | "gig" | "jobs" | "job" | "proposal" | "proposals";
export const FL_MENTOR_PAGES: FlMentorPage[] = ["dashboard", "profile", "gig", "jobs", "job", "proposal", "proposals"];
export type FlMentorRequest = {
  requestId: string;
  question: string;
  lang: "en" | "ur";
  page: FlMentorPage;
  jobSlug?: string;
  profile?: unknown; // demo mode / unsaved edits
  gig?: unknown; // gig being edited
  proposal?: unknown; // proposal being written
  proposalId?: string; // review a submitted proposal (saves the feedback)
  history?: { role: "you" | "mentor"; text: string }[];
};
export type FlMentorResponse = { ok: true; reply: string; usage?: { used: number; limit: number } } | Fail;

export const FL_MENTOR_MAX_QUESTION = 1200;
