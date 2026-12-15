import type { Bi } from "@content/types";
import type { ActGrade, Answers } from "./types";

export type ASubmitRequest = { activityId: string; variant: number; answers: Answers; fp?: string };
export type ASubmitResponse = { ok: true; certificateId?: string | null; preview?: boolean; grade: ActGrade; xpAwarded: number; bestPercent: number; attempts: number; previousPercent: number | null } | { ok: false; code: string; message: Bi };
export type AMentorRequest = { activityId: string; variant: number; mode: "chat" | "hint" | "review"; question: string; itemId?: string; answers?: Answers; lang: "en" | "ur"; requestId?: string; history?: { role: "you" | "mentor"; text: string }[] };
export type AMentorResponse = { ok: true; reply: string; usage?: { used: number; limit: number } } | { ok: false; code: string; message: Bi; usage?: { used: number; limit: number } };
