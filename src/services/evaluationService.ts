"use client";
// evaluationService: sends an answer to the server route /api/grade.
// The route decides who marks it: the n8n workflow (AI) for x1-x3 and s1-s3 when
// configured, otherwise the simulated evaluator. The result says which one marked it.
import { isSupabaseMode } from "@/lib/mode";
import type { GradeResponse } from "@/lib/types";
import { recordDemoSubmission } from "./progressService";

export type SubmitContext = { exerciseId: string; exerciseSlug: string; lessonId: string };

export async function submitAnswer(ctx: SubmitContext, answer: string): Promise<GradeResponse> {
  let res: Response;
  try {
    res = await fetch("/api/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseSlug: ctx.exerciseSlug, answer }),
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
