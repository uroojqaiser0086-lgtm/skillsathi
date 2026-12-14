import "server-only";
import { createServerSupabase, createTokenSupabase } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The signed-in user for an API request, from the session cookie or an
 * "Authorization: Bearer <access token>" header (used by test scripts).
 * The token is verified by Supabase Auth, not just decoded.
 */
export async function getRequestUser(req: Request): Promise<{ id: string; email: string; client: SupabaseClient } | null> {
  const auth = req.headers.get("authorization");
  const client = auth?.toLowerCase().startsWith("bearer ") ? createTokenSupabase(auth.slice(7).trim()) : await createServerSupabase();
  const token = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : undefined;
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  // Suspended accounts (set in the admin console) can't use any API.
  const { data: prof } = await client.from("profiles").select("suspended").eq("id", data.user.id).maybeSingle();
  if (prof?.suspended) return null;
  return { id: data.user.id, email: data.user.email ?? "", client };
}
