// Exercise model for the Design Studio. Like the Excel Lab: a seed builds the instance (starting
// project, brief, tasks with deterministic checks), so the server can rebuild and re-check it.
import type { Bi } from "@content/types";
import type { DResult } from "./checks";
import type { Project } from "./model";

export type DLevel = "beginner" | "intermediate" | "advanced";
export type DKind = "lesson" | "wrong" | "challenge" | "capstone" | "daily";

export type DTask = {
  id: string;
  title: Bi;
  text: Bi;
  page?: number;
  hints: [Bi, Bi, Bi];
  points: number;
  criterion?: string;
  check: (p: Project) => DResult;
};

export type BrandKit = { name: string; colours: string[]; fonts: string[]; tagline: string; voice: Bi };
export type Spot = { question: Bi; options: { id: string; label: Bi }[]; correct: string[]; points: number };
export type Rationale = { prompt: Bi; minWords: number; maxWords: number; points: number; mustMention?: string[] };

export type DInstance = { project: Project; business: string; brief: Bi; tasks: DTask[]; kit?: BrandKit; spot?: Spot; rationale?: Rationale; timerMin?: number; feedback?: Bi[] };

export type DExercise = {
  id: string;
  level: DLevel;
  kind: DKind;
  code: string;
  title: Bi;
  summary: Bi;
  minutes: number;
  objectives: Bi[];
  skills: string[];
  prereq: string[];
  xp: number;
  passMark: number;
  make: (seed: number) => DInstance;
};

export type DOutcome = { id: string; ok: boolean; score: number; points: number; code?: string; msg: Bi };
export type DGrade = { tasks: DOutcome[]; spot?: { score: number; points: number; missed: string[]; wrong: string[] }; rationale?: { score: number; points: number; notes: Bi[] }; earned: number; possible: number; percent: number; passed: boolean };

const TERMS = ["colour", "color", "contrast", "font", "hierarchy", "headline", "align", "space", "audience", "brand", "cta", "call to action", "readab", "simple", "balance", "focus"];

export function rationaleScore(text: string, r: Rationale): { score: number; notes: Bi[] } {
  const t = text.trim().toLowerCase();
  const n = t ? t.split(/\s+/).length : 0;
  const notes: Bi[] = [];
  if (!t) return { score: 0, notes: [{ en: "Explain your design choices.", ur: "Apne design ke faislay samjhayein." }] };
  let s = 0;
  const used = TERMS.filter((w) => t.includes(w));
  s += Math.min(0.45, used.length * 0.15);
  if (used.length < 3) notes.push({ en: "Explain at least three choices: for example colours, fonts, hierarchy, alignment or the call to action.", ur: "Kam az kam teen faislay samjhayein: jaise rang, fonts, hierarchy, alignment ya call to action." });
  if (/\b(because|so that|so|to make|helps|for)\b/.test(t)) s += 0.25;
  else notes.push({ en: "Say why: link each choice to the audience or the goal.", ur: "Kyun batayein: har faislay ko audience ya maqsad se joren." });
  const mm = (r.mustMention ?? []).filter((m) => !t.includes(m.toLowerCase()));
  s += r.mustMention?.length ? 0.15 * (1 - mm.length / r.mustMention.length) : 0.15;
  if (mm.length) notes.push({ en: `Mention: ${mm.join(", ")}.`, ur: `Zikr karein: ${mm.join(", ")}.` });
  if (n >= r.minWords && n <= r.maxWords) s += 0.15;
  else notes.push(n < r.minWords ? { en: `Write at least ${r.minWords} words.`, ur: `Kam az kam ${r.minWords} alfaz likhein.` } : { en: `Keep it under ${r.maxWords} words.`, ur: `${r.maxWords} alfaz se kam rakhein.` });
  return { score: Math.min(1, s), notes };
}

export function gradeDesign(ex: DExercise, inst: DInstance, project: Project, answers: { spot?: string[]; rationale?: string } = {}): DGrade {
  const tasks: DOutcome[] = inst.tasks.map((t) => {
    let r: DResult;
    try {
      r = t.check(project);
    } catch {
      r = { ok: false, score: 0, code: "empty", msg: { en: "We couldn't check this. Try Reset if the design looks broken.", ur: "Check nahi ho saka. Design kharab lagay to Reset karein." } };
    }
    return { id: t.id, ok: r.ok, score: r.ok ? 1 : Math.max(0, Math.min(1, r.score)), points: t.points, code: r.code, msg: r.msg };
  });
  let earned = tasks.reduce((a, t) => a + t.score * t.points, 0);
  let possible = tasks.reduce((a, t) => a + t.points, 0);
  let spot: DGrade["spot"];
  if (inst.spot) {
    const picked = new Set(answers.spot ?? []);
    const missed = inst.spot.correct.filter((c) => !picked.has(c));
    const wrong = [...picked].filter((p) => !inst.spot!.correct.includes(p));
    const sc = Math.max(0, (inst.spot.correct.length - missed.length - wrong.length) / inst.spot.correct.length);
    spot = { score: sc, points: inst.spot.points, missed, wrong };
    earned += sc * inst.spot.points;
    possible += inst.spot.points;
  }
  let rationale: DGrade["rationale"];
  if (inst.rationale) {
    const r = rationaleScore(answers.rationale ?? "", inst.rationale);
    rationale = { score: r.score, points: inst.rationale.points, notes: r.notes };
    earned += r.score * inst.rationale.points;
    possible += inst.rationale.points;
  }
  const percent = possible ? Math.round((earned / possible) * 100) : 0;
  const passed = ex.kind === "lesson" ? tasks.every((t) => t.ok) && (!spot || spot.score >= 0.5) && (!rationale || rationale.score >= 0.5) : percent >= ex.passMark;
  return { tasks, spot, rationale, earned: Math.round(earned * 10) / 10, possible, percent, passed };
}
