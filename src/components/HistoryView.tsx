"use client";
import { EmptyIllustration } from "@/components/brand/EmptyIllustration";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bot, CheckCircle2, FlaskConical, TrendingUp, History } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { flatLessons } from "@/lib/path";
import type { PublicCourse, Submission } from "@/lib/types";
import { useApp } from "./AppProvider";
import { LabHistorySection } from "./labs/LabSections";
import { useSubmissions } from "./useSubmissions";
import { useCourseProgress } from "./useCourseProgress";
import { findLesson, lessonHref as learnHref } from "@content/learn";
import { PageTitle, VERDICT_STYLE } from "./ui";

/** Everything here is read from the data source (Supabase in production), not from page state. */
export function HistoryView({ courses }: { courses: PublicCourse[] }) {
  const { t, p, lang, progress } = useApp();
  const { log } = useCourseProgress(courses);
  const [doneShown, setDoneShown] = useState(12);
  const { subs, error } = useSubmissions();
  const [shown, setShown] = useState(20);

  const lessonInfo = new Map<string, { course: PublicCourse; title: string; slug: string }>();
  for (const c of courses) for (const { lesson } of flatLessons(c)) lessonInfo.set(lesson.id, { course: c, title: p(lesson.title), slug: lesson.slug });

  // Learn lessons and graded practice lessons together, newest first.
  const completed = [
    ...Object.values(progress).filter((x) => x.status === "completed").map((x) => {
      const info = lessonInfo.get(x.lessonId);
      return { id: x.lessonId, title: info?.title ?? x.lessonId, href: info ? `/learn/${info.course.slug}/${info.slug}` : null, kind: p({ en: "Graded practice", ur: "Graded practice" }), score: x.score, at: x.completedAt ?? "" };
    }),
    ...log.map((x) => {
      const l = findLesson(x.id);
      return { id: `learn-${x.id}`, title: l ? p(l.lesson.title) : x.id, href: l ? learnHref(l.course, x.id) : null, kind: p({ en: "Lesson", ur: "Lesson" }), score: null as number | null, at: x.at };
    }),
  ].sort((a, b) => b.at.localeCompare(a.at));

  // Improvement: exercises tried more than once, first vs latest score.
  const byEx = new Map<string, Submission[]>();
  for (const s of [...(subs ?? [])].reverse()) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s]);
  const improved = [...byEx.values()]
    .filter((list) => list.length > 1)
    .map((list) => ({ first: list[0], last: list[list.length - 1], n: list.length }))
    .slice(0, 10);

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle icon={<History />} sub={p({ en: "Lessons you finished and every answer you gave, with feedback.", ur: "Mukammal lessons aur har jawab, feedback ke saath." })}>{t("historyTitle")}</PageTitle>
      {error && <p className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{error}</p>}

      <section className="card p-5">
        <h2 className="text-xl font-extrabold">{t("completedLessons")}</h2>
        {completed.length === 0 ? (
          <EmptyIllustration compact pose="explain" title={t("noHistory")} action={<Link href="/learn" className="btn btn-primary btn-sm">{p({ en: "Start a lesson", ur: "Lesson shuru karein" })}</Link>} />
        ) : (
          <ul className="mt-3 divide-y divide-line" data-testid="completed-list">
            {completed.slice(0, doneShown).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-jade-500" aria-hidden />
                  {c.href ? <Link className="hover:underline" href={c.href}>{c.title}</Link> : c.title}
                </span>
                <span className="text-sm text-muted">{c.kind}{c.score !== null ? ` · ${c.score}%` : ""}{c.at ? ` · ${formatDate(c.at, lang)}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
        {completed.length > doneShown && <button className="btn btn-ghost btn-sm mt-3" onClick={() => setDoneShown((n) => n + 20)}>{p({ en: "Show more", ur: "Aur dikhayein" })}</button>}
      </section>

      <section className="card mt-5 p-5">
        <h2 className="flex items-center gap-2 text-xl font-extrabold">
          <TrendingUp className="h-5 w-5 text-jade-600" aria-hidden /> {t("improvement")}
        </h2>
        {improved.length === 0 ? (
          <p className="mt-2 text-muted">{p({ en: "Retry an exercise to see how your score changes.", ur: "Koi exercise dobara karein aur dekhein score kaise badalta hai." })}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b-2 border-line text-left text-muted">
                  <th className="py-2" scope="col">{t("lesson")}</th>
                  <th className="py-2 text-right" scope="col">{t("firstTry")}</th>
                  <th className="py-2 text-right" scope="col">{t("latestTry")}</th>
                  <th className="py-2 text-right" scope="col">{t("attempts")}</th>
                </tr>
              </thead>
              <tbody>
                {improved.map(({ first, last, n }) => (
                  <tr key={first.exerciseId} className="border-b border-line last:border-0">
                    <th scope="row" className="py-2 text-left font-semibold">{lessonInfo.get(first.lessonId)?.title ?? first.exerciseSlug}</th>
                    <td className="py-2 text-right">{t(first.verdict)}</td>
                    <td className="py-2 text-right font-bold">
                      {t(last.verdict)} {last.score !== null && (first.score ?? 0) < last.score && <ArrowRight className="inline h-3 w-3 -rotate-45 text-jade-600" aria-label="improved" />}
                    </td>
                    <td className="py-2 text-right">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-5">
        <h2 className="text-xl font-extrabold">{t("pastSubmissions")}</h2>
        {subs === null ? (
          <p className="mt-2 text-muted">{t("loading")}</p>
        ) : subs.length === 0 ? (
          <EmptyIllustration compact pose="think" title={log.length ? p({ en: "No graded answers yet. Your finished lessons and lab work are listed on this page.", ur: "Abhi koi graded jawab nahi. Aap ke mukammal lessons aur lab ka kaam isi page par hai." }) : t("noHistory")} />
        ) : (
          <ul className="mt-3 space-y-3" data-testid="submission-list">
            {subs.slice(0, shown).map((s) => {
              const st = VERDICT_STYLE[s.verdict];
              return (
                <li key={s.id} className="card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">{lessonInfo.get(s.lessonId)?.title ?? s.exerciseSlug}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className={`rounded-lg px-2 py-0.5 ${st.chip}`}>{t(s.verdict)}{s.score !== null ? ` · ${s.score}%` : ""}</span>
                      {s.xpAwarded > 0 && <span className="rounded-lg bg-gold-100 px-2 py-0.5 text-gold-700">+{s.xpAwarded} XP</span>}
                      <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ${s.evaluationSource === "n8n" ? "bg-iris-100 text-iris-700" : "bg-sand text-muted"}`}>
                        {s.evaluationSource === "n8n" ? <Bot className="h-3 w-3" aria-hidden /> : <FlaskConical className="h-3 w-3" aria-hidden />}
                        {s.evaluationSource === "n8n" ? t("aiBadge") : t("demoBadge")}
                      </span>
                      <span className="font-semibold text-muted">{formatDate(s.createdAt, lang)}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold text-muted">{t("yourAnswer")}: </span>
                    <span className="whitespace-pre-wrap break-words">{s.submittedAnswer}</span>
                  </p>
                  {(s.feedback.shown.length > 0 || s.feedback.follow) && (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-muted">
                      {s.feedback.shown.map((f, i) => (
                        <li key={i}>{p(f)}</li>
                      ))}
                      {s.feedback.follow && <li>{p(s.feedback.follow)}</li>}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {subs && subs.length > shown && (
          <button className="btn btn-ghost mt-4" onClick={() => setShown((n) => n + 20)}>
            {p({ en: "Show more", ur: "Aur dikhayein" })}
          </button>
        )}
      </section>
      <LabHistorySection />
    </div>
  );
}
