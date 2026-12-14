// Types shared by UI and services. These never contain correct answers.
import type { Bi, ExerciseType, CheckType, SheetData } from "@content/types";
import type { Verdict } from "@/config/scoring";
import type { PlanId } from "@/config/plans";

export type { Bi, Verdict, PlanId };
export type Lang = "en" | "ur";

export type PublicExercise = {
  id: string;
  slug: string;
  type: ExerciseType;
  checkType: CheckType;
  question: Bi;
  scenario?: Bi | null;
  options?: { id: string; text: Bi }[] | null;
  placeholder?: Bi | null;
  difficulty: number;
  /** True when this exercise is marked by the n8n workflow (AI). */
  aiMarked: boolean;
  sequence: number;
};

export type PublicLesson = {
  id: string;
  slug: string;
  title: Bi;
  minutes: number;
  objectives: Bi[];
  explanation: Bi[];
  example: { title: Bi; body: Bi };
  takeaways: Bi[];
  sheet?: SheetData | null;
  sequence: number;
  exerciseCount: number;
  exercises?: PublicExercise[];
};

export type PublicModule = {
  id: string;
  slug: string;
  title: Bi;
  description: Bi;
  contentLevel: "full" | "sample";
  sequence: number;
  lessons: PublicLesson[];
};

export type PublicCourse = {
  id: string;
  slug: string;
  name: Bi;
  description: Bi;
  skillCategory: string;
  difficulty: string;
  icon: "megaphone" | "sheet" | "briefcase" | "palette";
  modules: PublicModule[];
};

export type AuthUser = { id: string; email: string };

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  preferredLanguage: Lang;
  skillLevel: "beginner" | "some" | "confident";
  learningGoals: string[];
  plan: PlanId;
  isAdmin: boolean;
  /** set by an admin; suspended accounts can't use the app */
  suspended?: boolean;
  onboardedAt: string | null;
  createdAt: string;
  preferences: Preferences;
};

/** Appearance and personalisation, saved on the profile (and mirrored in this browser to avoid a flash). */
export type Preferences = {
  theme?: string;
  mode?: "light" | "dark" | "system";
  avatar?: Record<string, string>;
  /** set when the learner finishes or skips the personalisation step */
  personalised?: boolean;
  /** avatar items earned through achievements (never removed) */
  avatarUnlocked?: string[];
};
export type Confidence = "beginner" | "intermediate" | "advanced";
export type CourseChoice = { courseSlug: string; confidence: Confidence; active: boolean };

export type Stats = {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  lessonsCompleted: number;
  dailyGoal: number;
  lastActiveDate: string | null;
};

export type LessonProgress = {
  lessonId: string;
  status: "completed" | "in_progress";
  score: number | null;
  completedAt: string | null;
};

export type FeedbackPair = Bi;

export type Submission = {
  id: string;
  exerciseId: string;
  exerciseSlug: string;
  lessonId: string;
  submittedAnswer: string;
  verdict: Verdict;
  score: number | null;
  xpAwarded: number;
  feedback: { shown: FeedbackPair[]; fix: FeedbackPair[]; follow: FeedbackPair | null };
  confidence: number | null;
  evaluationSource: "demo" | "n8n";
  createdAt: string;
};

export type Usage = { month: string; used: number; limit: number; plan: PlanId };

export type GradeSuccess = {
  ok: true;
  /** admin preview: graded but not recorded */
  preview?: boolean;
  verdict: Verdict;
  score: number | null;
  confidence: number;
  shown: FeedbackPair[];
  fix: FeedbackPair[];
  follow: FeedbackPair | null;
  explanation: Bi | null;
  source: "demo" | "n8n";
  xpAwarded: number;
  usage: Usage | null;
};

export type GradeFailure = {
  ok: false;
  code: "limit_reached" | "grading_failed" | "unauthorized" | "bad_request" | "not_found" | "rate_limited" | "ai_unavailable" | "duplicate" | "guard_error";
  message: Bi;
  usage?: Usage | null;
  /** For rate_limited: seconds until another AI request is allowed. */
  retryAfterS?: number;
};

export type GradeResponse = GradeSuccess | GradeFailure;
