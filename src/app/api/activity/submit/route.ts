// POST /api/activity/submit
// Re-grades a practice activity (Marketing Lab expansion, Freelancing practice, cross-course)
// from the learner's seed, stores the attempt and pays XP once per activity.
import { getSetting } from "@/lib/server/settings";
import { isArchived, passMarkFor, type LabOverrides } from "@/lib/labOverrides";
import { fingerprint } from "@/lib/lab/random";
import { instanceFor } from "@/lib/activity/instance";
import { isAdminPreview } from "@/lib/server/preview";
import { getActivity, weeklyOpen } from "@content/activities";
import { cleanAnswers, gradeActivity } from "@/lib/activity/grade";
import type { ASubmitResponse } from "@/lib/activity/api";
import { reviewIdeas } from "@/lib/server/ideaMarker";
import { issueLabCertificate } from "@/lib/server/labCertificate";
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const b = await readBody(req, 120_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const act = typeof body.activityId === "string" ? getActivity(body.activityId) : undefined;
  const variant = Number(body.variant);
  if (!act || !Number.isInteger(variant) || variant < 0 || variant > 10000) return json<ASubmitResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  if (!weeklyOpen(act.id)) return json<ASubmitResponse>({ ok: false, code: "closed", message: { en: "This weekly challenge has closed. Try this week's challenge instead.", ur: "Yeh hafta war challenge band ho chuka. Is hafte ka challenge try karein." } }, 400);
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  const inst = instanceFor(act, ctx.demo ? "demo" : ctx.userId, variant);
  // Grade only the version the page showed: if the page sent a fingerprint, it must match.
  if (body.fp !== fingerprint(inst)) {
    if (!ctx.demo) await ctx.admin.from("error_log").insert({ source: "activity", message: "version mismatch between page and server", user_id: ctx.userId, details: { activity: act.id, variant, page: body.fp, server: fingerprint(inst), ua: req.headers.get("user-agent")?.slice(0, 200) ?? null } });
    return json<ASubmitResponse>({ ok: false, code: "version_mismatch", message: { en: "This exercise changed since the page loaded, so it wasn't graded. Refresh the page and submit again (your answers are saved).", ur: "Page khulne ke baad yeh exercise badal gayi, is liye grade nahi hui. Page refresh karke dobara submit karein (aap ke jawab mehfooz hain)." } }, 409);
  }
  const answers = cleanAnswers(inst, body.answers);
  let g = gradeActivity(act, inst, answers);
  if (ctx.demo) return json<ASubmitResponse>({ ok: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });
  // Rules say pass: one more look at tables of ideas, by meaning (weak or off-topic ideas don't pass).
  const reviewed = await reviewIdeas(ctx.admin, ctx.userId, act, inst, answers, g);
  if (!reviewed.ok) return json<ASubmitResponse>({ ok: false, code: "rate_limited", message: reviewed.message }, reviewed.status);
  g = reviewed.grade;
  if (await isAdminPreview(req, ctx.admin, ctx.userId)) return json<ASubmitResponse>({ ok: true, preview: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });
  // Admin console → Simulations: archived exercises and pass-mark changes apply to learners.
  const ov = await getSetting<LabOverrides>(ctx.admin, "lab_overrides", {});
  if (isArchived(act.id, ov)) return json<ASubmitResponse>({ ok: false, code: "archived", message: { en: "This exercise has been retired and is no longer available.", ur: "Yeh exercise band kar di gayi hai aur ab dastiyab nahi." } }, 410);
  if (ov[act.id]?.passMark) g = { ...g, passed: g.percent >= passMarkFor(act.id, 0, ov) && !g.blocked };
  const { data: prev } = await ctx.admin.from("practice_attempts").select("percent").eq("user_id", ctx.userId).eq("lab", act.lab).eq("exercise_id", act.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.admin.rpc("record_practice_attempt", { p_user_id: ctx.userId, p_lab: act.lab, p_exercise_id: act.id, p_variant: variant, p_percent: g.percent, p_passed: g.passed, p_result: g, p_work: answers, p_insight: null, p_xp: act.xp });
  if (error) {
    console.error("[activity] record failed", error.message);
    await ctx.admin.from("error_log").insert({ source: "activity", message: error.message.slice(0, 500), user_id: ctx.userId, details: { activity: act.id } });
    return json<ASubmitResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  const row = (Array.isArray(data) ? data[0] : data) as { xp_awarded: number; best_percent: number; attempts: number } | null;
  const certificateId = g.passed && act.kind === "capstone" ? await issueLabCertificate(ctx.admin, ctx.userId, act.lab, act.id, g.percent) : null;
  return json<ASubmitResponse>({ ok: true, certificateId, grade: g, xpAwarded: row?.xp_awarded ?? 0, bestPercent: row?.best_percent ?? g.percent, attempts: row?.attempts ?? 1, previousPercent: prev?.percent ?? null });
}
