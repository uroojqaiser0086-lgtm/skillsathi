// POST /api/design/submit
// Re-grades a Design Studio attempt on the server from the learner's seed (daily briefs: the
// shared brief of today), stores it and pays XP once per exercise (daily: once per day).
import { getSetting } from "@/lib/server/settings";
import { isArchived, passMarkFor, type LabOverrides } from "@/lib/labOverrides";
import { designFingerprint } from "@/lib/design/exercise";
import { gradeDesign } from "@/lib/design/exercise";
import { isAdminPreview } from "@/lib/server/preview";
import { sanitizeProject } from "@/lib/design/model";
import { resolve } from "@/lib/design/server";
import type { DSubmitResponse } from "@/lib/design/api";
import { issueLabCertificate } from "@/lib/server/labCertificate";
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await readBody(req, 2_500_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  const r = resolve(body.exerciseId, body.variant, ctx.demo ? "demo" : ctx.userId);
  if (!r) return json<DSubmitResponse>({ ok: false, code: "bad_request", message: { en: "This brief has expired or doesn't exist. Open today's brief again.", ur: "Yeh brief khatam ho chuka ya mojood nahi. Aaj ka brief dobara kholein." } }, 400);
  const project = sanitizeProject(body.project, { dropImages: true });
  if (!project) return json<DSubmitResponse>({ ok: false, code: "bad_request", message: { en: "This design is too large or damaged. Try Reset.", ur: "Yeh design bohat bara ya kharab hai. Reset try karein." } }, 400);
  const spot = Array.isArray(body.spot) ? body.spot.filter((x): x is string => typeof x === "string").slice(0, 10).map((x) => x.slice(0, 20)) : [];
  const rationale = typeof body.rationale === "string" ? body.rationale.slice(0, 3000) : "";
  const inst = r.ex.make(r.seed);
  // Grade only the brief the page showed (element ids differ, so compare the brief and tasks).
  if (body.fp !== designFingerprint(inst)) return json<DSubmitResponse>({ ok: false, code: "version_mismatch", message: { en: "This brief changed since the page loaded, so it wasn't graded. Refresh the page and submit again (your design is saved).", ur: "Page khulne ke baad yeh brief badal gaya, is liye grade nahi hua. Page refresh karke dobara submit karein (aap ka design mehfooz hai)." } }, 409);
  let g = gradeDesign(r.ex, inst, project, { spot, rationale });
  if (ctx.demo) return json<DSubmitResponse>({ ok: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });
  if (await isAdminPreview(req, ctx.admin, ctx.userId)) return json<DSubmitResponse>({ ok: true, preview: true, grade: g, xpAwarded: 0, bestPercent: g.percent, attempts: 0, previousPercent: null });
  // Admin console → Simulations: archived exercises and pass-mark changes apply to learners.
  const ov = await getSetting<LabOverrides>(ctx.admin, "lab_overrides", {});
  if (isArchived(r.ex.id, ov)) return json<DSubmitResponse>({ ok: false, code: "archived", message: { en: "This exercise has been retired and is no longer available.", ur: "Yeh exercise band kar di gayi hai aur ab dastiyab nahi." } }, 410);
  if (ov[r.ex.id]?.passMark) g = { ...g, passed: g.percent >= passMarkFor(r.ex.id, 0, ov) && !g.tasks.some((t) => t.code === "overlap" && !t.ok) };
  const { data: prev } = await ctx.admin.from("practice_attempts").select("percent").eq("user_id", ctx.userId).eq("lab", "canva").eq("exercise_id", r.ex.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.admin.rpc("record_practice_attempt", { p_user_id: ctx.userId, p_lab: "canva", p_exercise_id: r.ex.id, p_variant: r.variant, p_percent: g.percent, p_passed: g.passed, p_result: { ...g, spot: g.spot ? { ...g.spot, picked: spot } : undefined }, p_work: project, p_insight: rationale || null, p_xp: r.ex.xp });
  if (error) {
    console.error("[design] record failed", error.message);
    await ctx.admin.from("error_log").insert({ source: "design-lab", message: error.message.slice(0, 500), user_id: ctx.userId, details: { exercise: r.ex.id } });
    return json<DSubmitResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  const row = (Array.isArray(data) ? data[0] : data) as { xp_awarded: number; best_percent: number; attempts: number } | null;
  const certificateId = g.passed && r.ex.kind === "capstone" ? await issueLabCertificate(ctx.admin, ctx.userId, "canva", r.ex.id, g.percent) : null;
  return json<DSubmitResponse>({ ok: true, certificateId, grade: g, xpAwarded: row?.xp_awarded ?? 0, bestPercent: row?.best_percent ?? g.percent, attempts: row?.attempts ?? 1, previousPercent: prev?.percent ?? null });
}
