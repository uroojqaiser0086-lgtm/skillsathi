// POST /api/freelance/saved  { jobSlug, saved }   Save or unsave a job (simulated job board).
import { getJob } from "@content/freelance";
import { context, json, logError, MSG, readBody } from "@/lib/server/freelance";
import type { SavedJobResponse } from "@/lib/freelance/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await readBody(req, 2_000);
  if (!b.ok) return b.res;
  const slug = typeof b.body.jobSlug === "string" ? b.body.jobSlug : "";
  if (!getJob(slug)) return json<SavedJobResponse>({ ok: false, code: "bad_request", message: { en: "Unknown job.", ur: "Na-maloom job." } }, 400);
  const saved = b.body.saved === true;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo) return json<SavedJobResponse>({ ok: true, saved });

  const { error } = saved
    ? await ctx.admin.from("freelance_saved_jobs").upsert({ user_id: ctx.userId, job_slug: slug }, { onConflict: "user_id,job_slug", ignoreDuplicates: true })
    : await ctx.admin.from("freelance_saved_jobs").delete().eq("user_id", ctx.userId).eq("job_slug", slug);
  if (error) {
    await logError(ctx, "saved job failed: " + error.message);
    return json<SavedJobResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  return json<SavedJobResponse>({ ok: true, saved });
}
