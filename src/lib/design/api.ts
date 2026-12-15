// Request and response shapes for /api/design/*.
import type { Bi } from "@content/types";
import type { DGrade } from "./exercise";
import type { Project } from "./model";

export type DSubmitRequest = { exerciseId: string; variant: number; project: Project; spot?: string[]; rationale?: string; fp?: string };
export type DSubmitResponse = { ok: true; certificateId?: string | null; preview?: boolean; grade: DGrade; xpAwarded: number; bestPercent: number; attempts: number; previousPercent: number | null } | { ok: false; code: string; message: Bi };
export type DMentorMode = "chat" | "hint" | "review";
export type DMentorRequest = {
  exerciseId: string;
  variant: number;
  mode: DMentorMode;
  question: string;
  pageIdx: number;
  project: Project;
  /** a small JPEG of the current page (data URL), sent only when the mentor can see images */
  image?: string;
  taskId?: string;
  result?: { ok: boolean; code?: string };
  rationale?: string;
  lang: "en" | "ur";
  requestId?: string;
  history?: { role: "you" | "mentor"; text: string }[];
};
export type DMentorResponse = { ok: true; reply: string; saw: "image" | "description"; usage?: { used: number; limit: number } } | { ok: false; code: string; message: Bi; usage?: { used: number; limit: number } };
export const DS_MENTOR_MAX_QUESTION = 600;
export const DS_IMAGE_MAX = 220_000;
