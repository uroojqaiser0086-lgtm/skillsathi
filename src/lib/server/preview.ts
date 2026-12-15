// Admin Preview Mode, server side. Admins get preview (everything unlocked, nothing recorded) by
// default; the ss_admin_preview=0 cookie switches it off to see the learner experience. We re-check
// profiles.is_admin on every call, so a learner gets nothing extra whatever cookie they send.
// While previewing, work is graded but never recorded, so no XP, achievements, completion or certificates.
import type { SupabaseClient } from "@supabase/supabase-js";

export const PREVIEW_COOKIE = "ss_admin_preview";

export function previewRequested(req: Request): boolean {
  const c = req.headers.get("cookie") ?? "";
  return !c.split(/;\s*/).some((x) => x === `${PREVIEW_COOKIE}=0`);
}

export async function isAdminPreview(req: Request, admin: SupabaseClient, userId: string): Promise<boolean> {
  if (!previewRequested(req)) return false;
  const { data } = await admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}
