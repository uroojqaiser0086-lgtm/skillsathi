"use client";
// The courses a learner picked during onboarding (or later in Profile) and their self-reported
// confidence per course. Used only to personalise suggestions; never for XP or completion.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { Confidence, CourseChoice } from "@/lib/types";
import { withDemoUser } from "./demo/store";

export async function listCourseChoices(): Promise<CourseChoice[]> {
  if (!isSupabaseMode) return withDemoUser((u) => (u.courses ?? []).map((c) => ({ ...c })));
  const { data, error } = await browserSupabase().from("user_courses").select("course_slug, confidence, active").eq("user_id", await myUserId()).order("selected_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ courseSlug: r.course_slug, confidence: r.confidence as Confidence, active: r.active }));
}

/** Saves the full selection: picked courses become active with their confidence; others are kept but made inactive. */
export async function saveCourseChoices(picked: { courseSlug: string; confidence: Confidence }[], removed: string[] = []): Promise<CourseChoice[]> {
  const prev = await listCourseChoices();
  const slugs = new Set(picked.map((p) => p.courseSlug));
  const next: CourseChoice[] = [
    ...picked.map((p) => ({ ...p, active: true })),
    ...prev.filter((c) => !slugs.has(c.courseSlug)).map((c) => ({ ...c, active: false })),
    // removed without ever having been chosen (a course they had only worked in)
    ...removed.filter((s) => !slugs.has(s) && !prev.some((c) => c.courseSlug === s)).map((s) => ({ courseSlug: s, confidence: "beginner" as Confidence, active: false })),
  ];
  if (!isSupabaseMode) {
    withDemoUser((u) => void (u.courses = next));
    return next;
  }
  const sb = browserSupabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const now = new Date().toISOString();
  const { error } = await sb.from("user_courses").upsert(next.map((c) => ({ user_id: u.user!.id, course_slug: c.courseSlug, confidence: c.confidence, active: c.active, updated_at: now })), { onConflict: "user_id,course_slug" });
  if (error) throw new Error(error.message);
  return next;
}

export const CONFIDENCE: { id: Confidence; label: { en: string; ur: string }; hint: { en: string; ur: string } }[] = [
  { id: "beginner", label: { en: "Beginner", ur: "Beginner" }, hint: { en: "I am completely new to this.", ur: "Main is mein bilkul naya hoon." } },
  { id: "intermediate", label: { en: "Intermediate", ur: "Intermediate" }, hint: { en: "I know some basics but need practice.", ur: "Kuch basics aate hain lekin practice chahiye." } },
  { id: "advanced", label: { en: "Advanced", ur: "Advanced" }, hint: { en: "I am confident but want to improve further.", ur: "Mujhe aitmaad hai lekin aur behtar hona chahta/chahti hoon." } },
];
