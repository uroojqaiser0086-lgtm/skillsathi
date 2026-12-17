"use client";
// One Learn lesson: objective, explanation, why it matters, visual, worked example, steps,
// common mistakes, knowledge checks, summary and a link to practise. Finishing all checks
// correctly marks the lesson complete (lesson completion, not mastery).
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FlaskConical, Lightbulb, ListChecks, Target, XCircle } from "lucide-react";
import { learnFor, lessonHref, type LearnLesson } from "@content/learn";
import { completeLesson, loadLearnDone } from "@/services/learnService";
import { courseMeta } from "@/lib/courseMeta";
import { useApp } from "../AppProvider";
import { openSathi, sathiBus } from "../nav/sathiBus";
import { SathiMascot } from "../sathi/SathiMascot";
import { courseIdOf } from "../ds/course";
import { Celebrate } from "../ds/Celebrate";
import { Reveal } from "../ds/motion";
import { Ic } from "../ds/Icon";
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
  return <h2 className="flex items-center gap-2 text-xl font-bold"><Icon className="h-5 w-5 text-[var(--cc,var(--color-jade-600))]" aria-hidden />{children}</h2>;
}

const SECTIONS = [
  { id: "ls-learn", en: "Explanation", ur: "Wazahat" },
  { id: "ls-example", en: "Worked example", ur: "Misaal" },
  { id: "ls-steps", en: "Step by step", ur: "Qadam ba qadam" },
  { id: "ls-mistakes", en: "Common mistakes", ur: "Aam ghaltiyan" },
  { id: "ls-checks", en: "Quick check", ur: "Fori check" },
  { id: "ls-summary", en: "Summary", ur: "Khulasa" },
];

