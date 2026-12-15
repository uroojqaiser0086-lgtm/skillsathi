// Builds the journey checkpoints for one course from data the app already has: the Learn modules
// (Beginner), and the course lab's practical tasks by level (Beginner, Intermediate, Advanced),
// ending at the final project. Status comes from saved Learn progress and the learner's best lab
// results. Nothing is invented: steps without saved progress are simply "open".
import { learnFor, lessonHref } from "@content/learn";
import { CATALOG, LAB_META, type Lab } from "@/lib/portfolio/catalog";
import type { Best } from "@/lib/portfolio/report";
import { courseMeta } from "@/lib/courseMeta";
import type { Bi } from "@/lib/types";
import type { JourneyItem } from "../three/engine";

export type Step = JourneyItem & { titleBi: Bi; href: string; id: string };

export function buildSteps(courseSlug: string, learnDone: Set<string>, best: Record<string, Best>, pick: (b: Bi) => string): Step[] {
  const steps: Omit<Step, "st" | "title">[] = [];
  const lc = learnFor(courseSlug);
  for (const m of lc?.modules ?? []) {
    const next = m.lessons.find((l) => !learnDone.has(l.id)) ?? m.lessons[0];
    if (!next) continue;
    steps.push({ id: `m:${m.id}`, titleBi: m.title, kind: "lesson", lvl: "beg", href: lessonHref(courseSlug, next.id) });
  }
  const lab = (Object.keys(LAB_META) as Lab[]).find((l) => LAB_META[l].course === courseSlug);
  const lvl = { beginner: "beg", intermediate: "int", advanced: "adv" } as const;
  for (const level of ["beginner", "intermediate", "advanced"] as const) {
    for (const c of CATALOG.filter((x) => x.lab === lab && x.level === level && x.kind !== "capstone")) {
      steps.push({ id: c.id, titleBi: c.title, kind: c.kind === "challenge" ? "sim" : "practice", lvl: lvl[level], href: c.href });
    }
  }
  const cap = CATALOG.find((x) => x.lab === lab && x.kind === "capstone");
  const project = courseMeta(courseSlug).project;
  if (cap) steps.push({ id: cap.id, titleBi: cap.title, kind: "project", lvl: "adv", href: cap.href });
  else if (project) steps.push({ id: `p:${courseSlug}`, titleBi: project.label, kind: "project", lvl: "adv", href: project.href });

  const isDone = (s: (typeof steps)[number]) => {
    if (s.id.startsWith("m:")) {
      const m = lc?.modules.find((x) => `m:${x.id}` === s.id);
      return Boolean(m && m.lessons.length && m.lessons.every((l) => learnDone.has(l.id)));
    }
    return Boolean(best[s.id]?.passed);
  };
  // the road needs at least one step per level
  const ok = (["beg", "int", "adv"] as const).every((l) => steps.some((s) => s.lvl === l));
  if (!ok) return [];
  let nextSet = false;
  return steps.map((s) => {
    const done = isDone(s);
    let st: JourneyItem["st"] = done ? "d" : "o";
    if (!done && !nextSet) {
      st = "n";
      nextSet = true;
    }
    return { ...s, st, title: pick(s.titleBi) };
  });
}
