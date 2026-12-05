import "server-only";
import { isSupabaseMode } from "@/lib/mode";
import { isAiMarked } from "@/config/marking";

/** n8n marking is used only when Supabase (for auth and usage) and the n8n settings are all present. */
export function aiMarkingEnabled(): boolean {
  return Boolean(isSupabaseMode && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.N8N_GRADE_URL && process.env.N8N_API_KEY);
}

/** True when this exercise will really be marked by n8n right now. */
export function willUseAi(slug: string): boolean {
  return isAiMarked(slug) && aiMarkingEnabled();
}
