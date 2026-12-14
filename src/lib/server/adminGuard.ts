import "server-only";
// Admin console guard: the signed-in user must have profiles.is_admin (checked on the server on
// every action). Reads and writes then use the service role; every change is audited.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminSupabase, createServerSupabase } from "@/lib/supabase/server";

export type AdminCtx = { adminId: string; db: SupabaseClient };

export async function requireAdmin(): Promise<AdminCtx | null> {
  const sb = await createServerSupabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const db = createAdminSupabase();
  if (!db) return null;
  const { data } = await db.from("profiles").select("is_admin, suspended").eq("id", u.user.id).maybeSingle();
  if (!data?.is_admin || data.suspended) return null;
  return { adminId: u.user.id, db };
}

export async function audit(ctx: AdminCtx, action: string, targetType: string | null, targetId: string | null, details: Record<string, unknown> = {}) {
  await ctx.db.from("admin_audit_log").insert({ admin_id: ctx.adminId, action, target_type: targetType, target_id: targetId, details });
}
