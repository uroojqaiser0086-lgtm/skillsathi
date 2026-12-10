// Issues a capstone certificate the first time a learner passes a lab capstone. Best effort:
// a failure here never blocks saving the attempt.
import type { SupabaseClient } from "@supabase/supabase-js";

export async function issueLabCertificate(admin: SupabaseClient, userId: string, lab: string, exerciseId: string, score: number): Promise<string | null> {
  try {
    const { data: have } = await admin.from("lab_certificates").select("id").eq("user_id", userId).eq("lab", lab).maybeSingle();
    if (have) return have.id as string;
    const { data: prof } = await admin.from("profiles").select("full_name").eq("id", userId).single();
    const { data, error } = await admin.from("lab_certificates").insert({ user_id: userId, lab, exercise_id: exerciseId, full_name: (prof?.full_name || "SkillSathi learner").slice(0, 120), score: Math.round(score) }).select("id").single();
    if (error) return null;
    return data.id as string;
  } catch {
    return null;
  }
}
