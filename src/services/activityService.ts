"use client";
// activityService: practice activities (Marketing Lab expansion, Freelancing practice, cross-course).
// Supabase mode: attempts are re-graded and stored by /api/excel/submit; reads use the learner's
// own rows (RLS). Demo mode: the server grades; attempts and XP stay in this browser.
// Drafts (the workbook in progress) autosave to this browser's storage.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import type { Bi } from "@content/types";
import type { Answers } from "@/lib/activity/types";
import type { AMentorRequest as MentorRequest, AMentorResponse as MentorResponse, ASubmitRequest as SubmitRequest, ASubmitResponse as SubmitResponse } from "@/lib/activity/api";
import { getActivity as getExercise } from "@content/activities";
import { missesFrom } from "@/lib/labs/misses";
import { withDemoUser, type DemoPractice } from "./demo/store";

export type ActProgress = Record<string, { best: number; passed: boolean; attempts: number; lastAt: string; codes: string[] }>;
export type ActState = { progress: ActProgress; xp: { ref: string; xp: number; createdAt: string }[] };

export const NETWORK: Bi = { en: "Could not reach SkillSathi. Check your internet and try again.", ur: "SkillSathi tak rabta nahi hua. Internet check karke dobara koshish karein." };

function demo<T>(fn: (d: DemoPractice) => T): T {
  return withDemoUser((u) => {
    u.activities ??= { attempts: [], xp: [] };
    return fn(u.activities);
  });
}

function fold(rows: { exercise_id: string; percent: number; passed: boolean; created_at: string; codes?: string[] }[]): ActProgress {
  const out: ActProgress = {};
  for (const r of rows) {
    const p = (out[r.exercise_id] ??= { best: 0, passed: false, attempts: 0, lastAt: r.created_at, codes: [] });
    p.best = Math.max(p.best, r.percent);
    p.passed ||= r.passed;
    p.attempts++;
    if (r.created_at > p.lastAt) p.lastAt = r.created_at;
    if (r.codes) p.codes.push(...r.codes);
  }
  return out;
}

export async function loadActivityState(lab: string): Promise<ActState> {
  if (!isSupabaseMode) {
    return demo((d) => ({ progress: fold(d.attempts.filter((a) => getExercise(a.exerciseId)?.lab === lab).map((a) => ({ exercise_id: a.exerciseId, percent: a.percent, passed: a.passed, created_at: a.createdAt, codes: a.codes }))), xp: d.xp }));
  }
  const sb = browserSupabase();
  const [a, x] = await Promise.all([
    sb.from("practice_attempts").select("exercise_id, percent, passed, created_at").eq("user_id", await myUserId()).eq("lab", lab).order("created_at", { ascending: false }).limit(500),
    sb.from("practice_xp").select("ref, xp, created_at").eq("user_id", await myUserId()).eq("lab", lab),
  ]);
  if (a.error || x.error) throw new Error(a.error?.message ?? x.error?.message);
  return { progress: fold(a.data ?? []), xp: (x.data ?? []).map((r) => ({ ref: r.ref, xp: r.xp, createdAt: r.created_at })) };
}

export async function submitAttempt(req: SubmitRequest): Promise<SubmitResponse> {
  let res: SubmitResponse;
  try {
    const r = await fetch("/api/activity/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    res = (await r.json()) as SubmitResponse;
  } catch {
    return { ok: false, code: "network", message: NETWORK };
  }
  if (res.ok && !isSupabaseMode) {
    const ex = getExercise(req.activityId);
    const g = res.grade;
    res = demo((d) => {
      const prev = d.attempts.filter((a) => a.exerciseId === req.activityId);
      const previousPercent = prev.length ? prev[prev.length - 1].percent : null;
      let xpAwarded = 0;
      if (g.passed && ex && !d.xp.some((x) => x.ref === req.activityId)) {
        xpAwarded = ex.xp;
        d.xp.push({ ref: req.activityId, xp: ex.xp, createdAt: new Date().toISOString() });
      }
      d.attempts.push({ exerciseId: req.activityId, variant: req.variant, percent: g.percent, passed: g.passed, xpAwarded, createdAt: new Date().toISOString(), codes: [], misses: g.passed ? [] : missesFrom(g) });
      if (d.attempts.length > 300) d.attempts.splice(0, d.attempts.length - 300);
      return { ok: true as const, grade: g, xpAwarded, bestPercent: Math.max(g.percent, ...prev.map((a) => a.percent)), attempts: prev.length + 1, previousPercent };
    });
    if (res.ok) {
      const xp = res.xpAwarded;
      withDemoUser((u) => {
        const today = pkDate();
        u.stats.currentStreak = nextStreak(u.stats.currentStreak, u.stats.lastActiveDate, today);
        u.stats.longestStreak = Math.max(u.stats.longestStreak, u.stats.currentStreak);
        u.stats.lastActiveDate = today;
        u.stats.totalXp += xp;
      });
    }
  }
  return res;
}

export async function askActivityMentor(req: MentorRequest): Promise<MentorResponse> {
  try {
    const r = await fetch("/api/activity/mentor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    return (await r.json()) as MentorResponse;
  } catch {
    return { ok: false, code: "network", message: NETWORK };
  }
}

// ---------------------------------------------------------------- drafts and dataset variants (this browser)
const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};
export const getVariant = (userKey: string, ex: string) => safe(() => Number(localStorage.getItem(`act-variant:${userKey}:${ex}`) ?? 0) || 0, 0);
export const setVariant = (userKey: string, ex: string, v: number) => safe(() => localStorage.setItem(`act-variant:${userKey}:${ex}`, String(v)), undefined);
export type Draft = { answers: Answers; savedAt: string };
export const loadDraft = (userKey: string, ex: string, v: number): Draft | null =>
  safe(() => {
    const d = JSON.parse(localStorage.getItem(`act-draft:${userKey}:${ex}:${v}`) ?? "null") as Draft | null;
    return d && d.answers && typeof d.answers === "object" ? d : null;
  }, null);
export const saveDraft = (userKey: string, ex: string, v: number, d: Draft) => safe(() => localStorage.setItem(`act-draft:${userKey}:${ex}:${v}`, JSON.stringify(d)), undefined);
export const clearDraft = (userKey: string, ex: string, v: number) => safe(() => localStorage.removeItem(`act-draft:${userKey}:${ex}:${v}`), undefined);
