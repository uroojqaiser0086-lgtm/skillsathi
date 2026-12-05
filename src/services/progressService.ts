"use client";
// progressService: XP, streak, lessons completed, lesson status and answer history.
// Supabase mode reads with RLS (own rows only). XP, streak and lesson completion are
// written only by the server route /api/grade and the complete_lesson() database function.
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import { SCORE_BY_VERDICT, XP_BY_VERDICT, xpAward } from "@/config/scoring";
import type { GradeSuccess, LessonProgress, Stats, Submission } from "@/lib/types";
import { withDemoUser } from "./demo/store";

async function uid(): Promise<string> {
  const { data } = await browserSupabase().auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

export async function getStats(): Promise<Stats> {
  if (isSupabaseMode) {
    const id = await uid();
    const { data, error } = await browserSupabase().from("user_statistics").select("*").eq("user_id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return {
      totalXp: data?.total_xp ?? 0,
      currentStreak: data?.current_streak ?? 0,
      longestStreak: data?.longest_streak ?? 0,
      lessonsCompleted: data?.lessons_completed ?? 0,
      dailyGoal: data?.daily_goal ?? 30,
      lastActiveDate: data?.last_active_date ?? null,
    };
  }
  return withDemoUser((u) => u.stats);
}

export async function setDailyGoal(goal: number): Promise<void> {
  if (isSupabaseMode) {
    const id = await uid();
    const { error } = await browserSupabase().from("user_statistics").update({ daily_goal: goal }).eq("user_id", id);
    if (error) throw new Error(error.message);
    return;
  }
  withDemoUser((u) => {
    u.stats.dailyGoal = goal;
  });
}

export async function getLessonProgress(): Promise<Record<string, LessonProgress>> {
  if (isSupabaseMode) {
    const id = await uid();
    const { data, error } = await browserSupabase().from("user_progress").select("lesson_id, status, score, completed_at").eq("user_id", id);
    if (error) throw new Error(error.message);
    const out: Record<string, LessonProgress> = {};
    for (const r of data ?? []) out[r.lesson_id] = { lessonId: r.lesson_id, status: r.status, score: r.score, completedAt: r.completed_at };
    return out;
  }
  return withDemoUser((u) => u.progress);
}

type SubmissionRow = {
  id: string;
  exercise_id: string;
  submitted_answer: string;
  verdict: Submission["verdict"];
  score: number | null;
  xp_awarded: number;
  feedback: Submission["feedback"] | null;
  confidence: number | null;
  evaluation_source: Submission["evaluationSource"];
  created_at: string;
  exercise: { slug: string; lesson_id: string } | null;
};

/** Past answers, newest first. */
export async function getSubmissions(opts: { lessonId?: string; limit?: number } = {}): Promise<Submission[]> {
  if (isSupabaseMode) {
    const id = await uid();
    let q = browserSupabase()
      .from("exercise_submissions")
      .select("id, exercise_id, submitted_answer, verdict, score, xp_awarded, feedback, confidence, evaluation_source, created_at, exercise:exercises!inner(slug, lesson_id)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(opts.limit ?? 500);
    if (opts.lessonId) q = q.eq("exercise.lesson_id", opts.lessonId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as SubmissionRow[]).map((r) => ({
      id: r.id,
      exerciseId: r.exercise_id,
      exerciseSlug: r.exercise?.slug ?? "",
      lessonId: r.exercise?.lesson_id ?? "",
      submittedAnswer: r.submitted_answer,
      verdict: r.verdict,
      score: r.score,
      xpAwarded: r.xp_awarded ?? 0,
      feedback: r.feedback ?? { shown: [], fix: [], follow: null },
      confidence: r.confidence,
      evaluationSource: r.evaluation_source,
      createdAt: r.created_at,
    }));
  }
  return withDemoUser((u) => {
    const list = opts.lessonId ? u.submissions.filter((s) => s.lessonId === opts.lessonId) : u.submissions;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, opts.limit ?? 500);
  });
}

/**
 * Marks a lesson complete when every exercise in it has a marked answer
 * (unsure answers do not count). Score is the average of the best score per exercise.
 */
export async function completeLesson(lessonId: string, exerciseIds: string[]): Promise<{ completed: boolean; score: number | null }> {
  if (isSupabaseMode) {
    const { data, error } = await browserSupabase().rpc("complete_lesson", { p_lesson_id: lessonId });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return { completed: Boolean(row?.completed), score: row?.score ?? null };
  }
  return withDemoUser((u) => {
    const best = new Map<string, number>();
    for (const s of u.submissions) {
      if (s.lessonId !== lessonId || s.score === null) continue;
      best.set(s.exerciseId, Math.max(best.get(s.exerciseId) ?? 0, s.score));
    }
    if (!exerciseIds.every((id) => best.has(id))) return { completed: false, score: null };
    const score = Math.round(exerciseIds.reduce((a, id) => a + (best.get(id) ?? 0), 0) / exerciseIds.length);
    const already = u.progress[lessonId]?.status === "completed";
    u.progress[lessonId] = { lessonId, status: "completed", score, completedAt: u.progress[lessonId]?.completedAt ?? new Date().toISOString() };
    if (!already) u.stats.lessonsCompleted += 1;
    return { completed: true, score };
  });
}

/** Demo mode only: save a simulated result and apply XP and streak locally. */
export function recordDemoSubmission(ctx: { exerciseId: string; exerciseSlug: string; lessonId: string; answer: string }, r: GradeSuccess): number {
  return withDemoUser((u) => {
    const prevBest = u.submissions
      .filter((s) => s.exerciseId === ctx.exerciseId)
      .reduce((m, s) => Math.max(m, XP_BY_VERDICT[s.verdict]), 0);
    const xp = xpAward(r.verdict, prevBest);
    const today = pkDate();
    u.submissions.push({
      id: "demo-sub-" + Math.random().toString(36).slice(2, 10),
      exerciseId: ctx.exerciseId,
      exerciseSlug: ctx.exerciseSlug,
      lessonId: ctx.lessonId,
      submittedAnswer: ctx.answer,
      verdict: r.verdict,
      score: SCORE_BY_VERDICT[r.verdict],
      xpAwarded: xp,
      feedback: { shown: r.shown, fix: r.fix, follow: r.follow },
      confidence: r.confidence,
      evaluationSource: "demo",
      createdAt: new Date().toISOString(),
    });
    u.stats.totalXp += xp;
    u.stats.currentStreak = nextStreak(u.stats.currentStreak, u.stats.lastActiveDate, today);
    u.stats.longestStreak = Math.max(u.stats.longestStreak, u.stats.currentStreak);
    u.stats.lastActiveDate = today;
    if (!u.progress[ctx.lessonId]) u.progress[ctx.lessonId] = { lessonId: ctx.lessonId, status: "in_progress", score: null, completedAt: null };
    return xp;
  });
}
