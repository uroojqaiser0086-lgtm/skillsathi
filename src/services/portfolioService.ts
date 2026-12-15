"use client";
// My Portfolio: best attempts across every lab, freelancing results, and the public/private
// settings. Reads are the learner's own rows; settings are saved through /api/portfolio.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { Bi } from "@content/types";
import { catItem } from "@/lib/portfolio/catalog";
import type { Best } from "@/lib/portfolio/report";
import { withDemoUser } from "./demo/store";

type Row = { lab: string; exercise_id: string; percent: number; passed: boolean; created_at: string };

function fold(rows: Row[]): Record<string, Best> {
  const out: Record<string, Best> = {};
  for (const r of rows) {
    const b = (out[r.exercise_id] ??= { id: r.exercise_id, lab: r.lab, best: 0, passed: false, attempts: 0, lastAt: r.created_at });
    b.best = Math.max(b.best, r.percent);
    b.passed ||= r.passed;
    b.attempts++;
    if (r.created_at > b.lastAt) b.lastAt = r.created_at;
  }
  return out;
}

export async function loadAllBest(): Promise<Record<string, Best>> {
  if (!isSupabaseMode) {
    return withDemoUser((u) => {
      const rows: Row[] = [];
      const push = (lab: string, xs: { exerciseId: string; percent: number; passed: boolean; createdAt: string }[] | undefined) => xs?.forEach((a) => rows.push({ lab: lab === "auto" ? catItem(a.exerciseId)?.lab ?? (a.exerciseId.startsWith("wk-") ? "weekly" : "other") : lab, exercise_id: a.exerciseId, percent: a.percent, passed: a.passed, created_at: a.createdAt }));
      push("excel", u.excel?.attempts);
      push("canva", u.design?.attempts);
      push("auto", u.activities?.attempts);
      return fold(rows);
    });
  }
  const { data, error } = await browserSupabase().from("practice_attempts").select("lab, exercise_id, percent, passed, created_at").eq("user_id", await myUserId()).neq("lab", "learn").order("created_at", { ascending: false }).limit(3000);
  if (error) throw new Error(error.message);
  return fold((data ?? []) as Row[]);
}

export type PortfolioSettings = { slug: string; isPublic: boolean; headline: string; bio: string; hidden: string[] };
const DEMO_KEY = "ss-portfolio-demo";

export async function loadPortfolio(): Promise<PortfolioSettings | null> {
  if (!isSupabaseMode) {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      return raw ? (JSON.parse(raw) as PortfolioSettings) : null;
    } catch {
      return null;
    }
  }
  const { data, error } = await browserSupabase().from("portfolios").select("slug, is_public, headline, bio, hidden").eq("user_id", await myUserId()).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { slug: data.slug, isPublic: data.is_public, headline: data.headline, bio: data.bio, hidden: data.hidden ?? [] } : null;
}

export type SaveRes = { ok: true; settings: PortfolioSettings } | { ok: false; code: string; message: Bi };
export async function savePortfolio(s: Partial<PortfolioSettings>): Promise<SaveRes> {
  if (!isSupabaseMode) {
    const cur = (await loadPortfolio()) ?? { slug: "demo-learner", isPublic: false, headline: "", bio: "", hidden: [] };
    const next = { ...cur, ...s, isPublic: false };
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(next));
    } catch {}
    return { ok: true, settings: next };
  }
  try {
    const r = await fetch("/api/portfolio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    return (await r.json()) as SaveRes;
  } catch {
    return { ok: false, code: "network", message: { en: "Could not reach SkillSathi. Try again.", ur: "SkillSathi tak rabta nahi hua. Dobara koshish karein." } };
  }
}
