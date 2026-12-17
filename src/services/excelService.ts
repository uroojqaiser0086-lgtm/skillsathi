"use client";
// excelService: the Excel Analytics Lab's data in the browser.
// Supabase mode: attempts are re-graded and stored by /api/excel/submit; reads use the learner's
// own rows (RLS). Demo mode: the server grades; attempts and XP stay in this browser.
// Drafts (the workbook in progress) autosave to this browser's storage.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import type { Bi } from "@content/types";
import type { Workbook } from "@/lib/excel/engine";
import type { MentorRequest, MentorResponse, SubmitRequest, SubmitResponse } from "@/lib/excel/api";
import { getExercise } from "@content/excel-lab";
import { sanitizeWorkbook } from "@/lib/excel/sanitize";
import { missesFrom } from "@/lib/labs/misses";
import { withDemoUser, type DemoPractice } from "./demo/store";

export type XlProgress = Record<string, { best: number; passed: boolean; attempts: number; lastAt: string; codes: string[] }>;
export type XlState = { progress: XlProgress; xp: { ref: string; xp: number; createdAt: string }[] };

export const NETWORK: Bi = { en: "Could not reach SkillSathi. Check your internet and try again.", ur: "SkillSathi tak rabta nahi hua. Internet check karke dobara koshish karein." };

function demo<T>(fn: (d: DemoPractice) => T): T {
  return withDemoUser((u) => {
    u.excel ??= { attempts: [], xp: [] };
    return fn(u.excel);
  });
}

function fold(rows: { exercise_id: string; percent: number; passed: boolean; created_at: string; codes?: string[] }[]): XlProgress {
  const out: XlProgress = {};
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

export async function loadExcelState(): Promise<XlState> {
  if (!isSupabaseMode) {
    return demo((d) => ({ progress: fold(d.attempts.map((a) => ({ exercise_id: a.exerciseId, percent: a.percent, passed: a.passed, created_at: a.createdAt, codes: a.codes }))), xp: d.xp }));
  }
  const sb = browserSupabase();
  const [a, x] = await Promise.all([
    sb.from("practice_attempts").select("exercise_id, percent, passed, created_at").eq("user_id", await myUserId()).eq("lab", "excel").order("created_at", { ascending: false }).limit(500),
    sb.from("practice_xp").select("ref, xp, created_at").eq("user_id", await myUserId()).eq("lab", "excel"),
  ]);
  if (a.error || x.error) throw new Error(a.error?.message ?? x.error?.message);
  return { progress: fold(a.data ?? []), xp: (x.data ?? []).map((r) => ({ ref: r.ref, xp: r.xp, createdAt: r.created_at })) };
}

export async function submitAttempt(req: SubmitRequest): Promise<SubmitResponse> {
  let res: SubmitResponse;
  try {
    const r = await fetch("/api/excel/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    res = (await r.json()) as SubmitResponse;
  } catch {
    return { ok: false, code: "network", message: NETWORK };
  }
  if (res.ok && !isSupabaseMode) {
    const ex = getExercise(req.exerciseId);
    const g = res.grade;
    res = demo((d) => {
      const prev = d.attempts.filter((a) => a.exerciseId === req.exerciseId);
      const previousPercent = prev.length ? prev[prev.length - 1].percent : null;
      let xpAwarded = 0;
      if (g.passed && ex && !d.xp.some((x) => x.ref === req.exerciseId)) {
        xpAwarded = ex.xp;
        d.xp.push({ ref: req.exerciseId, xp: ex.xp, createdAt: new Date().toISOString() });
      }
      d.attempts.push({ exerciseId: req.exerciseId, variant: req.variant, percent: g.percent, passed: g.passed, xpAwarded, createdAt: new Date().toISOString(), codes: g.tasks.map((t) => t.code ?? "").filter(Boolean), misses: g.passed ? [] : missesFrom(g) });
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

export async function askExcelMentor(req: MentorRequest): Promise<MentorResponse> {
  try {
    const r = await fetch("/api/excel/mentor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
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
export const getVariant = (userKey: string, ex: string) => safe(() => Number(localStorage.getItem(`xl-variant:${userKey}:${ex}`) ?? 0) || 0, 0);
export const setVariant = (userKey: string, ex: string, v: number) => safe(() => localStorage.setItem(`xl-variant:${userKey}:${ex}`, String(v)), undefined);
export type Draft = { wb: Workbook; insight: string; savedAt: string };
/** Bump an exercise's number when its starting sheet layout changes, so an old draft isn't reopened. */
const LAYOUT: Record<string, number> = { "xl-b4-sort": 2 };
const draftKey = (userKey: string, ex: string, v: number) => `xl-draft:${userKey}:${ex}:${v}${LAYOUT[ex] ? `:L${LAYOUT[ex]}` : ""}`;
export const loadDraft = (userKey: string, ex: string, v: number): Draft | null =>
  safe(() => {
    const d = JSON.parse(localStorage.getItem(draftKey(userKey, ex, v)) ?? "null") as Draft | null;
    const wb = d ? sanitizeWorkbook(d.wb) : null;
    return d && wb ? { wb, insight: typeof d.insight === "string" ? d.insight.slice(0, 3000) : "", savedAt: d.savedAt } : null;
  }, null);
export const saveDraft = (userKey: string, ex: string, v: number, d: Draft) => safe(() => localStorage.setItem(draftKey(userKey, ex, v), JSON.stringify(d)), undefined);
export const clearDraft = (userKey: string, ex: string, v: number) => safe(() => localStorage.removeItem(draftKey(userKey, ex, v)), undefined);
