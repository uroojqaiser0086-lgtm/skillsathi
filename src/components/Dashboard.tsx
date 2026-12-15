"use client";
// Personalised home, kept to six sections: welcome + Continue, My Courses, Practical Labs,
// Ask Sathi, a compact progress row and one or two recommendations.
import { featureOn } from "@/lib/adminConfig";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Briefcase, CalendarClock, Dumbbell, Flame, Megaphone, Palette, Rocket, Send, Settings2, Sheet, Sparkles, Target, Zap } from "lucide-react";
import { learnFor, lessonHref as learnHref } from "@content/learn";
import { liveStreak, pkDate } from "@/lib/dates";
import { courseMeta } from "@/lib/courseMeta";
import { lessonHref, masteryByModule, nextLesson, weakAreas } from "@/lib/path";
import type { CourseChoice, PublicCourse } from "@/lib/types";
import { listCourseChoices, CONFIDENCE } from "@/services/courseChoiceService";
import { loadLearnDone } from "@/services/learnService";
import { useApp } from "./AppProvider";
import { useSubmissions } from "./useSubmissions";
import { ProgressRing } from "./ui";
import { Avatar, sanitizeAvatar } from "./brand/Avatar";
import { Sathi, sathiFor } from "./brand/Sathi";
import { openSathi } from "./nav/sathiBus";
import { SATHI_PROMPTS } from "./sathi/SathiPanel";
import { gymSummary } from "./MistakeGym";
import { useLabRuns } from "./lab/useLabRuns";
import { useFreelanceXp } from "./freelance/useFreelanceXp";
import { useExcelState } from "./excel/useExcelState";
import { useDesignState } from "./design/useDesignState";

const LABS = [
  { href: "/excel-lab", icon: Sheet, en: "Excel Lab", ur: "Excel Lab", blurb: { en: "Real spreadsheets, checked cell by cell", ur: "Asal spreadsheets, har cell check" }, tone: "bg-jade-50 text-jade-700", id: "dash-excel-lab" },
  { href: "/design-lab", icon: Palette, en: "Design Studio", ur: "Design Studio", blurb: { en: "Posts, posters and brand kits", ur: "Posts, posters aur brand kits" }, tone: "bg-iris-50 text-iris-700", id: "dash-design-lab" },
  { href: "/marketing-studio", icon: Megaphone, en: "Marketing Lab", ur: "Marketing Lab", blurb: { en: "Plan content, run safe ad simulations", ur: "Content plan, mehfooz ad simulation" }, tone: "bg-coral-50 text-coral-700", id: "dash-marketing-lab" },
  { href: "/freelance", icon: Briefcase, en: "Freelancing Lab", ur: "Freelancing Lab", blurb: { en: "Profiles, proposals and AI clients", ur: "Profile, proposals aur AI clients" }, tone: "bg-gold-50 text-gold-700", id: "dash-freelance-lab" },
];

