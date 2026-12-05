// Course content types. Content lives in /content so new courses can be added
// without touching UI code. The seed generator (scripts/generate-seed.ts) turns
// these files into SQL for Supabase.

/** A string in English and Roman Urdu. */
export type Bi = { en: string; ur: string };

export type ExerciseType = "mcq" | "true_false" | "short" | "scenario";

/** How an answer is checked. "choice" is used for multiple choice and true/false. */
export type CheckType = "choice" | "number" | "formula" | "rubric";

/** One thing a good written answer should contain (used by the demo evaluator). */
export type RubricPoint = {
  /** Any of these words or phrases (lower case) counts as covering the point. */
  any: string[];
  /** What the point is, shown when it is missing. */
  label: Bi;
  /** How to fix it. */
  fix: Bi;
};

export type Rubric = {
  points: RubricPoint[];
  /** Answers shorter than this are treated as too short to mark. */
  minWords?: number;
  /** Question asked back when the demo evaluator is unsure. */
  followUp?: Bi;
};

export type FormulaCriteria = {
  /** Accepted formulas, compared after removing spaces and upper-casing. */
  accepted: string[];
  /** Function the formula must use, for example "SUMIF". */
  fn: string;
  /** Ranges or text that must appear, with a message if missing. */
  mustContain: { text: string; label: Bi; fix: Bi }[];
};

export type ExerciseDef = {
  /** Unique across all courses. x1-x3 and s1-s3 are marked by n8n. */
  slug: string;
  type: ExerciseType;
  checkType: CheckType;
  question: Bi;
  /** Extra situation text for scenario questions. */
  scenario?: Bi;
  /** For mcq and true_false. */
  options?: { id: string; text: Bi }[];
  /** Option id, accepted number, or accepted formula. Never sent to the browser. */
  correctAnswer: string | number;
  /** Rubric or formula criteria. Never sent to the browser. */
  criteria?: Rubric | FormulaCriteria;
  /** Shown after answering. */
  explanation: Bi;
  /** Short hint shown under written questions. */
  placeholder?: Bi;
  difficulty: 1 | 2 | 3;
};

export type SheetData = {
  columns: string[];
  rows: (string | number)[][];
};

export type LessonDef = {
  slug: string;
  title: Bi;
  minutes: number;
  objectives: Bi[];
  explanation: Bi[];
  example: { title: Bi; body: Bi };
  takeaways: Bi[];
  /** Optional sample sheet (Excel course). */
  sheet?: SheetData;
  exercises: ExerciseDef[];
};

export type ModuleDef = {
  slug: string;
  title: Bi;
  description: Bi;
  /** "full" modules have complete lessons, "sample" modules have short sample content. */
  contentLevel: "full" | "sample";
  lessons: LessonDef[];
};

export type CourseDef = {
  slug: string;
  name: Bi;
  description: Bi;
  skillCategory: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  status: "published" | "draft";
  icon: "megaphone" | "sheet" | "briefcase" | "palette";
  modules: ModuleDef[];
};
