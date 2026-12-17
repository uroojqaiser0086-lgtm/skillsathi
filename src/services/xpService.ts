"use client";
// xpService: reads every XP row the learner has earned, from all sources, as one list.
// Supabase mode: the learner's own rows (RLS). Demo mode: this browser's demo store.
import { isSupabaseMode } from "@/lib/mode";
import { myUserId } from "@/lib/myUserId";
import { browserSupabase } from "@/lib/supabase/client";
import type { XpEvent } from "@/lib/xp/ledger";
import { withDemoUser } from "./demo/store";

export async function loadXpEvents(): Promise<XpEvent[]> {
  if (!isSupabaseMode) {
    return withDemoUser((u) => [
      ...u.submissions.map((s) => ({ xp: s.xpAwarded, at: s.createdAt, source: "graded" as const })),
      ...(u.labRuns ?? []).map((r) => ({ xp: r.xpAwarded, at: r.createdAt, source: "marketing_lab" as const })),
      ...(u.freelance?.xp ?? []).map((r) => ({ xp: r.xp, at: r.createdAt, source: "freelancing" as const })),
      ...[u.excel, u.design, u.activities].flatMap((d, i) => (d?.xp ?? []).map((r) => ({ xp: r.xp, at: r.createdAt, source: "practice" as const, detail: ["excel", "canva", "activity"][i] }))),
    ]);
  }
  const sb = browserSupabase();
  const id = await myUserId();
  const [s, l, f, p] = await Promise.all([
    sb.from("exercise_submissions").select("xp_awarded, created_at").eq("user_id", id).gt("xp_awarded", 0).limit(5000),
    sb.from("lab_runs").select("xp_awarded, created_at").eq("user_id", id).gt("xp_awarded", 0).limit(5000),
    sb.from("freelance_xp").select("xp, created_at").eq("user_id", id).limit(5000),
    sb.from("practice_xp").select("lab, xp, created_at").eq("user_id", id).limit(5000),
  ]);
  const err = s.error ?? l.error ?? f.error ?? p.error;
  if (err) throw new Error(err.message);
  return [
    ...(s.data ?? []).map((r) => ({ xp: Number(r.xp_awarded), at: r.created_at as string, source: "graded" as const })),
    ...(l.data ?? []).map((r) => ({ xp: Number(r.xp_awarded), at: r.created_at as string, source: "marketing_lab" as const })),
    ...(f.data ?? []).map((r) => ({ xp: Number(r.xp), at: r.created_at as string, source: "freelancing" as const })),
    ...(p.data ?? []).map((r) => ({ xp: Number(r.xp), at: r.created_at as string, source: "practice" as const, detail: r.lab as string })),
  ];
}
