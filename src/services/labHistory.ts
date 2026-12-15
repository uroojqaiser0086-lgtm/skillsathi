"use client";
// Every practical-lab attempt (all labs), newest first, with what went wrong. Used by History
// and the Mistake Gym. Supabase: the learner's own rows (RLS). Demo: this browser's store.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { Bi } from "@content/types";
import { catItem } from "@/lib/portfolio/catalog";
import { missesFrom } from "@/lib/labs/misses";
import { withDemoUser } from "./demo/store";

export type LabAttempt = { id: string; lab: string; percent: number; passed: boolean; at: string; misses: Bi[] };

const labOfDemo = (id: string, fallback: string) => catItem(id)?.lab ?? (id.startsWith("mk-") ? "marketing" : id.startsWith("fl-") ? "freelance" : id.startsWith("cx-") || id.startsWith("wk-") ? "cross" : fallback);

export async function loadLabAttempts(limit = 300): Promise<LabAttempt[]> {
  if (!isSupabaseMode) {
    return withDemoUser((u) => {
      const rows: LabAttempt[] = [];
      for (const [lab, store] of [["excel", u.excel], ["canva", u.design], ["auto", u.activities]] as const)
        for (const a of store?.attempts ?? []) rows.push({ id: a.exerciseId, lab: lab === "auto" ? labOfDemo(a.exerciseId, "cross") : lab, percent: a.percent, passed: a.passed, at: a.createdAt, misses: a.misses ?? [] });
      return rows.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
    });
  }
  const { data, error } = await browserSupabase().from("practice_attempts").select("lab, exercise_id, percent, passed, created_at, result").eq("user_id", await myUserId()).neq("lab", "learn").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ id: r.exercise_id, lab: r.lab, percent: r.percent, passed: r.passed, at: r.created_at, misses: r.passed ? [] : missesFrom(r.result) }));
}

/** Lab exercises tried but not passed yet (latest misses first), repeated mistakes, and how many were fixed. */
export function labGym(rows: LabAttempt[]) {
  const byId = new Map<string, LabAttempt[]>();
  for (const r of rows) byId.set(r.id, [...(byId.get(r.id) ?? []), r]); // newest first
  const open: { id: string; lab: string; best: number; attempts: number; misses: Bi[]; at: string }[] = [];
  let fixed = 0;
  for (const [id, list] of byId) {
    if (list.some((x) => x.passed)) {
      if (list.some((x) => !x.passed)) fixed++;
      continue;
    }
    open.push({ id, lab: list[0].lab, best: Math.max(...list.map((x) => x.percent)), attempts: list.length, misses: list[0].misses, at: list[0].at });
  }
  const count = new Map<string, { b: Bi; n: number }>();
  for (const r of rows) if (!r.passed) for (const m of r.misses) count.set(m.en, { b: m, n: (count.get(m.en)?.n ?? 0) + 1 });
  const repeated = [...count.values()].filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 5);
  return { open: open.sort((a, b) => b.at.localeCompare(a.at)), fixed, repeated };
}