export function Dashboard({ courses }: { courses: PublicCourse[] }) {
  const { t, p, profile, stats, progress, usage, appSettings } = useApp();
  const { subs } = useSubmissions();
  const { runs: labRuns } = useLabRuns();
  const flXp = useFreelanceXp();
  const { state: xl } = useExcelState();
  const { state: ds } = useDesignState();
  const [choices, setChoices] = useState<CourseChoice[] | null>(null);
  const [learnDone, setLearnDone] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");

  useEffect(() => {
    listCourseChoices().then(setChoices).catch(() => setChoices([]));
    loadLearnDone().then(setLearnDone).catch(() => {});
  }, []);

  const today = pkDate();
  const xpToday =
    (subs ?? []).filter((s) => pkDate(new Date(s.createdAt)) === today).reduce((a, s) => a + s.xpAwarded, 0) +
    (labRuns ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xpAwarded, 0) +
    (flXp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0) +
    (xl?.xp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0) +
    (ds?.xp ?? []).filter((r) => pkDate(new Date(r.createdAt)) === today).reduce((a, r) => a + r.xp, 0);
  const goal = stats?.dailyGoal ?? 30;
  const streak = stats ? liveStreak(stats.currentStreak, stats.lastActiveDate) : 0;

  // My courses: the ones picked in onboarding/settings; everything if nothing was picked yet.
  const active = choices?.filter((c) => c.active) ?? [];
  const mine = active.length ? courses.filter((c) => active.some((a) => a.courseSlug === c.slug)) : courses;
  const learnStats = (slug: string) => {
    const lc = learnFor(slug);
    const all = lc?.modules.flatMap((m) => m.lessons) ?? [];
    const done = all.filter((l) => learnDone.has(l.id)).length;
    return { total: all.length, done, pct: all.length ? Math.round((done / all.length) * 100) : 0, next: all.find((l) => !learnDone.has(l.id)) };
  };

  // Continue: the most recently used course (by graded work), else the first chosen course.
  const lastLessonId = subs?.[0]?.lessonId;
  const current = mine.find((c) => c.modules.some((m) => m.lessons.some((l) => l.id === lastLessonId))) ?? mine[0];
  const curLearn = current ? learnStats(current.slug) : null;
  const graded = current ? nextLesson(current, progress, appSettings.lessonPrereqs) : null;
  const cont = curLearn?.next
    ? { href: learnHref(current!.slug, curLearn.next.id), title: curLearn.next.title, kind: { en: "Next lesson", ur: "Agla lesson" }, minutes: curLearn.next.minutes }
    : graded
      ? { href: lessonHref(current!, graded.lesson), title: graded.lesson.title, kind: { en: "Graded practice", ur: "Graded practice" }, minutes: graded.lesson.minutes }
      : null;

  // Recommendations (max 2): fix lab mistakes / weak module, else this week's challenge.
  const mastery = useMemo(() => (subs ? masteryByModule(courses, subs) : []), [subs, courses]);
  const weak = weakAreas(mastery)[0];
  const gym = subs ? gymSummary(courses, subs) : null;
  const recs: { href: string; icon: typeof Target; title: string; body: string; id: string }[] = [];
  // Starting point from the confidence the learner chose for their current course.
  const conf = current ? active.find((a) => a.courseSlug === current.slug)?.confidence : undefined;
  if (current && conf) {
    const meta = courseMeta(current.slug);
    const nextL = learnStats(current.slug).next;
    if (conf === "beginner" && nextL) recs.push({ href: learnHref(current.slug, nextL.id), icon: Sparkles, id: "dash-rec-start", title: p({ en: "Start with the basics", ur: "Bunyadi cheezon se shuru karein" }), body: p({ en: `You're new to ${current.name.en}: begin with "${nextL.title.en}".`, ur: `Aap ${current.name.ur} mein naye hain: "${nextL.title.ur}" se shuru karein.` }) });
    else if (conf === "intermediate" && meta.lab) recs.push({ href: meta.lab.href, icon: Rocket, id: "dash-rec-lab", title: p({ en: `Practise in ${meta.lab.label.en}`, ur: `${meta.lab.label.ur} mein practice karein` }), body: p({ en: "You know the basics: build speed with realistic exercises.", ur: "Bunyad aap jaante hain: asal jaisi mashqon se raftaar barhayein." }) });
    else if (conf === "advanced" && meta.project) recs.push({ href: meta.project.href, icon: Target, id: "dash-rec-final", title: p({ en: "Take on the final project", ur: "Final project karein" }), body: p({ en: `You're confident: prove it with "${meta.project.label.en}".`, ur: `Aap ko aitmaad hai: "${meta.project.label.ur}" se sabit karein.` }) });
  }
  const gymOn = featureOn(appSettings.features, "mistake_gym");
  if (gymOn && gym && gym.missed.length > 0) recs.push({ href: "/gym", icon: Dumbbell, id: "dash-gym", title: p({ en: "Fix your mistakes", ur: "Apni ghaltiyan theek karein" }), body: p({ en: `${gym.missed.length} answers are waiting in the Mistake Gym.`, ur: `Mistake Gym mein ${gym.missed.length} jawab intezar mein.` }) });
  else if (gymOn && weak) recs.push({ href: "/gym", icon: Target, id: "dash-gym", title: p({ en: "Strengthen a weak area", ur: "Kamzor hissa mazboot karein" }), body: `${p(weak.module.title)} · ${weak.attemptedAvg}%` });
  recs.push({ href: "/weekly", icon: CalendarClock, id: "dash-weekly", title: p({ en: "This week's challenge", ur: "Is hafte ka challenge" }), body: p({ en: "A short real-world task using two skills.", ur: "Do skills wala chhota asal kaam." }) });

  const first = profile?.fullName.split(" ")[0] ?? "";
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 1. Welcome + Continue */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-jade-700 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <span className="rounded-full bg-white/15 p-1"><Avatar config={sanitizeAvatar(profile?.preferences?.avatar)} size={64} label={p({ en: "Your avatar", ur: "Aap ka avatar" })} /></span>
            <div>
              <h1 className="text-3xl font-extrabold sm:text-4xl" data-testid="welcome">{t("hello")}, {first}!</h1>
              <p className="mt-1 text-white/80">{p({ en: "Small steps every day add up to real skills.", ur: "Roz chhote qadam asal skills banate hain." })}</p>
            </div>
          </div>
          <div className="flex-1 rounded-2xl bg-[var(--color-surface)] p-4 text-ink md:ml-auto md:max-w-md">
            {cont && current ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-jade-600">{t("continueLearning")} · {p(current.name)}</p>
                <p className="mt-1 text-lg font-bold" data-testid="next-lesson-title">{p(cont.title)}</p>
                <p className="text-sm text-muted">{p(cont.kind)} · {cont.minutes} {t("minutes")}</p>
                <Link href={cont.href} className="btn btn-gold mt-3 w-full" data-testid="continue-btn">{p({ en: "Continue", ur: "Jaari rakhein" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </>
            ) : (
              <p className="font-semibold">{t("allDone")}</p>
            )}
          </div>
        </div>
      </section>

      {/* 2. My courses */}
      <section aria-labelledby="my-courses">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="my-courses" className="text-2xl font-extrabold">{p({ en: "My courses", ur: "Mere courses" })}</h2>
          <Link href="/settings#courses" className="inline-flex items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><Settings2 className="h-4 w-4" aria-hidden /> {p({ en: "Change courses", ur: "Courses badlein" })}</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {mine.map((c) => {
            const ls = learnStats(c.slug);
            const conf = active.find((a) => a.courseSlug === c.slug)?.confidence;
            const confLabel = CONFIDENCE.find((x) => x.id === conf)?.label;
            const meta = courseMeta(c.slug);
            return (
              <Link key={c.id} href={`/learn/${c.slug}`} className="card focus-ring group flex flex-col p-4 transition hover:-translate-y-0.5" data-testid={`dash-course-${c.slug}`}>
                <div className="flex items-start justify-between gap-2">
                  <Sathi pose="wave" course={sathiFor(c.slug)} size={56} title="" aria-hidden />
                  {confLabel && <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold">{p(confLabel)}</span>}
                </div>
                <h3 className="mt-2 font-bold leading-tight">{p(c.name)}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-muted">{meta.skills.map((s) => p(s)).join(" · ")}</p>
                <div className="mt-auto pt-3">
                  <div className="mb-1 flex justify-between text-xs font-semibold text-muted"><span>{p({ en: "Lessons", ur: "Lessons" })}</span><span>{ls.done}/{ls.total}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full" style={{ width: `${ls.pct}%`, background: meta.accent }} /></div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* 3. Practical labs */}
        <section className="lg:col-span-2" aria-labelledby="labs-h">
          <h2 id="labs-h" className="mb-3 text-2xl font-extrabold">{p({ en: "Practical labs", ur: "Practical labs" })}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {LABS.map((l) => (
              <Link key={l.href} href={l.href} className="card focus-ring flex items-center gap-3 p-4 hover:border-jade-200" data-testid={l.id}>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${l.tone}`}><l.icon className="h-5 w-5" aria-hidden /></span>
                <span className="min-w-0">
                  <span className="block font-bold">{p({ en: l.en, ur: l.ur })}</span>
                  <span className="block text-sm text-muted">{p(l.blurb)}</span>
                </span>
              </Link>
            ))}
          </div>
          <Link href="/projects" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-jade-700 hover:underline" data-testid="dash-projects"><Rocket className="h-4 w-4" aria-hidden /> {p({ en: "Cross-course project: Build a Business", ur: "Cross-course project: Business banayein" })}</Link>
        </section>

        {/* 4. Ask Sathi */}
        <section className="card flex flex-col p-5" aria-labelledby="sathi-h">
          <div className="flex items-center gap-3">
            <Sathi pose="explain" size={64} title="" aria-hidden />
            <div>
              <h2 id="sathi-h" className="text-xl font-extrabold">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</h2>
              <p className="text-sm text-muted">{p({ en: "Your AI learning companion", ur: "Aap ka AI learning saathi" })}</p>
            </div>
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); openSathi(q.trim() || undefined); setQ(""); }}>
            <label htmlFor="home-sathi" className="sr-only">{p({ en: "Your question", ur: "Aap ka sawal" })}</label>
            <input id="home-sathi" className="input py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Ask anything about your lessons…", ur: "Lessons ke baare mein kuch bhi poochein…" })} maxLength={500} data-testid="home-sathi-input" />
            <button className="btn btn-primary btn-sm" aria-label={p({ en: "Ask", ur: "Poochein" })}><Send className="h-4 w-4" aria-hidden /></button>
          </form>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SATHI_PROMPTS.slice(0, 3).map((s) => <button key={s.en} type="button" onClick={() => openSathi(p(s))} className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold hover:bg-iris-100">{p(s)}</button>)}
          </div>
        </section>
      </div>

      {/* 5. Compact progress */}
      <section className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-4" aria-label={p({ en: "Your progress", ur: "Aap ki progress" })}>
        <div className="flex items-center gap-3">
          <ProgressRing value={(xpToday / goal) * 100} size={56} stroke={7}><span className="text-sm font-extrabold" data-testid="xp-today">{xpToday}</span></ProgressRing>
          <div><p className="text-xs font-bold uppercase text-muted">{t("dailyGoal")}</p><p className="font-bold">{xpToday}/{goal} XP</p></div>
        </div>
        <div className="flex items-center gap-3"><Flame className="h-8 w-8 text-coral-500" aria-hidden /><div><p className="text-xs font-bold uppercase text-muted">{t("streak")}</p><p className="text-xl font-extrabold" data-testid="stat-streak">{streak}</p></div></div>
        <div className="flex items-center gap-3"><Zap className="h-8 w-8 text-gold-500" aria-hidden /><div><p className="text-xs font-bold uppercase text-muted">{t("totalXp")}</p><p className="text-xl font-extrabold" data-testid="stat-xp">{stats?.totalXp ?? 0}</p></div></div>
        <div className="flex items-center gap-3"><Sparkles className="h-8 w-8 text-iris-500" aria-hidden /><div><p className="text-xs font-bold uppercase text-muted">{t("aiMarkedThisMonth")}</p><p className="text-xl font-extrabold" data-testid="usage">{usage?.used ?? 0} <span className="text-sm text-muted">/ {usage?.limit ?? 0}</span></p></div></div>
        <Link href="/progress" className="col-span-2 text-sm font-bold text-jade-700 hover:underline sm:col-span-4">{p({ en: "See full progress, history and certificates →", ur: "Poori progress, history aur certificates →" })}</Link>
      </section>

      {/* 6. Recommendations */}
      <section aria-labelledby="recs-h">
        <h2 id="recs-h" className="mb-3 text-2xl font-extrabold">{p({ en: "Recommended for you", ur: "Aap ke liye mashwara" })}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {recs.slice(0, 2).map((r) => (
            <Link key={r.href + r.title} href={r.href} className="card focus-ring flex items-center gap-3 p-4 hover:border-gold-300" data-testid={r.id}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold-50 text-gold-700"><r.icon className="h-5 w-5" aria-hidden /></span>
              <span className="min-w-0"><span className="block font-bold">{r.title}</span><span className="block text-sm text-muted">{r.body}</span></span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted" aria-hidden />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
