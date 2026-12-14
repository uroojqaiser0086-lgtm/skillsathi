// Learn modules: short, beginner-friendly lessons (3-7 minutes) that prepare learners for the
// practical labs. Lessons live in code (like the labs); progress and XP go through the shared
// practice_attempts/practice_xp tables (lab "learn"), so the existing graded course lessons and
// certificate rules stay exactly as they were.
import type { Bi } from "@/lib/types";

/** Visual blocks drawn as SVG/HTML in the lesson (no stock images). */
export type Visual =
  | { k: "sheet"; cols: string[]; rows: (string | number)[][]; highlight?: { r: number; c: number }[]; colHighlight?: number[]; caption?: Bi; formula?: string }
  | { k: "formula"; parts: { text: string; label: Bi; tone?: "fn" | "range" | "crit" | "op" }[]; caption?: Bi }
  | { k: "pivot"; source: { cols: string[]; rows: (string | number)[][] }; result: { cols: string[]; rows: (string | number)[][] }; fields: { rows: string; values: string; agg: string; columns?: string }; caption?: Bi }
  | { k: "chart"; type: "bar" | "column" | "line" | "pie"; labels: string[]; values: number[]; title: Bi; caption?: Bi }
  | { k: "compare"; good: Mock; bad: Mock; caption?: Bi }
  | { k: "design"; mock: Mock; caption?: Bi }
  | { k: "chat"; items: { from: string; text: string; tone?: "client" | "you" | "good" | "bad" }[]; caption?: Bi }
  | { k: "metrics"; items: { label: string; value: string; formula?: string }[]; caption?: Bi }
  | { k: "funnel"; stages: { label: Bi; value: number }[]; caption?: Bi }
  | { k: "palette"; colors: { hex: string; name: Bi }[]; caption?: Bi }
  | { k: "beforeAfter"; before: { cols: string[]; rows: (string | number)[][] }; after: { cols: string[]; rows: (string | number)[][] }; caption?: Bi }
  | { k: "profile"; strong: ProfileCard; weak: ProfileCard; caption?: Bi }
  | { k: "calendar"; days: { day: string; post: string; pillar: string }[]; caption?: Bi };

/** A tiny design mock rendered as SVG (used for good vs poor design comparisons). */
export type Mock = {
  label: Bi;
  bg: string;
  headline: { text: string; color: string; size: number; font?: "sans" | "serif" | "script"; x?: number; align?: "left" | "center" };
  sub?: { text: string; color: string; size: number; font?: "sans" | "serif" | "script"; x?: number; align?: "left" | "center" };
  body?: { lines: number; color: string };
  cta?: { text: string; bg: string; color: string; x?: number };
  logo?: { pos: "tl" | "tr" | "bl" | "br" | "center" | "odd"; color: string };
  shapes?: { x: number; y: number; w: number; h: number; color: string; r?: number }[];
  crowded?: boolean;
};
export type ProfileCard = { label: Bi; title: string; overview: string; skills: string[]; rate: string };

export type Check = { q: Bi; options: Bi[]; correct: number; why: Bi };

export type LearnLesson = {
  id: string; // "le-<course>-<module>-<lesson>"
  title: Bi;
  minutes: number;
  objective: Bi;
  explain: Bi[]; // beginner-friendly explanation, short paragraphs
  why: Bi;
  visual?: Visual;
  example: { title: Bi; body: Bi[] };
  steps: Bi[];
  mistakes: { mistake: Bi; fix: Bi }[];
  checks: Check[]; // 2-4
  summary: Bi[];
  practice?: { href: string; label: Bi };
  /** keywords used to link practical activities and mistakes back to this lesson */
  tags?: string[];
};

export type LearnModule = { id: string; title: Bi; blurb: Bi; lessons: LearnLesson[] };
export type LearnCourse = { slug: string; modules: LearnModule[] };

export const B = (en: string, ur: string): Bi => ({ en, ur });
