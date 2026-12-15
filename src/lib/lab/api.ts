// Request and response shapes for the Marketing Lab routes (shared by browser and server).
import type { Bi, FbCampaignConfig } from "@content/lab";
import type { Analysis } from "./analyse";
import type { Issue } from "./fbConfig";
import type { GoalCheck, SimResult } from "./simulate";

export type LabRunRequest = { requestId: string; challengeSlug: string; businessSlug: string; config: FbCampaignConfig };

export type LabRunResponse =
  | {
      ok: true;
      runId: string;
      config: FbCampaignConfig;
      result: SimResult;
      analysis: Analysis;
      goals: GoalCheck[];
      goalMet: boolean;
      xpAwarded: number;
      duplicate: boolean;
      /** Admin Preview: nothing was saved. */
      preview?: boolean;
    }
  | { ok: false; code: "unauthorized" | "bad_request" | "invalid_campaign" | "save_failed"; message: Bi; issues?: Issue[] };

export type MentorStep = "business" | "campaign" | "adset" | "ad" | "review" | "results";

export type MentorRequest = {
  requestId: string;
  question: string;
  lang: "en" | "ur";
  step: MentorStep;
  challengeSlug: string;
  businessSlug: string;
  config: FbCampaignConfig;
  /** True when the learner is looking at results; the server recomputes them. */
  launched: boolean;
  /** The last few messages, so follow-up questions make sense (max 6, trimmed on the server). */
  history?: { role: "you" | "mentor"; text: string }[];
};

export type MentorResponse =
  | { ok: true; reply: string; usage: { used: number; limit: number } }
  | {
      ok: false;
      code: "unauthorized" | "bad_request" | "limit_reached" | "rate_limited" | "ai_unavailable" | "duplicate" | "mentor_offline" | "mentor_failed" | "guard_error";
      message: Bi;
      retryAfterS?: number;
      usage?: { used: number; limit: number };
    };

export const MENTOR_MAX_QUESTION = 1200;
