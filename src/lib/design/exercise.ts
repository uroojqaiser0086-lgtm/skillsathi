// Exercise model for the Design Studio. Like the Excel Lab: a seed builds the instance (starting
// project, brief, tasks with deterministic checks), so the server can rebuild and re-check it.
import type { Bi } from "@content/types";
import { checkOverlap, type DResult } from "./checks";
import { QUALITY_MSG, qualityIssues } from "@/lib/quality/text";
import { isGibberish } from "@/lib/quality/gibberish";
import { fingerprint } from "@/lib/lab/random";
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

/** Words from the learner's own design (text on the pages), to check the explanation is about it. */
export function designWords(p: Project): string[] {
  const ws = p.pages.flatMap((pg) => pg.els.filter((e) => e.type === "text").flatMap((e) => (e.text ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u)));
  return [...new Set(ws.filter((w) => w.length >= 4))];
}

export function rationaleScore(text: string, r: Rationale, design?: string[]): { score: number; notes: Bi[] } {
  const t = text.trim().toLowerCase();
  const n = t ? t.split(/\s+/).length : 0;
  const notes: Bi[] = [];
  if (!t) return { score: 0, notes: [{ en: "Explain your design choices.", ur: "Apne design ke faislay samjhayein." }] };
  // Meaning before keywords: nonsense, rude or dismissive text scores nothing, however many design words it has.
  const issues = qualityIssues(text, { dismissive: true });
  if (issues.length) return { score: 0, notes: issues.map((i) => QUALITY_MSG[i]) };
  let s = 0;
  const used = TERMS.filter((w) => t.includes(w));
  s += Math.min(0.45, used.length * 0.15);
  if (used.length < 3) notes.push({ en: "Explain at least three choices: for example colours, fonts, hierarchy, alignment or the call to action.", ur: "Kam az kam teen faislay samjhayein: jaise rang, fonts, hierarchy, alignment ya call to action." });
  if (/\b(because|so that|so|to make|helps|for)\b/.test(t)) s += 0.25;
  else notes.push({ en: "Say why: link each choice to the audience or the goal.", ur: "Kyun batayein: har faislay ko audience ya maqsad se joren." });
  const mm = (r.mustMention ?? []).filter((m) => !t.includes(m.toLowerCase()));
  s += r.mustMention?.length ? 0.15 * (1 - mm.length / r.mustMention.length) : 0.15;
  if (mm.length) notes.push({ en: `Mention: ${mm.join(", ")}.`, ur: `Zikr karein: ${mm.join(", ")}.` });
  // It must be about this design: mention something that's actually on it (headline, brand, offer).
  if (design && design.length && !design.some((w) => t.includes(w))) {
    s = Math.min(s, 0.4);
    notes.push({ en: "Refer to your actual design: name the headline, offer or brand you used and why.", ur: "Apne asal design ka hawala dein: jo headline, offer ya brand use kiya uska naam aur wajah." });
  }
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
  // Same rule as the live checks: text on top of other text can't pass, on any page, even if this
  // exercise has no overlap task. (Text over shapes, buttons and photos is still fine.)
  const overlapping = project.pages.map((pg, i) => ({ i, r: checkOverlap(pg) })).find((x) => !x.r.ok);
  if (overlapping && !tasks.some((t) => t.code === "overlap")) tasks.push({ id: "overlap-guard", ok: false, score: 0, points: 2, code: "overlap", msg: project.pages.length > 1 ? { en: `Page ${overlapping.i + 1}: ${overlapping.r.msg.en}`, ur: `Page ${overlapping.i + 1}: ${overlapping.r.msg.ur}` } : overlapping.r.msg });
  // Random letters on the canvas aren't a design: they can't pass either.
  const gib = project.pages.flatMap((pg) => pg.els).find((e) => e.type === "text" && !e.hidden && isGibberish(e.text ?? ""));
  if (gib) tasks.push({ id: "gibberish-guard", ok: false, score: 0, points: 2, code: "empty", msg: { en: `"${(gib.text ?? "").slice(0, 24)}" doesn't look like real text. Write a headline, offer or detail a customer would understand.`, ur: `"${(gib.text ?? "").slice(0, 24)}" asal text nahi lagta. Aisi headline, offer ya tafseel likhein jo customer samajh sake.` } });
  const nonsense = !!gib || (!!inst.rationale && !!(answers.rationale ?? "").trim() && qualityIssues(answers.rationale ?? "").some((i) => i === "gibberish" || i === "salad"));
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
    const r = rationaleScore(answers.rationale ?? "", inst.rationale, designWords(project));
    rationale = { score: r.score, points: inst.rationale.points, notes: r.notes };
    earned += r.score * inst.rationale.points;
    possible += inst.rationale.points;
  }
  const percent = possible ? Math.round((earned / possible) * 100) : 0;
  const passed = (ex.kind === "lesson" ? tasks.every((t) => t.ok) && (!spot || spot.score >= 0.5) && (!rationale || rationale.score >= 0.5) : percent >= ex.passMark) && !overlapping && !nonsense;
  return { tasks, spot, rationale, earned: Math.round(earned * 10) / 10, possible, percent, passed };
}

/** Fingerprint of the brief and tasks a learner sees (element ids are random, so they're left out). */
export function designFingerprint(inst: DInstance): string {
  return fingerprint({ brief: inst.brief, business: inst.business, tasks: inst.tasks.map((t) => [t.id, t.title, t.text, t.points]), spot: inst.spot, timer: inst.timerMin });
}
