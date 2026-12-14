// Admin Preview Mode, server side. The ss_admin_preview cookie is only a request: we re-check
// profiles.is_admin on every call, so a learner who sets the cookie gets nothing extra.
// While previewing, work is graded but never recorded, so no XP, achievements, completion or certificates.
import type { SupabaseClient } from "@supabase/supabase-js";

export const PREVIEW_COOKIE = "ss_admin_preview";

export function previewRequested(req: Request): boolean {
  const c = req.headers.get("cookie") ?? "";
  return c.split(/;\s*/).some((x) => x === `${PREVIEW_COOKIE}=1`);
}

export async function isAdminPreview(req: Request, admin: SupabaseClient, userId: string): Promise<boolean> {
  if (!previewRequested(req)) return false;
  const { data } = await admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}
