"use client";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Briefcase, Crown, Dumbbell, FlaskConical, Flame, Palette, Sheet, Sparkles, Target, Trophy, Zap, CalendarClock, Rocket } from "lucide-react";
import { liveStreak, pkDate } from "@/lib/dates";
import { courseCompletion, lessonHref, masteryByModule, nextLesson, weakAreas, flatLessons } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { useSubmissions } from "./useSubmissions";
import { ProgressBar, ProgressRing, StatCard } from "./ui";
import { gymSummary } from "./MistakeGym";
import { CourseIcon } from "./CourseIcon";
import { tierFor, useLeaderboard } from "./Leaderboard";
import { useLabRuns } from "./lab/useLabRuns";
import { useFreelanceXp } from "./freelance/useFreelanceXp";
import { useExcelState } from "./excel/useExcelState";
import { useDesignState } from "./design/useDesignState";

export function Dashboard({ courses }: { courses: PublicCourse[] }) {
  const { t, p, profile, stats, progress, usage } = useApp();
  const { subs } = useSubmissions();
  const { runs: labRuns } = useLabRuns();
  const flXp = useFreelanceXp();
  const { state: xl } = useExcelState();
  const { state: ds } = useDesignState();
  const { rows: league } = useLeaderboard();
  const myLeague = league?.find((r) => r.isMe);
  const myTier = tierFor(myLeague?.xp ?? 0);

  const today = pkDate();
  const xpToday =
    (subs ?? []).filter((s) => pkDate(new Date(s.createdAt)) === today).reduce((a, s) => a + s.xpAwarded, 0) +
    (labRuns ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xpAwarded, 0) +
    (flXp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0) +
    (xl?.xp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0) +
    (ds?.xp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0);
  const goal = stats?.dailyGoal ?? 30;
  const streak = stats ? liveStreak(stats.currentStreak, stats.lastActiveDate) : 0;

  // Current path: the course the learner touched most recently, else the first course.
  const lastLessonId = subs?.[0]?.lessonId;
  const current = courses.find((c) => flatLessons(c).some(({ lesson }) => lesson.id === lastLessonId)) ?? courses[0];
  const next = current ? nextLesson(current, progress) : null;
  const mastery = subs ? masteryByModule(courses, subs) : [];
  const weak = weakAreas(mastery);
  const isPremium = profile?.plan === "premium";

  // Premium: lessons to revisit, lowest score first.
  const revisit = courses
    .flatMap((c) => flatLessons(c).map(({ lesson }) => ({ c, lesson, pr: progress[lesson.id] })))
    .filter((x) => x.pr?.status === "completed" && (x.pr.score ?? 100) < 80)
    .sort((a, b) => (a.pr?.score ?? 0) - (b.pr?.score ?? 0))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-extrabold sm:text-4xl" data-testid="welcome">
        {t("hello")}, {profile?.fullName.split(" ")[0]}!
      </h1>
      <p className="mt-1 text-muted">{t("tagline")}</p>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* Continue learning */}
        <section className="jaali relative overflow-hidden rounded-[1.5rem] bg-jade-700 p-6 text-white lg:col-span-2">
          <p className="text-sm font-bold uppercase tracking-wide text-jade-100">{t("continueLearning")}</p>
          {current && (
            <>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                  <CourseIcon icon={current.icon} className="h-6 w-6" />
                </span>
                <h2 className="text-2xl font-extrabold">{p(current.name)}</h2>
              </div>
              <div className="mt-4 max-w-md">
                <div className="mb-1 flex justify-between text-sm font-semibold text-jade-100">
                  <span>{t("courseCompletion")}</span>
                  <span>{courseCompletion(current, progress).pct}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full rounded-full bg-gold-400" style={{ width: `${courseCompletion(current, progress).pct}%` }} />
                </div>
              </div>
              {next ? (
                <div className="mt-6 rounded-2xl bg-white p-4 text-ink sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-jade-600">{t("recommendedNext")}</p>
                    <p className="mt-1 text-lg font-bold" data-testid="next-lesson-title">{p(next.lesson.title)}</p>
                    <p className="text-sm text-muted">
                      {p(next.module.title)} · {next.lesson.minutes} {t("minutes")}
                    </p>
                  </div>
                  <Link href={lessonHref(current, next.lesson)} className="btn btn-gold mt-3 w-full sm:mt-0 sm:w-auto" data-testid="continue-btn">
                    {t("start")} <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              ) : (
                <p className="mt-6 rounded-2xl bg-white/15 p-4 font-semibold">{t("allDone")}</p>
              )}
            </>
          )}
        </section>

        {/* Daily goal */}
        <section className="card flex flex-col items-center justify-center p-6 text-center">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted">
            <Target className="h-4 w-4" aria-hidden /> {t("dailyGoal")}
          </p>
          <div className="mt-4">
            <ProgressRing value={(xpToday / goal) * 100} size={128} stroke={12}>
              <span className="font-display text-3xl font-extrabold" data-testid="xp-today">{xpToday}</span>
              <span className="text-xs font-semibold text-muted">/ {goal} XP</span>
            </ProgressRing>
          </div>
          {xpToday >= goal && <p className="mt-3 text-sm font-bold text-jade-700">✓ {p({ en: "Goal reached today", ur: "Aaj ka goal poora" })}</p>}
        </section>
      </div>

      {/* Stats */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Flame className="h-6 w-6" aria-hidden />} tone="coral" label={t("streak")} value={streak} testId="stat-streak" />
        <StatCard icon={<Zap className="h-6 w-6" aria-hidden />} tone="gold" label={t("totalXp")} value={stats?.totalXp ?? 0} testId="stat-xp" />
        <StatCard icon={<BookOpenCheck className="h-6 w-6" aria-hidden />} label={t("lessonsDone")} value={stats?.lessonsCompleted ?? 0} testId="stat-lessons" />
      </div>

      {/* Mistake Gym, weekly league and the practice Labs */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Link href="/gym" className="card focus-ring flex items-center gap-4 p-5 hover:border-coral-100" data-testid="dash-gym">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-coral-50 text-coral-600">
            <Dumbbell className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">Mistake Gym</span>
            <span className="block text-sm text-muted">
              {subs
                ? (() => {
                    const n = gymSummary(courses, subs).missed.length;
                    return n
                      ? p({ en: `${n} mistakes waiting to be fixed`, ur: `${n} ghaltiyan theek hone ka intezar kar rahi hain` })
                      : p({ en: "No mistakes to fix. Shabash!", ur: "Koi ghalti nahi. Shabash!" });
                  })()
                : "…"}
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/leaderboard" className="card focus-ring flex items-center gap-4 p-5 hover:border-gold-200" data-testid="dash-league">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
            <Trophy className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">
              {myTier.emoji} {myTier.name}
            </span>
            <span className="block text-sm text-muted">
              {myLeague
                ? p({ en: `#${myLeague.rank} this week · ${myLeague.xp} XP`, ur: `Is hafte #${myLeague.rank} · ${myLeague.xp} XP` })
                : p({ en: "Earn XP this week to join the league", ur: "League mein aane ke liye is hafte XP kamayein" })}
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/design-lab" className="card focus-ring flex items-center gap-4 p-5 hover:border-iris-100" data-testid="dash-design-lab">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-iris-50 text-iris-600">
            <Palette className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "Design Studio", ur: "Design Studio" })}</span>
            <span className="block text-sm text-muted">{p({ en: "Canva-style editor, real briefs, today's design brief", ur: "Canva jaisa editor, asal briefs, aaj ka design brief" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/weekly" className="card focus-ring flex items-center gap-4 p-5 hover:border-gold-200" data-testid="dash-weekly">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
            <CalendarClock className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "This week's challenge", ur: "Is hafte ka challenge" })}</span>
            <span className="block text-sm text-muted">{p({ en: "New every Thursday · bonus XP once a week", ur: "Har Jumeraat naya · hafte mein ek baar bonus XP" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/projects" className="card focus-ring flex items-center gap-4 p-5 hover:border-iris-100" data-testid="dash-projects">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Rocket className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "Build a Business", ur: "Business banayein" })}</span>
            <span className="block text-sm text-muted">{p({ en: "One project across all four courses, then My Portfolio", ur: "Chaaron courses par ek project, phir Mera Portfolio" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/excel-lab" className="card focus-ring flex items-center gap-4 p-5 hover:border-jade-200" data-testid="dash-excel-lab">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-jade-100 text-jade-700">
            <Sheet className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "Excel Analytics Lab", ur: "Excel Analytics Lab" })}</span>
            <span className="block text-sm text-muted">{p({ en: "Real spreadsheets, Pakistani business data, dashboards", ur: "Asal spreadsheets, Pakistani business data, dashboards" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/freelance" className="card focus-ring flex items-center gap-4 p-5 hover:border-jade-200" data-testid="dash-freelance-lab">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-jade-100 text-jade-700">
            <Briefcase className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</span>
            <span className="block text-sm text-muted">{p({ en: "Build a profile, publish gigs, send proposals", ur: "Profile banayein, gigs publish karein, proposals bhejein" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <Link href="/learn/social-media-management/lab" className="card focus-ring flex items-center gap-4 p-5 hover:border-iris-100" data-testid="dash-marketing-lab">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-iris-50 text-iris-600">
            <FlaskConical className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{p({ en: "Marketing Lab", ur: "Marketing Lab" })}</span>
            <span className="block text-sm text-muted">{p({ en: "Run simulated Facebook ad campaigns", ur: "Simulated Facebook ad campaigns chalayein" })}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        </Link>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Course completion */}
        <section className="card p-6 lg:col-span-2">
          <h2 className="text-xl font-extrabold">{t("courseCompletion")}</h2>
          <div className="mt-4 space-y-5">
            {courses.map((c) => {
              const cc = courseCompletion(c, progress);
              return (
                <Link key={c.id} href={`/learn/${c.slug}`} className="focus-ring block rounded-xl p-1 hover:bg-cream">
                  <div className="mb-1.5 flex justify-between gap-3 text-sm font-semibold">
                    <span>{p(c.name)}</span>
                    <span className="shrink-0 text-muted">
                      {cc.done}/{cc.total}
                    </span>
                  </div>
                  <ProgressBar value={cc.pct} label={p(c.name)} />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Usage */}
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Sparkles className="h-5 w-5 text-gold-500" aria-hidden /> {t("aiMarkedThisMonth")}
          </h2>
          <p className="mt-3 font-display text-3xl font-extrabold" data-testid="usage">
            {usage?.used ?? 0} <span className="text-lg text-muted">/ {usage?.limit ?? 0}</span>
          </p>
          <div className="mt-3">
            <ProgressBar value={usage ? (usage.used / usage.limit) * 100 : 0} tone="gold" label={t("aiMarkedThisMonth")} />
          </div>
          <p className="mt-3 text-sm text-muted">
            {t("plan")}: <strong className="text-ink">{profile?.plan === "premium" ? "Premium" : "Free"}</strong>
          </p>
          {!isPremium && (
            <Link href="/pricing" className="btn btn-ghost btn-sm mt-4">
              <Crown className="h-4 w-4 text-gold-500" aria-hidden /> {t("upgrade")}
            </Link>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Weak areas */}
        <section className="card p-6">
          <h2 className="text-xl font-extrabold">{t("weakAreas")}</h2>
          {weak.length === 0 ? (
            <p className="mt-3 text-muted">{t("noWeakAreas")}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {weak.slice(0, 4).map((w) => (
                <li key={w.module.id}>
                  <div className="mb-1 flex justify-between gap-3 text-sm font-semibold">
                    <span>{p(w.module.title)}</span>
                    <span className="text-coral-600">{w.attemptedAvg}%</span>
                  </div>
                  <ProgressBar value={w.attemptedAvg ?? 0} tone="gold" label={p(w.module.title)} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Personalised practice (Premium) */}
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Crown className="h-5 w-5 text-gold-500" aria-hidden /> {p({ en: "Personalised practice", ur: "Aap ke liye practice" })}
          </h2>
          {!isPremium ? (
            <div className="mt-3">
              <p className="text-muted">{p({ en: "Premium suggests which lessons to revisit based on your scores.", ur: "Premium aap ke scores dekh kar batata hai kaun se lessons dobara karein." })}</p>
              <Link href="/pricing" className="btn btn-gold btn-sm mt-4">
                {t("upgrade")}
              </Link>
            </div>
          ) : revisit.length === 0 ? (
            <p className="mt-3 text-muted">{p({ en: "Nothing to revisit. Every completed lesson scored 80% or more.", ur: "Dobara karne ko kuch nahi. Har mukammal lesson mein 80% ya zyada." })}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {revisit.map(({ c, lesson, pr }) => (
                <li key={lesson.id}>
                  <Link href={`${lessonHref(c, lesson)}/practice`} className="focus-ring flex items-center justify-between gap-3 rounded-xl bg-cream p-3 font-semibold hover:bg-sand">
                    <span>{p(lesson.title)}</span>
                    <span className="shrink-0 text-sm text-gold-700">{pr?.score}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
