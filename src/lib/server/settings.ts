import "server-only";
// App settings changed from the admin console (ai_enabled, ask_sathi_enabled, sequential_lessons,
// default_theme). Cached for 30 seconds per server instance.
import type { SupabaseClient } from "@supabase/supabase-js";

const cache = new Map<string, { at: number; value: unknown }>();

export async function getSetting<T>(admin: SupabaseClient, key: string, fallback: T): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 30_000) return hit.value as T;
  const { data, error } = await admin.from("app_settings").select("value").eq("key", key).maybeSingle();
  const value = error || !data ? fallback : (data.value as T);
  cache.set(key, { at: Date.now(), value });
  return value;
}

export function clearSettingsCache() {
  cache.clear();
}
