// PUT /api/freelance/profile  { profile }
// Saves the learner's freelancer profile (cleaned and size-limited on the server) and awards
// the one-time "profile complete" XP when it reaches 80%.
import { context, json, logError, MSG, readBody } from "@/lib/server/freelance";
import { isAdminPreview } from "@/lib/server/preview";
import { sanitizeProfile } from "@/lib/freelance/model";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { FL_XP } from "@/lib/freelance/xp";
import type { ProfileSaveResponse } from "@/lib/freelance/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(req: Request) {
  const b = await readBody(req, 40_000);
  if (!b.ok) return b.res;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;

  const profile = sanitizeProfile(b.body.profile);
  if (!profile.displayName) return json<ProfileSaveResponse>({ ok: false, code: "bad_request", message: { en: "Add your name.", ur: "Apna naam likhein." } }, 400);
  const report = checkProfile(profile);
  const earns = report.completeness >= FL_XP.profileThreshold;

  if (ctx.demo) return json<ProfileSaveResponse>({ ok: true, profile, completeness: report.completeness, quality: report.quality, xpAwarded: earns ? FL_XP.profileComplete : 0 });

  const { error } = await ctx.admin
    .from("freelance_profiles")
    .upsert({ user_id: ctx.userId, profile, completeness: report.completeness, quality: report.quality, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) {
    await logError(ctx, "profile save failed: " + error.message);
    return json<ProfileSaveResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  let xp = 0;
  if (earns && !(await isAdminPreview(req, ctx.admin, ctx.userId))) {
    const { data, error: xpErr } = await ctx.admin.rpc("award_freelance_xp", { p_user_id: ctx.userId, p_kind: "profile_complete", p_ref: "profile", p_xp: FL_XP.profileComplete });
    if (xpErr) await logError(ctx, "profile xp failed: " + xpErr.message);
    else xp = Number(data ?? 0);
  }
  return json<ProfileSaveResponse>({ ok: true, profile, completeness: report.completeness, quality: report.quality, xpAwarded: xp });
}
