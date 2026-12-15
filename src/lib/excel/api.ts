// Request and response shapes for /api/excel/*.
import type { Bi } from "@content/types";
import type { Grade } from "./exercise";
import type { Workbook } from "./engine";

export type SubmitRequest = { exerciseId: string; variant: number; workbook: Workbook; insight?: string; fp?: string };
export type SubmitResponse =
  | { ok: true; certificateId?: string | null; preview?: boolean; grade: Grade; xpAwarded: number; bestPercent: number; attempts: number; previousPercent: number | null }
  | { ok: false; code: string; message: Bi };

export type MentorMode = "chat" | "hint" | "review";
export type MentorRequest = {
  exerciseId: string;
  variant: number;
  mode: MentorMode;
  question: string;
  taskId?: string;
  /** the learner's formulas and values around the task (address → input and shown value) */
  cells?: { at: string; input: string; shown: string }[];
  /** latest check result for the task, from the browser (Sathi only uses it to explain) */
  result?: { ok: boolean; code?: string; got?: string };
  insight?: string;
  grade?: { percent: number; criteria: { name: string; percent: number }[] };
  lang: "en" | "ur";
  requestId?: string;
  history?: { role: "you" | "mentor"; text: string }[];
};
export type MentorResponse = { ok: true; reply: string; usage?: { used: number; limit: number } } | { ok: false; code: string; message: Bi; usage?: { used: number; limit: number } };

export const XL_MENTOR_MAX_QUESTION = 600;