/** Reading progress (0-100) and the section currently in view, for the sidebar. */
function useReading() {
  const [pct, setPct] = useState(0);
  const [on, setOn] = useState(SECTIONS[0].id);
  useEffect(() => {
    const f = () => {
      const el = document.querySelector<HTMLElement>("[data-testid=learn-lesson]");
      if (!el) return;
      const r = el.getBoundingClientRect();
      setPct(Math.max(0, Math.min(100, Math.round(((innerHeight * 0.6 - r.top) / r.height) * 100))));
      let cur = SECTIONS[0].id;
      for (const s of SECTIONS) {
        const t = document.getElementById(s.id);
        if (t && t.getBoundingClientRect().top < innerHeight * 0.35) cur = s.id;
      }
      setOn(cur);
    };
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  return { pct, on };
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
  const [cel, setCel] = useState<{ xp: number | null } | null>(null);
  const reading = useReading();
  // After the last lesson of a module the button says so; after the last lesson it opens the lab.
  const newModule = !!next && !!cur && next.m.id !== cur.m.id;
  const lab = courseMeta(courseSlug).lab;
  const onward = next
    ? { href: lessonHref(courseSlug, next.l.id), label: newModule ? p({ en: "Continue to next module", ur: "Agle module par jayein" }) : p({ en: "Next lesson", ur: "Agla lesson" }) }
    : lab
      ? { href: lab.href, label: p({ en: `Continue to ${lab.label.en}`, ur: `${lab.label.ur} par jayein` }) }
      : { href: `/learn/${courseSlug}`, label: p({ en: "Back to course", ur: "Course par wapas" }) };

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
    if (!r.preview) setCel({ xp: r.xpAwarded || null });
    setMsg(r.preview ? p({ en: "Admin preview: nothing was recorded.", ur: "Admin preview: kuch record nahi hua." }) : r.xpAwarded ? p({ en: `Lesson complete! +${r.xpAwarded} XP`, ur: `Lesson mukammal! +${r.xpAwarded} XP` }) : p({ en: "Lesson complete!", ur: "Lesson mukammal!" }));
    void refresh();
  }

  const cid = courseIdOf(courseSlug);
  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_290px]" data-course={cid ?? undefined}>
    <div className="sticky top-16 z-30 col-span-full -mx-4 h-[3px] bg-transparent sm:-mx-6 lg:hidden" aria-hidden><span className="block h-full bg-[var(--cc,var(--color-jade-600))] transition-[width] duration-300" style={{ width: `${reading.pct}%` }} /></div>
    <article className="min-w-0 space-y-5" data-testid="learn-lesson">
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted" aria-label={p({ en: "Breadcrumb", ur: "Breadcrumb" })}>
        <Link href={`/learn/${courseSlug}`} className="inline-flex min-h-[32px] items-center font-semibold hover:text-ink">{p({ en: "Course", ur: "Course" })}</Link> <span aria-hidden>›</span> <span>{p(cur.m.title)}</span>
      </nav>
      <header className="pb-2">
        <p className="eyebrow !text-[var(--ci,var(--color-jade-700))]">{p({ en: `Lesson ${idx + 1} of ${flat.length}`, ur: `Lesson ${idx + 1} / ${flat.length}` })}</p>
        <h1 className="mt-2 text-[clamp(1.9rem,3.6vw,2.8rem)] font-bold leading-[1.08]">{p(l.title)}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="ss-chip"><Clock className="h-4 w-4" aria-hidden /> {l.minutes} min</span>
          {done && <span className="ss-chip !border-jade-200 !bg-jade-50 font-bold !text-jade-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> {p({ en: "Completed", ur: "Mukammal" })}</span>}
        </p>
        <div className="mt-5 rounded-[16px] border border-[color-mix(in_srgb,var(--cc,var(--color-jade-600))_25%,transparent)] bg-[var(--ct,var(--color-jade-50))] p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--ci,var(--color-jade-800))]"><Target className="h-4 w-4" aria-hidden /> {p({ en: "By the end you can", ur: "Aakhir mein aap" })}</p>
          <p className="mt-1">{p(l.objective)}</p>
        </div>
      </header>

      <Reveal as="section" id="ls-learn" className="card scroll-mt-24 space-y-3 p-6 text-[1.02rem]">
        {l.explain.map((x, i) => <p key={i} className="leading-relaxed">{p(x)}</p>)}
        <div className="rounded-[12px] border-l-4 border-gold-400 bg-gold-50 p-3.5">
          <p className="text-sm font-bold">{p({ en: "Why it matters", ur: "Yeh kyun zaroori hai" })}</p>
          <p className="mt-1 text-sm">{p(l.why)}</p>
        </div>
        {l.visual && <LearnVisual v={l.visual} />}
      </Reveal>

      <Reveal as="section" id="ls-example" className="card scroll-mt-24 space-y-2 p-6">
        <H icon={Lightbulb}>{p({ en: "Worked example", ur: "Misaal" })}: {p(l.example.title)}</H>
        {l.example.body.map((x, i) => <p key={i} className="leading-relaxed">{p(x)}</p>)}
      </Reveal>

      <Reveal as="section" id="ls-steps" className="card scroll-mt-24 p-6">
        <H icon={ListChecks}>{p({ en: "Step by step", ur: "Qadam ba qadam" })}</H>
        <ol className="mt-3 space-y-2">
          {l.steps.map((s, i) => (
            <li key={i} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--cc,var(--color-jade-600))] font-mono text-xs font-bold text-white">{i + 1}</span><span className="pt-0.5">{p(s)}</span></li>
          ))}
        </ol>
      </Reveal>

      <Reveal as="section" id="ls-mistakes" className="card scroll-mt-24 p-6">
        <H icon={AlertTriangle}>{p({ en: "Common mistakes", ur: "Aam ghaltiyan" })}</H>
        <ul className="mt-3 space-y-3">
          {l.mistakes.map((m, i) => (
            <li key={i} className="grid gap-2 text-sm sm:grid-cols-2">
              <p className="rounded-[12px] border border-coral-200 bg-coral-50 p-3 font-semibold text-coral-700"><XCircle className="mr-1 inline h-4 w-4 -translate-y-px" aria-hidden />{p(m.mistake)}</p>
              <p className="rounded-[12px] border border-jade-200 bg-jade-50 p-3 text-jade-800"><CheckCircle2 className="mr-1 inline h-4 w-4 -translate-y-px" aria-hidden />{p(m.fix)}</p>
            </li>
          ))}
        </ul>
      </Reveal>

      <section id="ls-checks" className="card scroll-mt-24 p-6" aria-labelledby="checks-h">
        <h2 id="checks-h" className="flex items-center gap-2 text-xl font-bold"><Ic name="checkCircle" className="h-5 w-5 text-[var(--cc,var(--color-jade-600))]" />{p({ en: "Quick check", ur: "Fori check" })}</h2>
        <div className="mt-3 space-y-5">
          {l.checks.map((c, qi) => {
            const ans = picked[qi];
            return (
              <fieldset key={qi} data-testid={`check-${qi}`}>
                <legend className="font-semibold">{qi + 1}. {p(c.q)}</legend>
                <div className="mt-2 grid gap-2">
                  {order(c.options.length, l.id + qi).map((oi) => {
                    const on = ans === oi;
                    const tone = on ? (oi === c.correct ? "border-jade-500 bg-jade-50 shadow-[0_0_0_3px_rgba(19,137,124,.15)]" : "border-coral-500 bg-coral-50 shadow-[0_0_0_3px_rgba(238,99,70,.15)]") : "border-line bg-white hover:border-[var(--cc,var(--color-jade-300))] hover:-translate-y-px";
                    return (
                      <button key={oi} type="button" aria-pressed={on} disabled={done && !on} onClick={() => { setPicked((x) => x.map((v, i) => (i === qi ? oi : v))); sathiBus.emit(oi === c.correct ? "celebrate" : "sad"); }} className={`focus-ring flex min-h-[48px] items-center gap-3 rounded-[12px] border-2 px-3.5 py-2.5 text-left text-[15px] transition ${tone}`}>
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? (oi === c.correct ? "border-jade-500 bg-jade-500 text-white" : "border-coral-500 bg-coral-500 text-white") : "border-line"}`} aria-hidden>{on && (oi === c.correct ? <Ic name="check" className="h-3.5 w-3.5" /> : <Ic name="close" className="h-3.5 w-3.5" />)}</span>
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

      <section id="ls-summary" className="card scroll-mt-24 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Ic name="list" className="h-5 w-5 text-[var(--cc,var(--color-jade-600))]" />{p({ en: "Summary", ur: "Khulasa" })}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">{l.summary.map((s, i) => <li key={i}>{p(s)}</li>)}</ul>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {!done ? (
            <button className="btn btn-primary" disabled={!allRight || busy} onClick={finish} data-testid="learn-complete">
              <CheckCircle2 className="h-4 w-4" aria-hidden /> {allRight ? p({ en: "Mark lesson complete", ur: "Lesson mukammal karein" }) : p({ en: "Answer the checks to finish", ur: "Khatam karne ke liye sawal hal karein" })}
            </button>
          ) : (
            <Link href={onward.href} className="btn btn-primary" data-testid="learn-next">{onward.label} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          )}
          {l.practice && <Link href={l.practice.href} className="btn btn-ghost"><FlaskConical className="h-4 w-4" aria-hidden /> {p(l.practice.label)}</Link>}
          <button type="button" className="btn btn-ghost" onClick={() => openSathi(p({ en: `Explain "${l.title.en}" more simply`, ur: `"${l.title.ur}" aur aasaan karke samjhayein` }))}>{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</button>
        </div>
        {adminPreview && !done && <p className="mt-2 text-xs text-muted">{p({ en: "Admin preview is on: completion won't be saved.", ur: "Admin preview on hai: completion save nahi hogi." })}</p>}
        {msg && <p className="mt-3 font-semibold text-jade-800" role="status">{msg}</p>}
      </section>
    </article>

    {/* Sidebar: Sathi in the course outfit, contents (scroll-spy), reading progress, Ask Sathi */}
    <aside className="hidden lg:block">
      <div className="sticky top-24 space-y-4">
        <div className="card overflow-hidden p-4">
          <div className="h-[170px]"><SathiMascot course={cid} size={170} pose="explain" /></div>
          <button type="button" className="btn btn-ghost btn-sm mt-2 w-full" onClick={() => openSathi(p({ en: `Explain "${l.title.en}" more simply`, ur: `"${l.title.ur}" aur aasaan karke samjhayein` }))}><Ic name="chat" className="h-4 w-4" /> {p({ en: "Ask Sathi about this", ur: "Is ke baare mein Sathi se poochein" })}</button>
        </div>
        <nav className="card p-4" aria-label={p({ en: "On this page", ur: "Is page par" })}>
          <p className="eyebrow mb-2">{p({ en: "On this page", ur: "Is page par" })}</p>
          <div className="ss-bar mb-3"><span style={{ width: `${reading.pct}%` }} /></div>
          <ol className="grid gap-0.5">
            {SECTIONS.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`} aria-current={reading.on === x.id ? "true" : undefined} className={`block rounded-lg px-2.5 py-1.5 text-sm font-semibold transition ${reading.on === x.id ? "bg-[var(--ct,var(--color-jade-50))] text-[var(--ci,var(--color-jade-800))]" : "text-muted hover:text-ink"}`}>{p(x)}</a>
              </li>
            ))}
          </ol>
        </nav>
        {l.practice && <Link href={l.practice.href} className="card flex min-h-[52px] items-center gap-3 p-4 font-semibold hover:!border-[var(--cc)]"><FlaskConical className="h-5 w-5 text-[var(--cc,var(--color-jade-600))]" aria-hidden /> {p(l.practice.label)}</Link>}
      </div>
    </aside>
    <Celebrate
      open={cel != null}
      onClose={() => setCel(null)}
      eyebrow={p({ en: "Lesson complete", ur: "Lesson mukammal" })}
      title={p({ en: "Well done!", ur: "Shabash!" })}
      text={p(l.title)}
      xp={cel?.xp}
      course={cid}
      primary={onward}
    />
    </div>
  );
}
