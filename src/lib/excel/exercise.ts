// Exercise model for the Excel Analytics Lab. An exercise turns a seed into an instance: a
// workbook built from a fictional Pakistani business, a brief, and tasks with deterministic
// checks. The same seed always gives the same instance, so the server can rebuild it and
// re-check a learner's workbook without trusting the browser.
import { QUALITY_MSG, qualityIssues } from "@/lib/quality/text";
import type { Bi } from "@content/types";
import { hash32 } from "@/lib/lab/random";
import type { Workbook } from "./engine";
import type { TaskResult } from "./checks";

export type ExLevel = "beginner" | "intermediate" | "advanced";
export type ExKind = "lesson" | "challenge" | "capstone";

export type ExTask = {
  id: string;
  title: Bi;
  text: Bi;
  /** cells to highlight, like "Sales!J2" or "Sales!D2:D21" */
  cells?: string[];
  hints: [Bi, Bi, Bi];
  points: number;
  /** rubric criterion this task counts towards (capstone and challenges) */
  criterion?: string;
  check: (wb: Workbook) => TaskResult;
};

export type Insight = { prompt: Bi; mustMention: string[]; mentionsFrom?: (wb: Workbook) => string[]; minWords: number; maxWords: number; points: number };

export type Instance = { wb: Workbook; business: string; brief: Bi; tasks: ExTask[]; insight?: Insight; facts?: Record<string, string | number> };

export type Exercise = {
  id: string;
  level: ExLevel;
  kind: ExKind;
  code: string; // "B1", "I3", "C-A", "CAP"
  title: Bi;
  summary: Bi;
  minutes: number;
  objectives: Bi[];
  skills: string[];
  prereq: string[];
  xp: number;
  /** pass mark as a percentage (lessons need every task right) */
  passMark: number;
  make: (seed: number) => Instance;
};

export type TaskOutcome = { id: string; ok: boolean; score: number; points: number; code?: string; msg: Bi; got?: string; want?: string };

export type Grade = { tasks: TaskOutcome[]; insight?: { score: number; points: number; notes: Bi[] }; earned: number; possible: number; percent: number; passed: boolean };

export function seedFor(userKey: string, exerciseId: string, variant: number) {
  return hash32(`${userKey}:${exerciseId}:${variant}`);
}

/** Random letters or word salad in the written part stop a pass, whatever the sheet scored. */
export const meaningless = (text: string) => !!text.trim() && qualityIssues(text).some((i) => i === "gibberish" || i === "salad");

export function insightScore(text: string, ins: Insight): { score: number; notes: Bi[] } {
  const t = text.trim();
  const n = t ? t.split(/\s+/).length : 0;
  const notes: Bi[] = [];
  if (!t) return { score: 0, notes: [{ en: "Write your insights and recommendation.", ur: "Apni insights aur recommendation likhein." }] };
  const issues = qualityIssues(t);
  if (issues.length) return { score: 0, notes: issues.map((i) => QUALITY_MSG[i]) };
  let s = 0;
  const low = t.toLowerCase();
  const mentioned = ins.mustMention.filter((m) => low.includes(m.toLowerCase()));
  s += 0.4 * (ins.mustMention.length ? mentioned.length / ins.mustMention.length : 1);
  if (ins.mustMention.length && mentioned.length < ins.mustMention.length) notes.push({ en: `Name the key finding${ins.mustMention.length > 1 ? "s" : ""} from your numbers: ${ins.mustMention.filter((m) => !mentioned.includes(m)).join(", ")}.`, ur: `Apne numbers se aham nateeja likhein: ${ins.mustMention.filter((m) => !mentioned.includes(m)).join(", ")}.` });
  if (/\d/.test(t)) s += 0.2;
  else notes.push({ en: "Back your point with at least one number from the sheet.", ur: "Apni baat ko sheet ke kam az kam ek number se sabit karein." });
  if (/\b(should|recommend|suggest|focus|increase|reduce|cut|stop|start|invest|move)\b/i.test(t)) s += 0.25;
  else notes.push({ en: "End with a clear action the business should take.", ur: "Aakhir mein ek wazeh action likhein jo business ko lena chahiye." });
  if (n >= ins.minWords && n <= ins.maxWords) s += 0.15;
  else notes.push(n < ins.minWords ? { en: `Explain a little more (at least ${ins.minWords} words).`, ur: `Thora aur samjhayein (kam az kam ${ins.minWords} alfaz).` } : { en: `Keep it under ${ins.maxWords} words. A manager wants the point quickly.`, ur: `${ins.maxWords} alfaz se kam rakhein. Manager ko baat jaldi chahiye.` });
  return { score: Math.min(1, s), notes };
}

export function grade(ex: Exercise, inst: Instance, wb: Workbook, insightText = ""): Grade {
  const tasks: TaskOutcome[] = inst.tasks.map((t) => {
    let r: TaskResult;
    try {
      r = t.check(wb);
    } catch {
      r = { ok: false, score: 0, code: "structure", msg: { en: "We couldn't check this task. Try Reset if the sheet looks broken.", ur: "Yeh task check nahi ho saka. Sheet kharab lagay to Reset karein." } };
    }
    return { id: t.id, ok: r.ok, score: r.ok ? 1 : r.score, points: t.points, code: r.code, msg: r.msg, got: r.got, want: r.want };
  });
  let earned = tasks.reduce((a, t) => a + t.points * t.score, 0);
  let possible = tasks.reduce((a, t) => a + t.points, 0);
  let insight: Grade["insight"];
  if (inst.insight) {
    const ins = inst.insight.mentionsFrom ? { ...inst.insight, mustMention: inst.insight.mentionsFrom(wb).filter(Boolean) } : inst.insight;
    const s = insightScore(insightText, ins);
    insight = { score: s.score, points: inst.insight.points, notes: s.notes };
    earned += s.score * inst.insight.points;
    possible += inst.insight.points;
  }
  const percent = possible ? Math.round((earned / possible) * 100) : 0;
  const passed = ex.kind === "lesson" ? tasks.every((t) => t.ok) && (!insight || insight.score >= 0.5) : percent >= ex.passMark && !meaningless(insightText);
  return { tasks, insight, earned: Math.round(earned * 10) / 10, possible, percent, passed };
}
