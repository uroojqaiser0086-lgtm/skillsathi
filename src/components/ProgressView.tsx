"use client";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Crown, Flame, Trophy, Zap, BarChart3 } from "lucide-react";
import { addDays, liveStreak, pkDate } from "@/lib/dates";
import { masteryByModule } from "@/lib/path";
import type { PublicCourse, Submission, Verdict } from "@/lib/types";
import { useApp } from "./AppProvider";
import { useSubmissions } from "./useSubmissions";
import { useCourseProgress } from "./useCourseProgress";
import { ProgressParts } from "./CourseList";
import { topicRows, type TopicRow } from "@/lib/progress/course";
import { useXpEvents } from "./useXpEvents";
import { xpByDay } from "@/lib/xp/ledger";
import { useState } from "react";
import { CourseTile } from "./ds/bits";
import { courseIdOf } from "./ds/course";
import { SathiMascot } from "./sathi/SathiMascot";
import { PageTitle, StatCard } from "./ui";

const VERDICT_COLOR: Record<Verdict, string> = { correct: "#0a8458", partly: "#df9a12", incorrect: "#e0573f", unsure: "#5866d6" };
const AXIS = { fontSize: 12, fill: "#5d6b64" };
const GRID = "#efe8d8";

/** Clearly labelled sample data, shown only before the learner has answered anything. */
function sampleSubs(): Submission[] {
  const verdicts: Verdict[] = ["incorrect", "partly", "correct", "partly", "correct", "correct", "unsure", "correct", "partly", "correct"];
  const today = pkDate();
  return verdicts.map((v, i) => ({
    id: "sample-" + i,
    exerciseId: "x" + i,
    exerciseSlug: "x" + i,
    lessonId: "",
    submittedAnswer: "",
    verdict: v,
    score: { correct: 100, partly: 50, incorrect: 0, unsure: null }[v],
    xpAwarded: { correct: 20, partly: 10, incorrect: 5, unsure: 0 }[v],
    feedback: { shown: [], fix: [], follow: null },
    confidence: null,
    evaluationSource: "demo",
    createdAt: new Date(addDays(today, -(9 - i)) + "T10:00:00Z").toISOString(),
  }));
}

