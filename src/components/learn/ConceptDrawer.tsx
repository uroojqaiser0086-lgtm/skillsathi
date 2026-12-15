"use client";
// "Learn this concept": a floating button on practical activities that opens a reference drawer
// with the matching Learn lesson(s). The drawer sits on top of the workspace, so nothing the
// learner has typed is lost; the full lesson opens in a new tab.
import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, ExternalLink, X } from "lucide-react";
import { allLessons, lessonHref, lessonsForTags } from "@content/learn";
import { useApp } from "../AppProvider";
import { LearnVisual } from "./LearnVisual";

const COURSE_BY_PREFIX: [RegExp, string][] = [
  [/^xl-/, "excel-for-work"],
  [/^ds-/, "canva-small-business"],
  [/^mk-/, "social-media-management"],
  [/^(fl|fp)-/, "freelancing-basics"],
];

export function lessonsForExercise(exerciseId: string, extraTags: string[] = []) {
  const direct = allLessons().filter((x) => x.lesson.practice?.href.endsWith(`/${exerciseId}`));
  if (direct.length) return direct.slice(0, 3);
  const course = COURSE_BY_PREFIX.find(([re]) => re.test(exerciseId))?.[1];
  return lessonsForTags([...exerciseId.split("-"), ...extraTags], course, 3);
}

export function ConceptDrawer({ exerciseId, tags = [] }: { exerciseId: string; tags?: string[] }) {
  const { p, learnVersion } = useApp();
  const items = useMemo(() => lessonsForExercise(exerciseId, tags), [exerciseId, tags, learnVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  if (!items.length) return null;
  const cur = items[Math.min(sel, items.length - 1)];
  const l = cur.lesson;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-jade-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-jade-800" data-testid="concept-open">
        <BookOpen className="h-4 w-4" aria-hidden /> {p({ en: "Learn this concept", ur: "Yeh concept seekhein" })}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-start" role="dialog" aria-modal="true" aria-label={p({ en: "Concept reference", ur: "Concept reference" })}>
          <button className="absolute inset-0 bg-black/30" aria-label={p({ en: "Close", ur: "Band karein" })} onClick={() => setOpen(false)} />
          <aside className="relative h-full w-full max-w-md overflow-y-auto bg-cream p-5 shadow-2xl" data-testid="concept-drawer">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-jade-700">{p({ en: "Concept reference", ur: "Concept reference" })}</p>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-sand" aria-label={p({ en: "Close", ur: "Band karein" })}><X className="h-5 w-5" aria-hidden /></button>
            </div>
            {items.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {items.map((x, i) => <button key={x.lesson.id} onClick={() => setSel(i)} className={`rounded-full px-3 py-1 text-xs font-bold ${i === sel ? "bg-jade-600 text-white" : "bg-sand"}`}>{p(x.lesson.title)}</button>)}
              </div>
            )}
            <h2 className="mt-3 text-xl font-extrabold">{p(l.title)}</h2>
            <p className="mt-1 text-sm text-muted">{p(l.objective)}</p>
            <div className="mt-3 space-y-2 text-sm leading-relaxed">{l.explain.slice(0, 2).map((x, i) => <p key={i}>{p(x)}</p>)}</div>
            {l.visual && <div className="mt-3"><LearnVisual v={l.visual} /></div>}
            <h3 className="mt-4 font-bold">{p({ en: "Steps", ur: "Qadam" })}</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{l.steps.map((s, i) => <li key={i}>{p(s)}</li>)}</ol>
            <h3 className="mt-4 font-bold">{p({ en: "Remember", ur: "Yaad rakhein" })}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{l.summary.map((s, i) => <li key={i}>{p(s)}</li>)}</ul>
            <Link href={lessonHref(cur.course, l.id)} target="_blank" rel="noopener" className="btn btn-ghost btn-sm mt-5">
              {p({ en: "Open full lesson in a new tab", ur: "Poora lesson naye tab mein" })} <ExternalLink className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        </div>
      )}
    </>
  );
}
