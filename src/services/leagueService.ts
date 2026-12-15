// leagueService: weekly leaderboard and course certificates (browser side, RLS applies).
"use client";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";

export type LeaderRow = { rank: number; name: string; xp: number; lessons: number; isMe: boolean; avatar: Record<string, string> | null };

export async function weeklyLeaderboard(): Promise<LeaderRow[]> {
  if (!isSupabaseMode) return [];
  const { data, error } = await browserSupabase().rpc("weekly_leaderboard");
  if (error) throw new Error(error.message);
  return ((data ?? []) as { rank: number; display_name: string; xp: number; lessons: number; is_me: boolean; avatar?: Record<string, string> | null }[]).map((r) => ({
    rank: r.rank,
    name: r.display_name,
    xp: r.xp,
    lessons: r.lessons,
    isMe: r.is_me,
    avatar: r.avatar ?? null,
  }));
}

/** Issues (or returns) the certificate for a finished course. Returns its id. */
export async function issueCertificate(courseId: string): Promise<string> {
  if (!isSupabaseMode) throw new Error("Certificates need an online account (Supabase).");
  const { data, error } = await browserSupabase().rpc("issue_certificate", { p_course_id: courseId });
  if (error) throw new Error(error.message);
  return data as string;
}
