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
import { SathiMascot } from "./sathi/SathiMascot";
import { Ic } from "./ds/Icon";
import { CourseTile, CourseTileWithLogos, SlimBar } from "./ds/bits";
import { courseIdOf } from "./ds/course";
import { CountUp, Reveal, useTilt } from "./ds/motion";
import { AmbientSkills } from "./ds/ambient";
import { openSathi } from "./nav/sathiBus";
import { SATHI_PROMPTS } from "./sathi/SathiPanel";
import { gymSummary } from "./MistakeGym";
import { useLabRuns } from "./lab/useLabRuns";
import { useFreelanceXp } from "./freelance/useFreelanceXp";
import { useExcelState } from "./excel/useExcelState";
import { useDesignState } from "./design/useDesignState";

const LABS: { href: string; icon: typeof Sheet; en: string; ur: string; blurb: { en: string; ur: string }; tone: string; id: string; course: "excel" | "design" | "social" | "free" }[] = [
  { href: "/excel-lab", icon: Sheet, en: "Excel Lab", ur: "Excel Lab", blurb: { en: "Real spreadsheets, checked cell by cell", ur: "Asal spreadsheets, har cell check" }, tone: "bg-jade-50 text-jade-700", id: "dash-excel-lab", course: "excel" },
  { href: "/design-lab", icon: Palette, en: "Design Studio", ur: "Design Studio", blurb: { en: "Posts, posters and brand kits", ur: "Posts, posters aur brand kits" }, tone: "bg-iris-50 text-iris-700", id: "dash-design-lab", course: "design" },
  { href: "/marketing-studio", icon: Megaphone, en: "Marketing Lab", ur: "Marketing Lab", blurb: { en: "Plan content, run safe ad simulations", ur: "Content plan, mehfooz ad simulation" }, tone: "bg-coral-50 text-coral-700", id: "dash-marketing-lab", course: "social" },
  { href: "/freelance", icon: Briefcase, en: "Freelancing Lab", ur: "Freelancing Lab", blurb: { en: "Profiles, proposals and AI clients", ur: "Profile, proposals aur AI clients" }, tone: "bg-gold-50 text-gold-700", id: "dash-freelance-lab", course: "free" },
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
  // last 7 days with any saved activity (graded answers, lab runs, freelancing, Excel, design)
  const activeDays = new Set<string>([
    ...(subs ?? []).map((s) => pkDate(new Date(s.createdAt))),
    ...(labRuns ?? []).map((r) => pkDate(new Date(r.createdAt))),
    ...(flXp ?? []).map((r) => pkDate(new Date(r.createdAt))),
    ...(xl?.xp ?? []).map((r) => pkDate(new Date(r.createdAt))),
    ...(ds?.xp ?? []).map((r) => pkDate(new Date(r.createdAt))),
  ]);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    return { key: pkDate(d), label: d.toLocaleDateString(undefined, { weekday: "narrow" }) };
  });
  // recently practised: the latest graded answers, one per lesson
  const recent: { href: string; title: string; course: string }[] = [];
  for (const sub of subs ?? []) {
    if (recent.length >= 3) break;
    for (const c of courses) {
      const l = c.modules.flatMap((m) => m.lessons).find((x) => x.id === sub.lessonId);
      if (l && !recent.some((r) => r.href === lessonHref(c, l))) recent.push({ href: lessonHref(c, l), title: p(l.title), course: c.slug });
    }
  }
  const curId = current ? courseIdOf(current.slug) : null;
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AmbientSkills course={null} max={4} opacity={0.35} />
      {/* Greeting */}
      <header className="flex items-center gap-4 pt-1">
        <span className="rounded-full bg-white/70 p-1 shadow-[var(--shadow-1)]"><Avatar config={sanitizeAvatar(profile?.preferences?.avatar)} size={56} label={p({ en: "Your avatar", ur: "Aap ka avatar" })} /></span>
        <div className="min-w-0">
          <p className="eyebrow">{p({ en: "My learning", ur: "Meri learning" })}</p>
          <h1 className="mt-1 text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight" data-testid="welcome">{t("hello")}, {first}!</h1>
          <p className="mt-1 text-muted">{p({ en: "Small steps every day add up to real skills.", ur: "Roz chhote qadam asal skills banate hain." })}</p>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Continue learning (dark panel with Sathi) */}
        <Reveal as="section" className="ss-dark-panel relative grid min-h-[240px] overflow-hidden p-6 sm:grid-cols-[1fr_190px] sm:p-7" data-course={curId ?? undefined}>
          <div className="relative z-[1] flex flex-col justify-center">
            {cont && current ? (
              <>
                <p className="eyebrow !text-gold-300">{t("continueLearning")} · {p(current.name)}</p>
                <p className="mt-2 font-display text-[1.6rem] font-bold leading-tight text-white" data-testid="next-lesson-title">{p(cont.title)}</p>
                <p className="mt-1 text-sm text-muted">{p(cont.kind)} · {cont.minutes} {t("minutes")}</p>
                {curLearn && curLearn.total > 0 && (
                  <div className="mt-4 max-w-sm">
                    <div className="mb-1 flex justify-between font-mono text-xs text-[#b3c3c1]"><span>{p({ en: "Lessons", ur: "Lessons" })}</span><span>{curLearn.done}/{curLearn.total}</span></div>
                    <SlimBar value={curLearn.pct} className="!bg-white/15" label={p(current.name)} />
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={cont.href} className="btn btn-gold" data-testid="continue-btn">{p({ en: "Continue", ur: "Jaari rakhein" })} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                  <Link href={`/journey?course=${current.slug}`} className="btn btn-ghost !border-white/25 !bg-white/5 !text-white hover:!bg-white/15"><Ic name="journey" className="h-4 w-4" /> {p({ en: "Journey map", ur: "Journey map" })}</Link>
                </div>
              </>
            ) : (
              <p className="font-semibold text-white">{t("allDone")}</p>
            )}
          </div>
          <div className="relative hidden h-[210px] sm:block">
            <SathiMascot course={curId} size={200} greet />
          </div>
        </Reveal>

        {/* Daily goal + streak */}
        <div className="grid gap-4">
          <Reveal as="section" delay={80} className="card flex items-center gap-4 p-5" aria-label={t("dailyGoal")}>
            <ProgressRing value={(xpToday / goal) * 100} size={78} stroke={8}>
              <span className="font-mono text-base font-bold" data-testid="xp-today">{xpToday}</span>
            </ProgressRing>
            <div>
              <p className="eyebrow flex items-center gap-1.5"><Ic name="target" className="h-4 w-4 text-jade-600" /> {t("dailyGoal")}</p>
              <p className="mt-1 font-mono text-lg font-bold">{xpToday}/{goal} XP</p>
              <p className="text-sm text-muted">{xpToday >= goal ? p({ en: "Goal reached today. Shabaash!", ur: "Aaj ka goal poora. Shabaash!" }) : p({ en: `${Math.max(0, goal - xpToday)} XP to go today`, ur: `Aaj ${Math.max(0, goal - xpToday)} XP baaqi` })}</p>
            </div>
          </Reveal>
          <Reveal as="section" delay={140} className="card p-5" aria-label={t("streak")}>
            <div className="flex items-center justify-between">
              <p className="eyebrow flex items-center gap-1.5"><Ic name="flame" className="h-4 w-4 text-coral-500" /> {t("streak")}</p>
              <span className="font-mono text-2xl font-bold" data-testid="stat-streak">{streak}</span>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5" aria-label={p({ en: "Last 7 days", ur: "Pichhle 7 din" })}>
              {week.map((d) => (
                <div key={d.key} className="grid justify-items-center gap-1">
                  <span className={`grid h-8 w-full place-items-center rounded-lg ${activeDays.has(d.key) ? "bg-coral-500 text-white" : "bg-sand text-muted"}`}>{activeDays.has(d.key) ? <Ic name="flame" className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />}</span>
                  <span className="font-mono text-[10px] text-muted">{d.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

      {/* My learning paths */}
      <section aria-labelledby="my-courses">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="my-courses" className="flex items-center gap-2 text-2xl font-bold"><Ic name="journey" className="h-5 w-5 text-jade-600" /> {p({ en: "My courses", ur: "Mere courses" })}</h2>
          <Link href="/settings#courses" className="inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><Settings2 className="h-4 w-4" aria-hidden /> {p({ en: "Change courses", ur: "Courses badlein" })}</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {mine.map((c, i) => {
            const ls = learnStats(c.slug);
            const conf = active.find((a) => a.courseSlug === c.slug)?.confidence;
            const confLabel = CONFIDENCE.find((x) => x.id === conf)?.label;
            const meta = courseMeta(c.slug);
            const id = courseIdOf(c.slug) ?? "excel";
            return (
              <Reveal key={c.id} delay={i * 60}>
                <PathCard href={`/learn/${c.slug}`} id={id} testId={`dash-course-${c.slug}`}>
                  <CourseTileWithLogos id={id} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold leading-tight">{p(c.name)}</h3>
                      {confLabel && <span className="ss-chip !min-h-[24px] shrink-0 !text-[11px] !font-bold">{p(confLabel)}</span>}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">{ls.next ? `${p({ en: "Next", ur: "Agla" })}: ${p(ls.next.title)}` : meta.skills.map((s) => p(s)).join(" · ")}</p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <SlimBar value={ls.pct} className="flex-1" label={p(c.name)} />
                      <span className="font-mono text-xs font-semibold text-muted">{ls.done}/{ls.total}</span>
                    </div>
                  </div>
                </PathCard>
              </Reveal>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Practical labs */}
        <section className="lg:col-span-2" aria-labelledby="labs-h">
          <h2 id="labs-h" className="mb-3 flex items-center gap-2 text-2xl font-bold"><Ic name="flask" className="h-5 w-5 text-jade-600" /> {p({ en: "Practical labs", ur: "Practical labs" })}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {LABS.map((l, i) => (
              <Reveal key={l.href} delay={i * 50}>
                <PathCard href={l.href} id={l.course} testId={l.id}>
                  <CourseTile id={l.course} size={44} />
                  <span className="min-w-0">
                    <span className="block font-bold">{p({ en: l.en, ur: l.ur })}</span>
                    <span className="block text-sm text-muted">{p(l.blurb)}</span>
                  </span>
                </PathCard>
              </Reveal>
            ))}
          </div>
          <Link href="/projects" className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-jade-700 hover:underline" data-testid="dash-projects"><Rocket className="h-4 w-4" aria-hidden /> {p({ en: "Cross-course project: Build a Business", ur: "Cross-course project: Business banayein" })}</Link>
        </section>

        {/* Ask Sathi */}
        <Reveal as="section" className="card flex flex-col p-5" aria-labelledby="sathi-h">
          <div className="flex items-center gap-3">
            <span className="h-16 w-16 shrink-0"><SathiMascot size={64} pose="explain" allow3D={false} /></span>
            <div>
              <h2 id="sathi-h" className="text-xl font-bold">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</h2>
              <p className="text-sm text-muted">{p({ en: "Your AI learning companion", ur: "Aap ka AI learning saathi" })}</p>
            </div>
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); openSathi(q.trim() || undefined); setQ(""); }}>
            <label htmlFor="home-sathi" className="sr-only">{p({ en: "Your question", ur: "Aap ka sawal" })}</label>
            <input id="home-sathi" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Ask anything about your lessons…", ur: "Lessons ke baare mein kuch bhi poochein…" })} maxLength={500} data-testid="home-sathi-input" />
            <button className="btn btn-primary !px-3" aria-label={p({ en: "Ask", ur: "Poochein" })}><Send className="h-4 w-4" aria-hidden /></button>
          </form>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SATHI_PROMPTS.slice(0, 3).map((s) => <button key={s.en} type="button" onClick={() => openSathi(p(s))} className="ss-chip !min-h-[34px] !whitespace-normal !text-left !text-xs !font-semibold hover:!border-jade-500">{p(s)}</button>)}
          </div>
        </Reveal>
      </div>

      {/* Compact progress */}
      <section className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-4" aria-label={p({ en: "Your progress", ur: "Aap ki progress" })}>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-coral-100 text-coral-700"><Flame className="h-5 w-5" aria-hidden /></span><div><p className="eyebrow !text-[10px]">{t("streak")}</p><p className="font-mono text-xl font-bold"><CountUp value={streak} /></p></div></div>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-100 text-gold-700"><Zap className="h-5 w-5" aria-hidden /></span><div><p className="eyebrow !text-[10px]">{t("totalXp")}</p><p className="font-mono text-xl font-bold" data-testid="stat-xp">{stats?.totalXp ?? 0}</p></div></div>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-iris-100 text-iris-700"><Sparkles className="h-5 w-5" aria-hidden /></span><div><p className="eyebrow !text-[10px]">{t("aiMarkedThisMonth")}</p><p className="font-mono text-xl font-bold" data-testid="usage">{usage?.used ?? 0} <span className="text-sm text-muted">/ {usage?.limit ?? 0}</span></p></div></div>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-jade-100 text-jade-700"><Target className="h-5 w-5" aria-hidden /></span><div><p className="eyebrow !text-[10px]">{t("dailyGoal")}</p><p className="font-mono text-xl font-bold">{goal} XP</p></div></div>
        <Link href="/progress" className="col-span-2 inline-flex min-h-[40px] items-center text-sm font-bold text-jade-700 hover:underline sm:col-span-4">{p({ en: "See full progress, history and certificates →", ur: "Poori progress, history aur certificates →" })}</Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Recommendations */}
        <section aria-labelledby="recs-h">
          <h2 id="recs-h" className="mb-3 flex items-center gap-2 text-2xl font-bold"><Ic name="sparkle" className="h-5 w-5 text-gold-600" /> {p({ en: "Recommended for you", ur: "Aap ke liye mashwara" })}</h2>
          <div className="grid gap-3">
            {recs.slice(0, 2).map((r) => (
              <Link key={r.href + r.title} href={r.href} className="card focus-ring flex min-h-[64px] items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:!border-gold-400" data-testid={r.id}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700"><r.icon className="h-5 w-5" aria-hidden /></span>
                <span className="min-w-0"><span className="block font-bold">{r.title}</span><span className="block text-sm text-muted">{r.body}</span></span>
                <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
        {/* Recently practised + league */}
        <section aria-labelledby="recent-h">
          <h2 id="recent-h" className="mb-3 flex items-center gap-2 text-2xl font-bold"><Ic name="history" className="h-5 w-5 text-jade-600" /> {p({ en: "Recently practised", ur: "Haal hi mein practice" })}</h2>
          <div className="card divide-y divide-[var(--color-line)] overflow-hidden">
            {recent.length ? recent.map((r) => {
              const id = courseIdOf(r.course) ?? "excel";
              return (
                <Link key={r.href} href={r.href} className="flex min-h-[52px] items-center gap-3 px-4 py-3 hover:bg-sand" data-course={id}>
                  <CourseTile id={id} size={30} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{r.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                </Link>
              );
            }) : <p className="p-4 text-sm text-muted">{p({ en: "Your graded practice will show here.", ur: "Aap ki graded practice yahan nazar aayegi." })}</p>}
            <Link href="/leaderboard" className="flex min-h-[52px] items-center gap-3 px-4 py-3 hover:bg-sand">
              <span className="grid h-[30px] w-[30px] place-items-center rounded-lg bg-gold-100 text-gold-700"><Ic name="trophy" className="h-4 w-4" /></span>
              <span className="flex-1 font-semibold">{p({ en: "Weekly league", ur: "Hafta war league" })}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

/** A card link with a gentle tilt and a course-colour glow on pointer devices. */
function PathCard({ href, id, testId, children }: { href: string; id: string; testId: string; children: React.ReactNode }) {
  const ref = useTilt<HTMLAnchorElement>();
  return (
    <Link ref={ref} href={href} data-course={id} className="card focus-ring group flex items-center gap-4 p-4 hover:!border-[var(--cc)]" data-testid={testId}>
      {children}
    </Link>
  );
}
