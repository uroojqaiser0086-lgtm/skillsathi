// POST /api/excel/submit
// Re-grades an Excel Lab attempt on the server: rebuilds the exercise from the learner's own
// seed, cleans the submitted workbook, runs the deterministic checks, stores the attempt and
// pays XP once per exercise (first pass). The browser's own result is never trusted.
import { getSetting } from "@/lib/server/settings";
import { isArchived, passMarkFor, type LabOverrides } from "@/lib/labOverrides";
import { fingerprint } from "@/lib/lab/random";
import { dailyOpen, getExercise } from "@content/excel-lab";
import { isAdminPreview } from "@/lib/server/preview";
import { grade, seedFor } from "@/lib/excel/exercise";
import { sanitizeWorkbook } from "@/lib/excel/sanitize";
import type { SubmitResponse } from "@/lib/excel/api";
import { issueLabCertificate } from "@/lib/server/labCertificate";
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await readBody(req, 900_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const ex = typeof body.exerciseId === "string" ? getExercise(body.exerciseId) : undefined;
  const variant = Number(body.variant);
  if (!ex || !Number.isInteger(variant) || variant < 0 || variant > 10000) return json<SubmitResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  if (!dailyOpen(ex.id)) return json<SubmitResponse>({ ok: false, code: "bad_request", message: { en: "This daily task has closed. Try today's task.", ur: "Yeh daily kaam band ho gaya. Aaj ka kaam try karein." } }, 400);
  const wb = sanitizeWorkbook(body.workbook);
  if (!wb) return json<SubmitResponse>({ ok: false, code: "bad_request", message: { en: "This workbook is too large or damaged. Try Reset.", ur: "Yeh workbook bohat bari ya kharab hai. Reset try karein." } }, 400);
  const insight = typeof body.insight === "string" ? body.insight.slice(0, 3000) : "";

  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  const userKey = ctx.demo ? "demo" : ctx.userId;
  const inst = ex.make(seedFor(userKey, ex.id, variant));
  if (body.fp !== fingerprint(inst)) return json<SubmitResponse>({ ok: false, code: "version_mismatch", message: { en: "This exercise changed since the page loaded, so it wasn't graded. Refresh the page and submit again (your answers are saved).", ur: "Page khulne ke baad yeh exercise badal gayi, is liye grade nahi hui. Page refresh karke dobara submit karein (aap ke jawab mehfooz hain)." } }, 409);
  let g;
  try {
    g = grade(ex, inst, wb, insight);
  } catch (e) {
    console.error("[excel] grading failed", e);
    return json<SubmitResponse>({ ok: false, code: "grade_failed", message: { en: "We couldn't check this attempt. Please try again.", ur: "Yeh attempt check nahi ho saki. Dobara koshish karein." } }, 500);
  }
  if (ctx.demo) return json<SubmitResponse>({ ok: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });

  if (await isAdminPreview(req, ctx.admin, ctx.userId)) return json<SubmitResponse>({ ok: true, preview: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });
  // Admin console → Simulations: archived exercises and pass-mark changes apply to learners.
  const ov = await getSetting<LabOverrides>(ctx.admin, "lab_overrides", {});
  if (isArchived(ex.id, ov)) return json<SubmitResponse>({ ok: false, code: "archived", message: { en: "This exercise has been retired and is no longer available.", ur: "Yeh exercise band kar di gayi hai aur ab dastiyab nahi." } }, 410);
  if (ov[ex.id]?.passMark) g = { ...g, passed: g.percent >= passMarkFor(ex.id, 0, ov) };
  const { data: prev } = await ctx.admin.from("practice_attempts").select("percent").eq("user_id", ctx.userId).eq("lab", "excel").eq("exercise_id", ex.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.admin.rpc("record_practice_attempt", {
    p_user_id: ctx.userId,
    p_lab: "excel",
    p_exercise_id: ex.id,
    p_variant: variant,
    p_percent: g.percent,
    p_passed: g.passed,
    p_result: g,
    p_work: wb,
    p_insight: insight || null,
    p_xp: ex.xp,
  });
  if (error) {
    console.error("[excel] record failed", error.message);
    await ctx.admin.from("error_log").insert({ source: "excel-lab", message: error.message.slice(0, 500), user_id: ctx.userId, details: { exercise: ex.id } });
    return json<SubmitResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  const row = (Array.isArray(data) ? data[0] : data) as { xp_awarded: number; best_percent: number; attempts: number } | null;
  const certificateId = g.passed && ex.kind === "capstone" ? await issueLabCertificate(ctx.admin, ctx.userId, "excel", ex.id, g.percent) : null;
  return json<SubmitResponse>({ ok: true, certificateId, grade: g, xpAwarded: row?.xp_awarded ?? 0, bestPercent: row?.best_percent ?? g.percent, attempts: row?.attempts ?? 1, previousPercent: prev?.percent ?? null });
}
