"use client";
// labService: Marketing Lab runs and the Sathi Marketing Mentor.
// Supabase mode: runs are saved by the server route (/api/lab/runs) and read back with RLS.
// Demo mode: the server only simulates; the run and its XP are kept in this browser.
import { myUserId } from "@/lib/myUserId";
import type { FbCampaignConfig } from "@content/lab";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import type { LabRunRequest, LabRunResponse, MentorRequest, MentorResponse } from "@/lib/lab/api";
import { withDemoUser } from "./demo/store";

export type LabRunSummary = {
  id: string;
  challengeSlug: string;
  businessSlug: string;
  quality: number;
  goalMet: boolean;
  xpAwarded: number;
  spend: number;
  conversions: number;
  roas: number;
  reach: number;
  createdAt: string;
};

export function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const NETWORK = { en: "Could not reach SkillSathi. Check your internet and try again.", ur: "SkillSathi tak rabta nahi hua. Internet check karke dobara koshish karein." };

async function post<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Launches a simulated campaign. Never publishes anything or spends money. */
export async function launchRun(req: LabRunRequest): Promise<LabRunResponse> {
  const r = await post<LabRunResponse>("/api/lab/runs", req);
  if (!r) return { ok: false, code: "save_failed", message: NETWORK };
  if (r.ok && !isSupabaseMode) r.xpAwarded = saveDemoRun(req, r);
  return r;
}

function saveDemoRun(req: LabRunRequest, r: Extract<LabRunResponse, { ok: true }>): number {
  return withDemoUser((u) => {
    u.labRuns ??= [];
    const prev = u.labRuns
      .filter((x) => x.challengeSlug === req.challengeSlug && (req.challengeSlug !== "fb-free-practice" || x.businessSlug === r.config.businessSlug))
      .reduce((a, x) => a + x.xpAwarded, 0);
    const xp = Math.max(0, r.xpAwarded - prev);
    u.labRuns.unshift({
      id: r.runId,
      platform: "facebook-ads",
      challengeSlug: req.challengeSlug,
      businessSlug: r.config.businessSlug,
      config: r.config,
      quality: r.result.quality,
      goalMet: r.goalMet,
      xpAwarded: xp,
      spend: r.result.spend,
      conversions: r.result.conversions,
      roas: r.result.roas,
      reach: r.result.reach,
      createdAt: new Date().toISOString(),
    });
    u.labRuns = u.labRuns.slice(0, 100);
    const today = pkDate();
    u.stats.currentStreak = nextStreak(u.stats.currentStreak, u.stats.lastActiveDate, today);
    u.stats.longestStreak = Math.max(u.stats.longestStreak, u.stats.currentStreak);
    u.stats.lastActiveDate = today;
    u.stats.totalXp += xp;
    return xp;
  });
}

type RunRow = {
  id: string;
  challenge_slug: string;
  business_slug: string;
  quality: number;
  goal_met: boolean;
  xp_awarded: number;
  created_at: string;
  spend: number | null;
  conversions: number | null;
  roas: number | null;
  reach: number | null;
};

/** The learner's own runs, newest first. */
export async function listRuns(limit = 50): Promise<LabRunSummary[]> {
  if (isSupabaseMode) {
    const { data, error } = await browserSupabase()
      .from("lab_runs")
      .select("id, challenge_slug, business_slug, quality, goal_met, xp_awarded, created_at, spend:metrics->spend, conversions:metrics->conversions, roas:metrics->roas, reach:metrics->reach")
      .eq("user_id", await myUserId())
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as RunRow[]).map((r) => ({
      id: r.id,
      challengeSlug: r.challenge_slug,
      businessSlug: r.business_slug,
      quality: r.quality,
      goalMet: r.goal_met,
      xpAwarded: r.xp_awarded,
      spend: Number(r.spend ?? 0),
      conversions: Number(r.conversions ?? 0),
      roas: Number(r.roas ?? 0),
      reach: Number(r.reach ?? 0),
      createdAt: r.created_at,
    }));
  }
  return withDemoUser((u) => (u.labRuns ?? []).slice(0, limit).map(({ config: _c, platform: _p, ...rest }) => rest));
}

/** The settings of one saved run, to open it again or edit and re-run. */
export async function getRunConfig(id: string): Promise<{ challengeSlug: string; config: FbCampaignConfig } | null> {
  if (isSupabaseMode) {
    const { data, error } = await browserSupabase().from("lab_runs").select("challenge_slug, config").eq("id", id).maybeSingle();
    if (error || !data) return null;
    return { challengeSlug: data.challenge_slug as string, config: data.config as FbCampaignConfig };
  }
  return withDemoUser((u) => {
    const r = (u.labRuns ?? []).find((x) => x.id === id);
    return r ? { challengeSlug: r.challengeSlug, config: r.config as FbCampaignConfig } : null;
  });
}

export async function askMentor(req: MentorRequest): Promise<MentorResponse> {
  const r = await post<MentorResponse>("/api/lab/mentor", req);
  return r ?? { ok: false, code: "mentor_failed", message: NETWORK };
}
