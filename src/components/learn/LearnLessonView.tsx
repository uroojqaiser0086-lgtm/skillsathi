"use client";
// One Learn lesson: objective, explanation, why it matters, visual, worked example, steps,
// common mistakes, knowledge checks, summary and a link to practise. Finishing all checks
// correctly marks the lesson complete (lesson completion, not mastery).
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FlaskConical, Lightbulb, ListChecks, Target, XCircle } from "lucide-react";
import { learnFor, lessonHref, type LearnLesson } from "@content/learn";
import { completeLesson, loadLearnDone } from "@/services/learnService";
import { useApp } from "../AppProvider";
import { Sathi, sathiFor } from "../brand/Sathi";
import { openSathi } from "../nav/sathiBus";
import { LearnVisual } from "./LearnVisual";

/** Same order every visit for the same lesson, so options don't jump around. */
function order(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

function H({ icon: Icon, children }: { icon: typeof Target; children: React.ReactNode }) {
  return <h2 className="flex items-center gap-2 text-lg font-extrabold"><Icon className="h-5 w-5 text-jade-600" aria-hidden />{children}</h2>;
}

export function LearnLessonView({ courseSlug, lessonId }: { courseSlug: string; lessonId: string }) {
  const { p, t, refresh, adminPreview, learnReady } = useApp();
  const course = learnFor(courseSlug);
  const flat = useMemo(() => course?.modules.flatMap((m) => m.lessons.map((l) => ({ m, l }))) ?? [], [course]);
  const idx = flat.findIndex((x) => x.l.id === lessonId);
  const cur = flat[idx];
  const next = flat[idx + 1];
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPicked(cur ? cur.l.checks.map(() => null) : []);
    setMsg(null);
    loadLearnDone().then((s) => setDone(s.has(lessonId))).catch(() => {});
  }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  if ((!course || !cur) && !learnReady) return <div className="card mx-auto h-64 max-w-3xl animate-pulse" aria-busy="true" />;
  if (!course || !cur) return <p className="card p-6">{p({ en: "Lesson not found.", ur: "Lesson nahi mila." })}</p>;
  const l: LearnLesson = cur.l;
  const allRight = l.checks.every((c, i) => picked[i] === c.correct);

  async function finish() {
    setBusy(true);
    const r = await completeLesson(l.id, picked as number[]);
    setBusy(false);
    if (!r.ok) return setMsg(p(r.message));
    setDone(true);
    setMsg(r.preview ? p({ en: "Admin preview: nothing was recorded.", ur: "Admin preview: kuch record nahi hua." }) : r.xpAwarded ? p({ en: `Lesson complete! +${r.xpAwarded} XP`, ur: `Lesson mukammal! +${r.xpAwarded} XP` }) : p({ en: "Lesson complete!", ur: "Lesson mukammal!" }));
    void refresh();
  }

  return (
    <article className="mx-auto max-w-3xl space-y-5" data-testid="learn-lesson">
      <nav className="text-sm text-muted" aria-label={p({ en: "Breadcrumb", ur: "Breadcrumb" })}>
        <Link href={`/learn/${courseSlug}`} className="font-semibold hover:text-ink">{p({ en: "Course", ur: "Course" })}</Link> › {p(cur.m.title)}
      </nav>
      <header className="card p-6">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-jade-700">{p({ en: `Lesson ${idx + 1} of ${flat.length}`, ur: `Lesson ${idx + 1} / ${flat.length}` })}</p>
            <h1 className="mt-1 text-3xl font-extrabold">{p(l.title)}</h1>
            <p className="mt-2 flex items-center gap-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden /> {l.minutes} min</span>
              {done && <span className="inline-flex items-center gap-1 font-bold text-jade-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> {p({ en: "Completed", ur: "Mukammal" })}</span>}
            </p>
          </div>
          <Sathi pose="explain" course={sathiFor(courseSlug)} size={72} title="" aria-hidden />
        </div>
        <div className="mt-4 rounded-xl bg-jade-50 p-3">
          <p className="flex items-center gap-2 text-sm font-bold text-jade-800"><Target className="h-4 w-4" aria-hidden /> {p({ en: "By the end you can", ur: "Aakhir mein aap" })}</p>
          <p className="mt-1">{p(l.objective)}</p>
        </div>
      </header>

      <section className="card space-y-3 p-6">
        {l.explain.map((x, i) => <p key={i} className="leading-relaxed">{p(x)}</p>)}
        <div className="rounded-xl border-l-4 border-gold-400 bg-gold-50 p-3">
          <p className="text-sm font-bold">{p({ en: "Why it matters", ur: "Yeh kyun zaroori hai" })}</p>
          <p className="mt-1 text-sm">{p(l.why)}</p>
        </div>
        {l.visual && <LearnVisual v={l.visual} />}
      </section>

      <section className="card space-y-2 p-6">
        <H icon={Lightbulb}>{p({ en: "Worked example", ur: "Misaal" })}: {p(l.example.title)}</H>
        {l.example.body.map((x, i) => <p key={i} className="leading-relaxed">{p(x)}</p>)}
      </section>

      <section className="card p-6">
        <H icon={ListChecks}>{p({ en: "Step by step", ur: "Qadam ba qadam" })}</H>
        <ol className="mt-3 space-y-2">
          {l.steps.map((s, i) => (
            <li key={i} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-jade-600 text-xs font-bold text-white">{i + 1}</span><span>{p(s)}</span></li>
          ))}
        </ol>
      </section>

      <section className="card p-6">
        <H icon={AlertTriangle}>{p({ en: "Common mistakes", ur: "Aam ghaltiyan" })}</H>
        <ul className="mt-3 space-y-3">
          {l.mistakes.map((m, i) => (
            <li key={i} className="rounded-xl bg-sand/70 p-3 text-sm">
              <p className="font-semibold text-coral-700">✗ {p(m.mistake)}</p>
              <p className="mt-1 text-jade-800">✓ {p(m.fix)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-6" aria-labelledby="checks-h">
        <h2 id="checks-h" className="text-lg font-extrabold">{p({ en: "Quick check", ur: "Fori check" })}</h2>
        <div className="mt-3 space-y-5">
          {l.checks.map((c, qi) => {
            const ans = picked[qi];
            return (
              <fieldset key={qi} data-testid={`check-${qi}`}>
                <legend className="font-semibold">{qi + 1}. {p(c.q)}</legend>
                <div className="mt-2 grid gap-2">
                  {order(c.options.length, l.id + qi).map((oi) => {
                    const on = ans === oi;
                    const tone = on ? (oi === c.correct ? "border-jade-500 bg-jade-50" : "border-coral-500 bg-coral-50") : "border-line hover:border-jade-200";
                    return (
                      <button key={oi} type="button" aria-pressed={on} disabled={done && !on} onClick={() => setPicked((x) => x.map((v, i) => (i === qi ? oi : v)))} className={`focus-ring rounded-xl border-2 px-3 py-2 text-left text-sm ${tone}`}>
                        {p(c.options[oi])}
                      </button>
                    );
                  })}
                </div>
                {ans != null && (
                  <p className={`mt-2 flex items-start gap-1.5 text-sm ${ans === c.correct ? "text-jade-800" : "text-coral-700"}`} role="status">
                    {ans === c.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
                    <span><b>{ans === c.correct ? p({ en: "Correct!", ur: "Sahi!" }) : t("incorrect")}</b> {ans === c.correct ? p(c.why) : p({ en: "Try another option.", ur: "Koi aur option try karein." })}</span>
                  </p>
                )}
              </fieldset>
            );
          })}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-extrabold">{p({ en: "Summary", ur: "Khulasa" })}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">{l.summary.map((s, i) => <li key={i}>{p(s)}</li>)}</ul>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {!done ? (
            <button className="btn btn-primary" disabled={!allRight || busy} onClick={finish} data-testid="learn-complete">
              <CheckCircle2 className="h-4 w-4" aria-hidden /> {allRight ? p({ en: "Mark lesson complete", ur: "Lesson mukammal karein" }) : p({ en: "Answer the checks to finish", ur: "Khatam karne ke liye sawal hal karein" })}
            </button>
          ) : next ? (
            <Link href={lessonHref(courseSlug, next.l.id)} className="btn btn-primary" data-testid="learn-next">{p({ en: "Next lesson", ur: "Agla lesson" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          ) : (
            <Link href={`/learn/${courseSlug}`} className="btn btn-primary">{p({ en: "Back to course", ur: "Course par wapas" })}</Link>
          )}
          {l.practice && <Link href={l.practice.href} className="btn btn-ghost"><FlaskConical className="h-4 w-4" aria-hidden /> {p(l.practice.label)}</Link>}
          <button type="button" className="btn btn-ghost" onClick={() => openSathi(p({ en: `Explain "${l.title.en}" more simply`, ur: `"${l.title.ur}" aur aasaan karke samjhayein` }))}>{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</button>
        </div>
        {adminPreview && !done && <p className="mt-2 text-xs text-muted">{p({ en: "Admin preview is on: completion won't be saved.", ur: "Admin preview on hai: completion save nahi hogi." })}</p>}
        {msg && <p className="mt-3 font-semibold text-jade-800" role="status">{msg}</p>}
      </section>
    </article>
  );
}
