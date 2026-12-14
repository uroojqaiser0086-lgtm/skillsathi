"use client";
// Demo mode storage. Used only when Supabase is not configured.
// Everything lives in this browser's localStorage and is clearly labelled as demo.
import { DEFAULT_DAILY_GOAL } from "@/config/scoring";
import type { LessonProgress, Profile, Stats, Submission } from "@/lib/types";

export type DemoUserData = {
  courses?: { courseSlug: string; confidence: "beginner" | "intermediate" | "advanced"; active: boolean }[];
  profile: Profile;
  stats: Stats;
  progress: Record<string, LessonProgress>;
  submissions: Submission[];
  usage: Record<string, number>;
  /** Marketing Lab runs (demo mode only; Supabase mode uses the lab_runs table). */
  labRuns?: DemoLabRun[];
  /** Freelancing Lab (demo mode only; Supabase mode uses the freelance_* tables). */
  freelance?: DemoFreelance;
  /** Excel Analytics Lab attempts and XP (demo mode only; Supabase mode uses practice_*). */
  excel?: DemoPractice;
  /** Design Studio attempts and XP (demo mode only). */
  design?: DemoPractice;
  /** Practice activities (Marketing, Freelancing practice, cross-course; demo mode only). */
  activities?: DemoPractice;
};

export type DemoPractice = {
  attempts: { exerciseId: string; variant: number; percent: number; passed: boolean; xpAwarded: number; createdAt: string; codes: string[]; misses?: { en: string; ur: string }[] }[];
  xp: { ref: string; xp: number; createdAt: string }[];
};

export type DemoFreelance = {
  profile: unknown | null;
  gigs: unknown[];
  saved: { jobSlug: string; createdAt: string }[];
  proposals: unknown[];
  xp: { kind: string; ref: string; xp: number; createdAt: string }[];
  contracts?: unknown[];
  safety?: { jobSlug: string; action: string; correct: boolean; createdAt: string }[];
};

export type DemoLabRun = {
  id: string;
  platform: string;
  challengeSlug: string;
  businessSlug: string;
  config: unknown;
  quality: number;
  goalMet: boolean;
  xpAwarded: number;
  spend: number;
  conversions: number;
  roas: number;
  reach: number;
  createdAt: string;
};

type DemoDB = {
  users: Record<string, { id: string; email: string; password: string }>;
  sessionUserId: string | null;
  data: Record<string, DemoUserData>;
};

const KEY = "skillsathi-demo-v1";

function empty(): DemoDB {
  return { users: {}, sessionUserId: null, data: {} };
}

export function readDemo(): DemoDB {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DemoDB) : empty();
  } catch {
    return empty();
  }
}

export function writeDemo(db: DemoDB) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Storage blocked (private window). Demo data will not persist.
  }
}

export function newDemoUser(email: string, fullName: string): DemoUserData {
  const id = "demo-" + Math.random().toString(36).slice(2, 10);
  return {
    profile: {
      id,
      fullName,
      email,
      preferredLanguage: "en",
      skillLevel: "beginner",
      learningGoals: [],
      plan: "free",
      isAdmin: false,
      onboardedAt: null,
      createdAt: new Date().toISOString(),
      preferences: {},
    },
    stats: { totalXp: 0, currentStreak: 0, longestStreak: 0, lessonsCompleted: 0, dailyGoal: DEFAULT_DAILY_GOAL, lastActiveDate: null },
    progress: {},
    submissions: [],
    usage: {},
  };
}

/** Read and update the signed-in demo user's data. */
export function withDemoUser<T>(fn: (u: DemoUserData) => T): T {
  const db = readDemo();
  const id = db.sessionUserId;
  if (!id || !db.data[id]) throw new Error("Not signed in");
  db.data[id].profile.preferences ??= {}; // demo accounts made before preferences existed
  const result = fn(db.data[id]);
  writeDemo(db);
  return result;
}
