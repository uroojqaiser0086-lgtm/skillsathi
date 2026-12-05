"use client";
// usageService: AI-marked answers used this month, and the plan (Free or Premium).
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { pkMonth } from "@/lib/dates";
import { planLimit, type PlanId } from "@/config/plans";
import type { Usage } from "@/lib/types";
import { withDemoUser } from "./demo/store";

export async function getUsage(): Promise<Usage> {
  const month = pkMonth();
  if (isSupabaseMode) {
    const sb = browserSupabase();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) throw new Error("Not signed in");
    const [{ data: counter }, { data: profile }] = await Promise.all([
      sb.from("usage_counters").select("ai_marked_count").eq("user_id", u.user.id).eq("month", month).maybeSingle(),
      sb.from("profiles").select("plan").eq("id", u.user.id).single(),
    ]);
    const plan = (profile?.plan ?? "free") as PlanId;
    return { month, used: counter?.ai_marked_count ?? 0, limit: planLimit(plan), plan };
  }
  return withDemoUser((d) => ({ month, used: d.usage[month] ?? 0, limit: planLimit(d.profile.plan), plan: d.profile.plan }));
}

/** Test mode only: switch plan without payment. The server does the write. */
export async function setPlanTestMode(plan: PlanId): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseMode) {
    const res = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
    const body = await res.json().catch(() => ({}));
    return res.ok ? { ok: true } : { ok: false, error: body?.error ?? "Could not change plan" };
  }
  withDemoUser((d) => {
    d.profile.plan = plan;
  });
  return { ok: true };
}
