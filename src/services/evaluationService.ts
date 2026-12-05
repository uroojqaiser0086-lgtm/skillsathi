"use client";
// evaluationService: sends an answer to the server route /api/grade.
// The route decides who marks it: the n8n workflow (AI) for the AI-marked questions when
// configured, otherwise the simulated evaluator. The result says which one marked it.
import { isSupabaseMode } from "@/lib/mode";
import type { GradeResponse } from "@/lib/types";
import { recordDemoSubmission } from "./progressService";

export type SubmitContext = { exerciseId: string; exerciseSlug: string; lessonId: string };

/** One id per submit, so the server can recognise a repeated request (double click, flaky network). */
function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function submitAnswer(ctx: SubmitContext, answer: string, requestId: string = newRequestId()): Promise<GradeResponse> {
  let res: Response;
  try {
    res = await fetch("/api/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseSlug: ctx.exerciseSlug, answer, requestId }),
    });
  } catch {
    return { ok: false, code: "grading_failed", message: { en: "We could not mark this, please try again.", ur: "Hum is ko mark nahi kar sake, dobara koshish karein." } };
  }
  let body: GradeResponse;
  try {
    body = (await res.json()) as GradeResponse;
  } catch {
    return { ok: false, code: "grading_failed", message: { en: "We could not mark this, please try again.", ur: "Hum is ko mark nahi kar sake, dobara koshish karein." } };
  }
  if (body.ok && !isSupabaseMode) {
    // Demo mode: the server only marks. Save locally and work out XP here.
    body.xpAwarded = recordDemoSubmission({ ...ctx, answer }, body);
  }
  return body;
}
