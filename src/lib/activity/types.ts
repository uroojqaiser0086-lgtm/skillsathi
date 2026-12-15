// Practice activities: a shared, deterministic exercise format used by the Marketing Lab
// expansion, the Freelancing Lab (interviews, safety) and cross-course projects.
// An activity shows "blocks" (data: tables, metrics, messages, charts) and asks "items"
// (choices, numbers, written answers, planning grids). Written answers are scored by explicit
// rules (never by length alone); AI only explains. A seed builds the instance, so the server
// can rebuild it and re-grade.
import type { Bi } from "@content/types";

export type Block =
  | { k: "text"; body: Bi }
  | { k: "table"; title?: Bi; head: string[]; rows: (string | number)[][] }
  | { k: "metrics"; items: { label: Bi; value: string }[] }
  | { k: "messages"; title?: Bi; items: { from: string; text: string; kind?: "comment" | "dm" | "review" | "client"; meta?: string }[] }
  | { k: "bars"; title: Bi; labels: string[]; series: { name: string; values: number[] }[]; unit?: string };

export type Rule = { id: string; label: Bi; test: (text: string) => boolean; weight: number; fix: Bi };
export type Check = { ok: boolean; score: number; msg: Bi };

export type Item =
  | { k: "choice"; id: string; q: Bi; options: { id: string; label: Bi }[]; correct: string[]; multi?: boolean; explain: Bi; points: number; tag?: string }
  | { k: "number"; id: string; q: Bi; answer: number; tol: number; unit?: string; explain: Bi; points: number; tag?: string }
  | { k: "text"; id: string; q: Bi; hint?: Bi; placeholder?: string; minWords: number; maxWords: number; rules: Rule[]; points: number; rows?: number; tag?: string }
  | { k: "grid"; id: string; q: Bi; cols: { id: string; label: Bi; options?: string[] }[]; rows: number; check: (rows: string[][]) => Check[]; points: number; tag?: string };

export type Answer = string | string[] | string[][];
export type Answers = Record<string, Answer>;

export type ActInstance = { title?: Bi; brief: Bi; business: string; blocks: Block[]; items: Item[] };

export type ActLevel = "beginner" | "intermediate" | "advanced";
export type ActKind = "lesson" | "challenge" | "capstone";
export type Activity = {
  id: string;
  lab: "marketing" | "freelance" | "cross";
  code: string;
  level: ActLevel;
  kind: ActKind;
  title: Bi;
  summary: Bi;
  minutes: number;
  objectives: Bi[];
  skills: string[];
  prereq: string[];
  xp: number;
  passMark: number;
  /** a marketing step the Marketing Mentor understands, for Sathi's context */
  mentorStep?: string;
  make: (seed: number) => ActInstance;
};

/** blocker: a problem (rude tone, word salad) that stops the whole activity passing, whatever the score. */
export type ItemOutcome = { id: string; score: number; points: number; ok: boolean; notes: { ok: boolean; msg: Bi }[]; explain?: Bi; blocker?: Bi };
export type ActGrade = { items: ItemOutcome[]; earned: number; possible: number; percent: number; passed: boolean; blocked?: boolean };
