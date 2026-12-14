"use server";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { audit, requireAdmin } from "@/lib/server/adminGuard";

const VERDICTS = ["correct", "partly", "incorrect", "unsure"];

/**
 * Resolves a review item and records the admin's own verdict (and an optional note).
 * The verdict is the human label used to measure how often the AI agrees with a person.
 * RLS only lets admins do this.
 */
export async function resolveReview(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const verdict = String(formData.get("admin_verdict") ?? "");
  const note = String(formData.get("admin_note") ?? "").trim().slice(0, 1000);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !VERDICTS.includes(verdict)) return;
  const sb = await createServerSupabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return;
  await sb
    .from("review_queue")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: u.user.id, admin_verdict: verdict, admin_note: note || null })
    .eq("id", id);
  const ctx = await requireAdmin();
  if (ctx) await audit(ctx, "review.resolve", "review", id, { verdict });
  revalidatePath("/admin");
}
