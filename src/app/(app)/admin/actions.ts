"use server";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

/** Marks a review item resolved. RLS only lets admins do this. */
export async function resolveReview(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const sb = await createServerSupabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return;
  await sb.from("review_queue").update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: u.user.id }).eq("id", id);
  revalidatePath("/admin");
}
