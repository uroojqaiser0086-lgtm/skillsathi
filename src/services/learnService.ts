// Learn lesson progress. Completion is stored as a passed practice attempt with lab "learn"
// (XP once per lesson through record_practice_attempt). This is lesson completion only; mastery
// still comes from the labs and graded practice.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";

const DEMO_KEY = "ss-learn-done";

function demoDone(): string[] {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export type LearnDone = { id: string; at: string };

/** Learn lessons finished, with the date, newest first. */
export async function loadLearnLog(): Promise<LearnDone[]> {
  if (!isSupabaseMode) return demoDone().map((id) => ({ id, at: "" }));
  const { data, error } = await browserSupabase().from("practice_attempts").select("exercise_id, created_at").eq("user_id", await myUserId()).eq("lab", "learn").eq("passed", true).order("created_at", { ascending: true }).limit(1000);
  if (error) throw new Error(error.message);
  const first = new Map<string, string>();
  for (const r of data ?? []) if (!first.has(r.exercise_id)) first.set(r.exercise_id as string, r.created_at as string);
  return [...first].map(([id, at]) => ({ id, at })).reverse();
}

export async function loadLearnDone(): Promise<Set<string>> {
  if (!isSupabaseMode) return new Set(demoDone());
  const { data, error } = await browserSupabase().from("practice_attempts").select("exercise_id").eq("user_id", await myUserId()).eq("lab", "learn").eq("passed", true).limit(1000);
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => r.exercise_id as string));
}

export type CompleteResult = { ok: true; xpAwarded: number; preview?: boolean } | { ok: false; message: { en: string; ur: string } };

export async function completeLesson(lessonId: string, answers: number[]): Promise<CompleteResult> {
  if (!isSupabaseMode) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify([...new Set([...demoDone(), lessonId])]));
    } catch {}
    return { ok: true, xpAwarded: 0 };
  }
  const { data } = await browserSupabase().auth.getSession();
  const res = await fetch("/api/learn/complete", {
    method: "POST",
    headers: { "content-type": "application/json", ...(data.session ? { authorization: `Bearer ${data.session.access_token}` } : {}) },
    body: JSON.stringify({ lessonId, answers }),
  });
  return (await res.json().catch(() => ({ ok: false, message: { en: "Network error. Try again.", ur: "Network ka masla. Dobara koshish karein." } }))) as CompleteResult;
}