export function ProgressView({ courses }: { courses: PublicCourse[] }) {
  const { t, p, stats, profile } = useApp();
  const { subs, error } = useSubmissions();
  const xpEvents = useXpEvents();
  const isPremium = profile?.plan === "premium" || Boolean(profile?.isAdmin); // admins see full Premium content
  // Sample charts only for a brand-new learner: any XP (lessons, labs, simulator) means real activity.
  const noAnswers = subs !== null && subs.length === 0;
  const { saved, byCourse, loaded, enrolled, failed } = useCourseProgress(courses);
  const isSample = noAnswers && (stats?.totalXp ?? 0) === 0 && loaded && !courses.some((c) => byCourse[c.slug].started);
  const data = isSample ? sampleSubs() : subs ?? [];

  // XP per day, last 14 days (Pakistan time)
  // from the one XP ledger (graded answers, labs, Freelancing, Learn lessons, practice)
  const xpDays = isSample
    ? Array.from({ length: 14 }, (_, k) => {
        const d = addDays(pkDate(), k - 13);
        return { day: d.slice(5), xp: data.filter((s) => pkDate(new Date(s.createdAt)) === d).reduce((a, s) => a + s.xpAwarded, 0) };
      })
    : xpByDay(xpEvents ?? [], 14).map((d) => ({ day: d.day.slice(5), xp: d.xp }));

  const masteryGroups: MasteryGroup[] = isSample
    ? courses.map((c) => ({ course: c, rows: c.modules.map((m, i) => ({ id: m.id, title: m.title, kind: "practice" as const, note: "", value: [72, 40, 15][i] ?? 0 })) }))
    : [...courses].sort((a, b) => byCourse[b.slug].done - byCourse[a.slug].done).map((c) => ({ course: c, rows: topicRows(c, saved, data) }));
  const shownCourses = enrolled.length ? enrolled : courses;

  const verdictMix = (["correct", "partly", "incorrect", "unsure"] as Verdict[]).map((v) => ({ name: t(v), verdict: v, count: data.filter((s) => s.verdict === v).length }));

  // Average score per day (oldest first) for the trend line
  const byDay = new Map<string, number[]>();
  [...data].reverse().forEach((s) => {
    if (s.score === null) return;
    const d = pkDate(new Date(s.createdAt));
    byDay.set(d, [...(byDay.get(d) ?? []), s.score]);
  });
  const trend = [...byDay.entries()].sort().map(([d, xs]) => ({ day: d.slice(5), score: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) }));

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle icon={<BarChart3 />} sub={p({ en: "XP, streaks and how your scores are improving.", ur: "XP, streak aur aap ke score kaise behtar ho rahe hain." })}>{t("progressTitle")}</PageTitle>
      {error && <p className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{error}</p>}
      {isSample && (
        <p className="mb-5 rounded-2xl border-2 border-dashed border-gold-300 bg-gold-50 p-4 text-sm font-semibold text-gold-700" data-testid="sample-note">
          {p({ en: "Sample data: you have not answered any exercises yet, so these charts show an example. Your own data replaces it after your first answer.", ur: "Sample data: aap ne abhi koi exercise nahi ki, is liye yeh charts misal dikha rahe hain. Pehle jawab ke baad aap ka apna data aayega." })}
        </p>
      )}

      {noAnswers && !isSample && (
        <p className="mb-5 rounded-2xl border-2 border-line bg-sand p-4 text-sm font-semibold text-muted" data-testid="no-graded-note">
          {p({ en: "The charts below track graded practice answers, and you haven't answered any yet. XP from labs and the simulator is already in your Total XP.", ur: "Neeche wale charts graded practice ke jawab dikhate hain, aur aap ne abhi koi jawab nahi diya. Labs aur simulator ka XP aap ke Total XP mein shamil hai." })}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Zap className="h-6 w-6" aria-hidden />} tone="gold" label={t("totalXp")} value={stats?.totalXp ?? 0} />
        <StatCard icon={<Flame className="h-6 w-6" aria-hidden />} tone="coral" label={t("streak")} value={stats ? liveStreak(stats.currentStreak, stats.lastActiveDate) : 0} />
        <StatCard icon={<Trophy className="h-6 w-6" aria-hidden />} label={p({ en: "Longest streak", ur: "Sab se lamba streak" })} value={stats?.longestStreak ?? 0} />
      </div>

      {/* the same numbers as the courses page, the dashboard and the journey map */}
      <section className="card mt-5 p-5" data-testid="course-progress" aria-labelledby="cp-h">
        <h2 id="cp-h" className="text-lg font-extrabold">{p({ en: "Your courses", ur: "Aap ke courses" })}</h2>
        {failed && <p className="mt-2 text-sm text-coral-700">{p({ en: "Some progress couldn't load. Refresh the page to try again.", ur: "Kuch progress load nahi hui. Page refresh karein." })}</p>}
        <div className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {shownCourses.map((c) => (
            <Link key={c.slug} href={`/learn/${c.slug}`} className="focus-ring block min-w-0 rounded-xl p-1 hover:bg-sand" data-course={courseIdOf(c.slug) ?? "excel"}>
              <span className="flex items-center gap-2 text-sm font-bold"><CourseTile id={courseIdOf(c.slug) ?? "excel"} size={24} /> <span className="min-w-0 flex-1 truncate">{p(c.name)}</span> <span className="font-mono text-xs">{byCourse[c.slug].pct}%</span></span>
              <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--ct)]" aria-hidden><span className="block h-full rounded-full bg-[var(--cc)]" style={{ width: `${byCourse[c.slug].pct}%` }} /></span>
              <ProgressParts cp={byCourse[c.slug]} />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <XpChart days={xpDays} />
        <MasteryList groups={masteryGroups} sample={isSample} />
      </div>

      {/* Detailed insights: Premium */}
      <h2 className="mt-10 flex items-center gap-2 text-2xl font-extrabold">
        <Crown className="h-6 w-6 text-gold-500" aria-hidden /> {p({ en: "Detailed insights", ur: "Tafseeli insights" })}
      </h2>
      {!isPremium ? (
        <div className="card mt-4 p-6">
          <p className="text-muted">{p({ en: "Premium shows your answer results, score trend and a full table per topic.", ur: "Premium mein jawabon ke nataij, score ka trend aur har topic ki poori table milti hai." })}</p>
          <Link href="/pricing" className="btn btn-gold btn-sm mt-4">
            {t("upgrade")}
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 lg:grid-cols-2" data-testid="premium-insights">
          <section className="card p-5">
            <h3 className="text-lg font-extrabold">{t("verdictMix")}</h3>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={verdictMix} margin={{ top: 16, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
                  <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "#f3ecdc" }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40} shape={(props: unknown) => {
                    const q = props as { x: number; y: number; width: number; height: number; payload: { verdict: Verdict } };
                    return <rect x={q.x} y={q.y} width={q.width} height={Math.max(0, q.height)} rx={4} fill={VERDICT_COLOR[q.payload.verdict]} />;
                  }}>
                    <LabelList dataKey="count" position="top" style={{ fontSize: 12, fill: "#11241d", fontWeight: 700 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="card p-5">
            <h3 className="text-lg font-extrabold">{t("scoreTrend")}</h3>
            <div className="mt-4 h-56">
              {trend.length < 2 ? (
                <p className="text-sm text-muted">{p({ en: "Practise on two different days to see a trend.", ur: "Trend dekhne ke liye do alag dinon mein practice karein." })}</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="day" tick={AXIS} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
                    <Tooltip formatter={(v) => [`${v}%`, t("accuracy")]} />
                    <Line type="monotone" dataKey="score" stroke="#0a8458" strokeWidth={2} dot={{ r: 4, fill: "#0a8458", stroke: "#fff", strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>
          {!isSample && (
            <section className="card overflow-x-auto p-5 lg:col-span-2">
              <h3 className="text-lg font-extrabold">{t("masteryByTopic")}</h3>
              <table className="mt-3 w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b-2 border-line text-left text-muted">
                    <th className="py-2" scope="col">{t("module")}</th>
                    <th className="py-2 text-right" scope="col">{t("answered")}</th>
                    <th className="py-2 text-right" scope="col">{t("accuracy")}</th>
                    <th className="py-2 text-right" scope="col">{p({ en: "Mastery", ur: "Mastery" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {masteryByModule(courses, data).map((m) => (
                    <tr key={m.module.id} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2 text-left font-semibold">{p(m.module.title)}</th>
                      <td className="py-2 text-right">{m.attempted}/{m.total}</td>
                      <td className="py-2 text-right">{m.attemptedAvg === null ? "-" : `${m.attemptedAvg}%`}</td>
                      <td className="py-2 text-right font-bold">{m.mastery}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

type MasteryGroup = { course: PublicCourse; rows: TopicRow[] };
const KIND = { lessons: { en: "Lessons", ur: "Lessons" }, practice: { en: "Practice", ur: "Practice" }, lab: { en: "Lab", ur: "Lab" } };

/** XP per day for the last 14 days: total on top, rounded teal bars, light grid. */
function XpChart({ days }: { days: { day: string; xp: number }[] }) {
  const { t, p } = useApp();
  const total = days.reduce((a, d) => a + d.xp, 0);
  const active = days.filter((d) => d.xp > 0).length;
  return (
    <section className="card p-5" data-testid="xp-chart">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-extrabold">{t("xpLast14")}</h2>
        <p className="font-mono text-sm text-muted"><b className="font-display text-2xl text-ink">{total}</b> XP</p>
      </div>
      {active < 2 ? (
        <div className="mt-6 flex items-center gap-4 rounded-[16px] bg-sand p-4">
          <span className="h-[72px] w-[72px] shrink-0"><SathiMascot size={72} pose="cheer" allow3D={false} listen={false} /></span>
          <p className="text-sm font-semibold">
            {active === 0
              ? p({ en: "No XP in the last two weeks yet. One short lesson today starts your chart.", ur: "Pichle do hafton mein abhi XP nahi. Aaj ek chhota lesson aap ka chart shuru kar dega." })
              : p({ en: "Good start! Learn on one more day and your chart will begin to show a trend.", ur: "Achha aaghaaz! Ek aur din seekhein aur chart trend dikhana shuru karega." })}
          </p>
        </div>
      ) : (
        <div className="mt-4 h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" strokeOpacity={0.6} strokeDasharray="3 4" />
              <XAxis dataKey="day" tick={AXIS} tickLine={false} axisLine={false} interval={1} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={44} />
              <Tooltip cursor={{ fill: "rgba(19,137,124,.08)" }} formatter={(v) => [`${v} XP`, "XP"]} />
              <Bar dataKey="xp" fill="#13897C" radius={[7, 7, 7, 7]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

/** Mastery by topic: one clean row per topic, grouped by course, 5 per course until "Show all". */
function MasteryList({ groups, sample }: { groups: MasteryGroup[]; sample: boolean }) {
  const { t, p } = useApp();
  const [all, setAll] = useState<Record<string, boolean>>({});
  const empty = !sample && groups.every((g) => g.rows.every((r) => r.value === 0));
  return (
    <section className="card p-5" data-testid="mastery-list">
      <h2 className="text-lg font-extrabold">{t("masteryByTopic")}</h2>
      {empty ? (
        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <span className="h-[110px] w-[110px]"><SathiMascot size={110} pose="wave" allow3D={false} listen={false} /></span>
          <p className="max-w-xs text-sm font-semibold">{p({ en: "Your topics will fill up here as you practise. Let's start with one lesson.", ur: "Practice ke saath yahan aap ke topics bharte jayenge. Chaliye ek lesson se shuru karein." })}</p>
          <Link href="/learn" className="btn btn-primary btn-sm">{p({ en: "Start a lesson", ur: "Lesson shuru karein" })}</Link>
        </div>
      ) : (
        <div className="mt-3 space-y-5">
          {groups.filter((g) => g.rows.length).map((g) => {
            const id = courseIdOf(g.course.slug) ?? "excel";
            const open = all[g.course.slug];
            const rows = open ? g.rows : g.rows.slice(0, 5);
            return (
              <div key={g.course.slug} data-course={id}>
                <p className="mb-1.5 flex items-center gap-2 text-sm font-bold"><CourseTile id={id} size={22} /> {p(g.course.name)}</p>
                <ul className="grid gap-1">
                  {rows.map((r) => (
                    <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_minmax(60px,34%)_40px] items-center gap-3 text-sm">
                      <span className="min-w-0"><span className="block truncate" title={p(r.title)}>{p(r.title)}</span>{!sample && <span className="block text-[11px] text-muted">{p(KIND[r.kind])}{r.note ? ` · ${r.note}` : ""}</span>}</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-[var(--ct)]" aria-hidden><span className="block h-full rounded-full bg-[var(--cc)]" style={{ width: `${r.value}%` }} /></span>
                      <span className="text-right font-mono text-xs font-bold">{r.value}%</span>
                    </li>
                  ))}
                </ul>
                {g.rows.length > 5 && (
                  <button type="button" className="mt-1 text-xs font-bold text-[var(--cc)] hover:underline" onClick={() => setAll((x) => ({ ...x, [g.course.slug]: !open }))} aria-expanded={!!open}>
                    {open ? p({ en: "Show less", ur: "Kam dikhayein" }) : p({ en: `Show all (${g.rows.length})`, ur: `Sab dikhayein (${g.rows.length})` })}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
