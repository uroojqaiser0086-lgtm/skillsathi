"use client";
// Practical-lab work inside History and the Mistake Gym, so all four labs and the projects show up
// alongside lesson questions.
import { EmptyIllustration } from "@/components/brand/EmptyIllustration";
import Link from "next/link";
import { lessonsForExercise } from "../learn/ConceptDrawer";
import { lessonHref } from "@content/learn";
import { useEffect, useState } from "react";
import { CheckCircle2, FlaskConical, RotateCcw, XCircle } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { labItemInfo } from "@/lib/labs/titles";
import { labGym, loadLabAttempts, type LabAttempt } from "@/services/labHistory";
import { useApp } from "../AppProvider";

export function useLabAttempts() {
  const [rows, setRows] = useState<LabAttempt[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    loadLabAttempts().then(setRows).catch(() => setErr(true));
  }, []);
  return { rows, err };
}

export function LabHistorySection() {
  const { p, lang } = useApp();
  const { rows, err } = useLabAttempts();
  const [shown, setShown] = useState(15);
  if (err) return <p className="card mt-5 p-5 text-sm text-coral-700">{p({ en: "Couldn't load your lab work.", ur: "Lab ka kaam load nahi hua." })}</p>;
  if (!rows) return <div className="card mt-5 h-24 animate-pulse" />;
  const firstVsBest = new Map<string, { first: number; best: number; n: number; lab: string }>();
  for (const r of [...rows].reverse()) {
    const cur = firstVsBest.get(r.id);
    firstVsBest.set(r.id, cur ? { ...cur, best: Math.max(cur.best, r.percent), n: cur.n + 1 } : { first: r.percent, best: r.percent, n: 1, lab: r.lab });
  }
  const improved = [...firstVsBest.entries()].filter(([, v]) => v.n > 1 && v.best > v.first).slice(0, 8);
  return (
    <section className="card mt-5 p-5" data-testid="history-labs">
      <h2 className="flex items-center gap-2 text-xl font-extrabold"><FlaskConical className="h-5 w-5 text-iris-600" aria-hidden /> {p({ en: "Practical labs", ur: "Practical labs" })}</h2>
      {rows.length === 0 ? (
        <EmptyIllustration compact pose="explain" title={p({ en: "No lab work yet", ur: "Abhi koi lab kaam nahi" })} body={p({ en: "Try the Excel Lab, Design Studio, Marketing Studio or Freelancing practice.", ur: "Excel Lab, Design Studio, Marketing Studio ya Freelancing practice try karein." })} />
      ) : (
        <>
          <ul className="mt-3 divide-y divide-line">
            {rows.slice(0, shown).map((r, i) => {
              const info = labItemInfo(r.id, r.lab);
              return (
                <li key={`${r.id}-${i}`} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  {r.passed ? <CheckCircle2 className="h-4 w-4 text-jade-500" aria-hidden /> : <XCircle className="h-4 w-4 text-coral-500" aria-hidden />}
                  <Link href={info.href} className="min-w-0 flex-1 font-semibold hover:underline">{p(info.title)}</Link>
                  <span className="text-xs text-muted">{p(info.labLabel)}</span>
                  <span className="font-bold">{r.percent}%</span>
                  <span className="text-xs text-muted">{formatDate(r.at, lang)}</span>
                </li>
              );
            })}
          </ul>
          {rows.length > shown && <button className="btn btn-ghost btn-sm mt-3" onClick={() => setShown(shown + 20)}>{p({ en: "Show more", ur: "Aur dikhayein" })}</button>}
          {improved.length > 0 && (
            <div className="mt-4">
              <h3 className="font-bold">{p({ en: "Improved after trying again", ur: "Dobara koshish ke baad behtar" })}</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {improved.map(([id, v]) => (
                  <li key={id}>{p(labItemInfo(id, v.lab).title)}: <span className="text-muted">{v.first}%</span> → <span className="font-bold text-jade-700">{v.best}%</span> <span className="text-xs text-muted">({v.n} {p({ en: "tries", ur: "koshishen" })})</span></li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function LabGymSection() {
  const { p } = useApp();
  const { rows, err } = useLabAttempts();
  if (err || !rows) return null;
  const { open, fixed, repeated } = labGym(rows);
  if (!open.length && !fixed) return null;
  return (
    <section id="gym-labs" className="card mt-5 scroll-mt-24 p-5" data-testid="gym-labs">
      <h2 className="text-xl font-extrabold">{p({ en: "Lab work to fix", ur: "Lab ka kaam jo theek karna hai" })}</h2>
      <p className="mt-1 text-sm text-muted">{p({ en: `Practical tasks you tried but haven't passed yet. Fixed so far: ${fixed}.`, ur: `Practical kaam jo try kiye lekin abhi paas nahi. Ab tak theek: ${fixed}.` })}</p>
      {repeated.length > 0 && (
        <div className="mt-3 rounded-xl bg-gold-50 p-3 text-sm" data-testid="gym-labs-repeated">
          <p className="font-bold">{p({ en: "Mistakes you keep making", ur: "Baar baar hone wali ghaltiyan" })}</p>
          <ul className="mt-1 list-disc pl-5">
            {repeated.map((r) => <li key={r.b.en}>{p(r.b)} <span className="text-xs text-muted">×{r.n}</span></li>)}
          </ul>
        </div>
      )}
      <ul className="mt-3 divide-y divide-line">
        {open.slice(0, 12).map((o) => {
          const info = labItemInfo(o.id, o.lab);
          return (
            <li key={o.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 font-semibold">{p(info.title)}</span>
                <span className="text-xs text-muted">{p(info.labLabel)} · {p({ en: "best", ur: "behtareen" })} {o.best}% · {o.attempts} {p({ en: "tries", ur: "koshishen" })}</span>
                {lessonsForExercise(o.id).slice(0, 1).map((x) => (
                  <Link key={x.lesson.id} href={lessonHref(x.course, x.lesson.id)} className="btn btn-ghost btn-sm" data-testid={`gym-learn-${o.id}`}>{p({ en: "Learn this concept", ur: "Concept seekhein" })}</Link>
                ))}
                <Link href={info.href} className="btn btn-ghost btn-sm inline-flex items-center gap-1"><RotateCcw className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Retry", ur: "Dobara" })}</Link>
              </div>
              {o.misses.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-sm text-ink/80">
                  {o.misses.slice(0, 2).map((m) => <li key={m.en}>💡 {p(m)}</li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
