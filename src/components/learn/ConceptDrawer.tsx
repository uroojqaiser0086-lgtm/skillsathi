"use client";
// "Learn this concept": a floating button on practical activities that opens a reference drawer
// with the matching Learn lesson(s). The drawer sits on top of the workspace, so nothing the
// learner has typed is lost; the full lesson opens in a new tab.
import { createPortal } from "react-dom";
import { FeatureGate } from "../FeatureGate";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, ExternalLink, X } from "lucide-react";
import { allLessons, lessonHref, lessonsForTags } from "@content/learn";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { LearnVisual } from "./LearnVisual";

const COURSE_BY_PREFIX: [RegExp, string][] = [
  [/^xl-/, "excel-for-work"],
  [/^ds-/, "canva-small-business"],
  [/^mk-/, "social-media-management"],
  [/^(fl|fp)-/, "freelancing-basics"],
];

export const MISTAKE_EVENT = "ss-mistakes";

/** Words from the parts of a lab grade that went wrong (failed tasks, missed design flaws). */
export function mistakeTexts(grade: unknown): string[] {
  const g = (grade ?? {}) as { tasks?: { ok: boolean; code?: string; msg?: { en?: string }; got?: string; want?: string }[]; items?: { ok: boolean; notes?: { ok: boolean; msg?: { en?: string } }[]; explain?: { en?: string } }[]; spot?: { missed?: string[] } };
  const out: string[] = [];
  for (const t of g.tasks ?? []) if (!t.ok) out.push(t.code ?? "", t.msg?.en ?? "", t.want ?? "");
  for (const it of g.items ?? []) if (!it.ok) out.push(...(it.notes ?? []).filter((n) => !n.ok).map((n) => n.msg?.en ?? ""), it.explain?.en ?? "");
  const FLAW: Record<string, string> = { contrast: "contrast", small: "font", edge: "spacing", misalign: "alignment", fonts: "fonts", colours: "colour", overlap: "overlap", hierarchy: "hierarchy" };
  out.push(...(g.spot?.missed ?? []).map((f) => FLAW[f] ?? f));
  return out.filter(Boolean);
}

/** Tell the "Learn this concept" button what went wrong, so it can point at the matching lesson. */
export function reportMistakes(exerciseId: string, grade: unknown) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MISTAKE_EVENT, { detail: { exerciseId, texts: mistakeTexts(grade) } }));
}

/** Lessons whose tags appear in the mistake texts, best match first. */
export function lessonsForMistakes(texts: string[], exerciseId: string) {
  const course = COURSE_BY_PREFIX.find(([re]) => re.test(exerciseId))?.[1];
  const hay = ` ${texts.join(" ").toLowerCase().replace(/[^a-z0-9#/$ -]/g, " ")} `;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return allLessons()
    .filter((x) => !course || x.course === course)
    .map((x) => ({ x, hits: (x.lesson.tags ?? []).filter((t) => new RegExp(`(^|[^a-z])${esc(t.toLowerCase())}([^a-z]|$)`).test(hay)).length }))
    .filter((r) => r.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2)
    .map((r) => r.x);
}

export function lessonsForExercise(exerciseId: string, extraTags: string[] = []) {
  const direct = allLessons().filter((x) => x.lesson.practice?.href.endsWith(`/${exerciseId}`));
  if (direct.length) return direct.slice(0, 3);
  const course = COURSE_BY_PREFIX.find(([re]) => re.test(exerciseId))?.[1];
  return lessonsForTags([...exerciseId.split("-"), ...extraTags], course, 3);
}

export function ConceptDrawer(props: { exerciseId: string; tags?: string[] }) {
  return <FeatureGate feature="concept_drawer" quiet><ConceptDrawerInner {...props} /></FeatureGate>;
}

function ConceptDrawerInner({ exerciseId, tags = [] }: { exerciseId: string; tags?: string[] }) {
  const { p, learnVersion } = useApp();
  const [focus, setFocus] = useState<ReturnType<typeof lessonsForMistakes>>([]);
  useEffect(() => {
    setFocus([]);
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ exerciseId: string; texts: string[] }>).detail;
      if (d?.exerciseId === exerciseId) setFocus(lessonsForMistakes(d.texts, exerciseId));
    };
    window.addEventListener(MISTAKE_EVENT, on);
    return () => window.removeEventListener(MISTAKE_EVENT, on);
  }, [exerciseId]);
  const items = useMemo(() => {
    const base = lessonsForExercise(exerciseId, tags);
    const ids = new Set(focus.map((x) => x.lesson.id));
    return [...focus, ...base.filter((x) => !ids.has(x.lesson.id))].slice(0, 4);
  }, [exerciseId, tags, learnVersion, focus]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  // The workspace header has <span id="concept-slot">; it can appear after the workspace loads.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let tries = 0;
    const find = () => {
      const el = document.getElementById("concept-slot");
      if (el) return setSlot(el);
      if (++tries < 40) t = window.setTimeout(find, 250);
    };
    let t = window.setTimeout(find, 0);
    return () => window.clearTimeout(t);
  }, [exerciseId]);
  if (!items.length) return null;
  const cur = items[Math.min(sel, items.length - 1)];
  const l = cur.lesson;
  return (
    <>
      {(() => {
        const btn = (
          <button type="button" onClick={() => { setSel(0); setOpen(true); }} title={focus.length ? p({ en: `Review: ${focus[0].lesson.title.en}`, ur: `Dobara parhein: ${focus[0].lesson.title.ur}` }) : p({ en: "Learn this concept", ur: "Yeh concept seekhein" })} data-testid="concept-open"
            className={`inline-flex max-w-[16rem] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold ${slot ? "" : "fixed bottom-4 left-3 z-40 shadow-lg"} ${focus.length ? "bg-gold-400 text-ink hover:bg-gold-300" : "bg-jade-700 text-white hover:bg-jade-800"}`}>
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden /> <span className={slot ? "truncate" : "sr-only"}>{focus.length ? p({ en: `Review: ${focus[0].lesson.title.en}`, ur: `Dobara parhein: ${focus[0].lesson.title.ur}` }) : p({ en: "Learn this concept", ur: "Yeh concept seekhein" })}</span>
          </button>
        );
        // In the lab's header when it has a slot (never on top of the grid or canvas).
        return slot ? createPortal(btn, slot) : btn;
      })()}
      {open && (
        <Portal>
        <div className="fixed inset-0 z-[75] flex justify-start" role="dialog" aria-modal="true" aria-label={p({ en: "Concept reference", ur: "Concept reference" })}>
          <button className="absolute inset-0 bg-black/30" aria-label={p({ en: "Close", ur: "Band karein" })} onClick={() => setOpen(false)} />
          <aside className="relative h-full w-full max-w-md overflow-y-auto bg-cream p-5 shadow-2xl" data-testid="concept-drawer">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-jade-700">{p({ en: "Concept reference", ur: "Concept reference" })}</p>
              <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-sand" aria-label={p({ en: "Close", ur: "Band karein" })}><X className="h-5 w-5" aria-hidden /></button>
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
        </Portal>
      )}
    </>
  );
}
