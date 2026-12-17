"use client";
// Public homepage (redesign): editorial hero with Sathi and a live "try it" Excel question, an
// expanding four-path course rail, a Learn → Practise → Simulate → Prove stepper, who it's for,
// what you get, a journey teaser, pricing and a closing call to action. Course names, counts and
// modules are the real catalogue; the small mock-ups are labelled as examples.
import { FloatingDecor } from "./ds/FloatingDecor";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { courseOutline } from "@content/learn";
import { countText } from "@/lib/plural";
import type { Bi, PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { ContactLinks } from "./ContactLinks";
import { PublicNav, Footer } from "./PublicNav";
import { PricingCards } from "./PricingCards";
import { Ic, type IconName } from "./ds/Icon";
import { CourseTile, LogoOrb, PlatformBadges, SimBadge, LevelPill } from "./ds/bits";
import { COURSE_LOGOS, COURSE_ORDER, courseIdOf, type CourseId } from "./ds/course";
import { CountUp, Reveal, useReducedMotion } from "./ds/motion";
import { SathiMascot } from "./sathi/SathiMascot";
import { sathiBus } from "./nav/sathiBus";
import { AmbientSkills } from "./ds/ambient";

const AUDIENCE: { icon: IconName; tone: string; title: Bi; body: Bi }[] = [
  { icon: "cap", tone: "bg-jade-100 text-jade-700", title: { en: "University students", ur: "University students" }, body: { en: "Build job-ready skills next to your degree, 5 minutes at a time.", ur: "Degree ke saath job ke liye skills banayein, 5 minute roz." } },
  { icon: "grad", tone: "bg-iris-100 text-iris-700", title: { en: "Fresh graduates", ur: "Fresh graduates" }, body: { en: "Show employers you can plan content and work in Excel from day one.", ur: "Employers ko dikhayein ke aap pehle din se content plan aur Excel chala sakte hain." } },
  { icon: "store", tone: "bg-gold-100 text-gold-700", title: { en: "Helpers in a family business", ur: "Ghar ke business mein madadgar" }, body: { en: "Run the shop's Instagram and sales sheet with confidence.", ur: "Dukaan ka Instagram aur sales sheet aitmaad se chalayein." } },
];

const FEATURES: { icon: IconName; title: Bi; body: Bi }[] = [
  { icon: "wand", title: { en: "Feedback that names the mistake", ur: "Feedback jo ghalti ka naam le" }, body: { en: "Not just right or wrong. You see what was missing and how to fix it.", ur: "Sirf sahi ya ghalat nahi. Aap dekhte hain kya kami thi aur kaise theek karein." } },
  { icon: "help", title: { en: "Asks when unsure", ur: "Shak ho to poochta hai" }, body: { en: "If an answer is unclear, you get a follow-up question instead of a guess.", ur: "Agar jawab saaf na ho, to andaaza lagane ke bajaye follow-up sawal aata hai." } },
  { icon: "translate", title: { en: "English or Roman Urdu", ur: "English ya Roman Urdu" }, body: { en: "Switch the whole app and your feedback with one tap.", ur: "Ek tap se poori app aur feedback ki zabaan badlein." } },
  { icon: "flame", title: { en: "XP, streaks and a daily goal", ur: "XP, streak aur rozana goal" }, body: { en: "Small daily wins that keep you coming back.", ur: "Chhoti rozana kamyabiyan jo aap ko wapas laati hain." } },
  { icon: "pin", title: { en: "Practical, local examples", ur: "Amli, maqami misalein" }, body: { en: "Lahore cafés, Karachi brands, Ramzan campaigns, sales in PKR.", ur: "Lahore ke café, Karachi ke brands, Ramzan campaigns, PKR mein sales." } },
  { icon: "certificate", title: { en: "Progress saved to your account", ur: "Progress account mein save" }, body: { en: "Log in on any device and pick up where you left off.", ur: "Kisi bhi device par log in karein aur wahin se shuru karein." } },
];

const STEPS: { key: string; icon: IconName; title: Bi; body: Bi }[] = [
  { key: "learn", icon: "book", title: { en: "Learn", ur: "Seekhein" }, body: { en: "Short lessons with a Pakistani example, the steps and the common mistakes.", ur: "Chhote lessons: Pakistani misal, steps aur aam ghaltiyan." } },
  { key: "practise", icon: "dumbbell", title: { en: "Practise", ur: "Practice" }, body: { en: "Real tasks with feedback that names the exact mistake and the fix.", ur: "Asal kaam, aur feedback jo bilkul ghalti aur hal batata hai." } },
  { key: "simulate", icon: "flask", title: { en: "Simulate", ur: "Simulate" }, body: { en: "Labs that feel like the real tools: a spreadsheet, a design studio, an ads manager, a gig marketplace.", ur: "Labs jo asal tools jaise lagte hain: spreadsheet, design studio, ads manager, gig marketplace." } },
  { key: "prove", icon: "flag", title: { en: "Prove", ur: "Saabit karein" }, body: { en: "Finish a capstone, earn a certificate and share a portfolio employers can check.", ur: "Capstone mukammal karein, certificate lein aur portfolio share karein." } },
];

const ex = { en: "Example for illustration.", ur: "Samjhane ke liye misal." };

export function Landing({ courses, outlines }: { courses: PublicCourse[]; outlines: Record<string, ReturnType<typeof courseOutline>> }) {
  const { t, p, user } = useApp();
  const reduced = useReducedMotion();
  const ordered = [...courses].sort((a, b) => COURSE_ORDER.indexOf(courseIdOf(a.slug) ?? "excel") - COURSE_ORDER.indexOf(courseIdOf(b.slug) ?? "excel"));
  const ids = ordered.map((c) => courseIdOf(c.slug)).filter(Boolean) as CourseId[];
  const [heroCourse, setHeroCourse] = useState<CourseId | null>(ids[0] ?? null);
  const [hovered, setHovered] = useState<CourseId | null>(null);
  const [open, setOpen] = useState(0);
  const totalLessons = Object.values(outlines).reduce((n, o) => n + (o?.lessonCount ?? 0), 0);

  // hero Sathi cycles through the four outfits; hovering a course in the rail picks that outfit
  useEffect(() => {
    if (reduced || hovered || ids.length < 2) return;
    const tm = setInterval(() => setHeroCourse((c) => ids[(ids.indexOf(c ?? ids[0]) + 1) % ids.length]), 4500);
    return () => clearInterval(tm);
  }, [reduced, hovered, ids.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const words = t("heroTitle").split(" ");
  return (
    <div className="relative flex min-h-screen flex-col">
      <AmbientSkills course={null} />
      <PublicNav />
      <main id="main" tabIndex={-1} className="relative z-[1] flex-1">
        {/* Hero */}
        <section className="ss-hero relative isolate overflow-hidden">
          <FloatingDecor variant="sky" count={8} />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="eyebrow inline-flex items-center gap-2 !text-gold-700">
                <Ic name="sparkle" className="h-[15px] w-[15px]" /> {p({ en: "Practical digital skills · Pakistan", ur: "Amli digital skills · Pakistan" })}
              </p>
              <h1 className="mt-4 text-[clamp(2.4rem,5.4vw,4.2rem)] font-bold leading-[1.04]" aria-label={t("heroTitle")}>
                {words.map((w, i) => (
                  <span key={i} aria-hidden className="w" style={{ ["--i" as string]: i }}>
                    {w}
                    {i < words.length - 1 ? " " : ""}
                  </span>
                ))}
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">{t("heroBody")}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary text-base">
                  {user ? t("navDashboard") : t("getStarted")} <Ic name="arrow" className="h-4 w-4" />
                </Link>
                <a href="#how" className="btn btn-ghost text-base">
                  <Ic name="play" className="h-4 w-4" /> {p({ en: "See how it works", ur: "Dekhein kaise kaam karta hai" })}
                </a>
                {!user && (
                  <Link href="/login" className="btn btn-ghost text-base">
                    {t("login")}
                  </Link>
                )}
              </div>
              <p className="mt-3 text-sm text-muted">{t("heroNote")}</p>
              <div className="mt-8 flex flex-wrap gap-7 border-t border-[rgb(122_85_8/.14)] pt-5">
                <div className="grid">
                  <b className="font-display text-[1.6rem] font-bold tracking-[-0.03em]"><CountUp value={courses.length} /></b>
                  <span className="text-[13px] text-muted">{p({ en: "learning paths", ur: "learning paths" })}</span>
                </div>
                <div className="grid">
                  <b className="font-display text-[1.6rem] font-bold tracking-[-0.03em]"><CountUp value={totalLessons} /></b>
                  <span className="text-[13px] text-muted">{p({ en: "short lessons", ur: "chhote lessons" })}</span>
                </div>
                <div className="grid">
                  <b className="font-display text-[1.6rem] font-bold tracking-[-0.03em]">4</b>
                  <span className="text-[13px] text-muted">{p({ en: "practice labs", ur: "practice labs" })}</span>
                </div>
                <div className="grid">
                  <b className="font-display text-[1.6rem] font-bold tracking-[-0.03em]">EN · UR</b>
                  <span className="text-[13px] text-muted">{p({ en: "English or Roman Urdu", ur: "English ya Roman Urdu" })}</span>
                </div>
              </div>
            </div>
            <HeroArt course={hovered ?? heroCourse} />
          </div>
        </section>

        {/* Four-path course rail */}
        <section id="paths" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
          <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">01 · {p({ en: "Four paths", ur: "Chaar raaste" })}</p>
              <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-bold">{t("paths")}</h2>
            </div>
            <p className="max-w-md text-muted">{p({ en: "Each path runs Beginner → Intermediate → Advanced, with a lab and a final project.", ur: "Har raasta Beginner → Intermediate → Advanced hai, lab aur final project ke saath." })}</p>
          </Reveal>
          <div className="ss-paths" role="list">
            {ordered.map((c, i) => {
              const id = courseIdOf(c.slug) ?? "excel";
              const o = outlines[c.slug] ?? { modules: [], moduleCount: 0, lessonCount: 0 };
              const on = open === i;
              return (
                <div
                  key={c.slug}
                  role="listitem"
                  data-course={id}
                  className={`ss-path ${on ? "on" : ""}`}
                  onMouseEnter={() => {
                    setOpen(i);
                    setHovered(id);
                  }}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => {
                    setOpen(i);
                    setHovered(id);
                  }}
                  onClick={() => setOpen(i)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <CourseTile id={id} size={44} />
                    {/* platform logos sit in the header row so they never cover the title */}
                    {COURSE_LOGOS[id].length > 0 && (
                      <div className="p-orbs" aria-hidden>
                        {COURSE_LOGOS[id].map((k, j) => (
                          <LogoOrb key={k} k={k} size={46} float delay={j === 1} />
                        ))}
                      </div>
                    )}
                    <span className="font-mono text-[12px] font-semibold opacity-75">0{i + 1}</span>
                  </div>
                  <span className="p-vert" aria-hidden>{p(SHORT_NAME[id])}</span>
                  <div className="p-body">
                    <h3 className="text-[clamp(1.4rem,2.4vw,2rem)] font-bold leading-tight">{p(c.name)}</h3>
                    <p className="mt-2 text-sm opacity-90">{p(c.description)}</p>
                    <ul className="my-4 grid gap-1.5 text-[14px]">
                      {o.modules.slice(0, 4).map((m) => (
                        <li key={m.id} className="flex items-baseline gap-2">
                          <span className="h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-sm bg-current opacity-60" aria-hidden />
                          {p(m.title)}
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-4 font-mono text-[12px] opacity-90">
                      <span data-testid={`landing-count-${c.slug}`}>
                        {p(countText(o.moduleCount, "module"))} · {p(countText(o.lessonCount, "lesson"))}
                      </span>
                      <span className="[&_.ss-brand]:!text-[#fff]">
                        <PlatformBadges id={id} />
                      </span>
                    </div>
                    <Link href={user ? `/learn/${c.slug}` : "/signup"} className="btn btn-sm mt-4 !bg-white !text-[#14201f]">
                      {user ? t("continueLearning") : t("getStarted")} <Ic name="arrow" className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works stepper */}
        <HowStepper />

        {/* Who it's for */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="eyebrow">03 · {p({ en: "Who it's for", ur: "Kis ke liye" })}</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-bold">{t("forWho")}</h2>
          </Reveal>
          <div className="mt-8 grid border-t border-[rgb(122_85_8/.16)] md:grid-cols-3">
            {AUDIENCE.map((a, i) => (
              <Reveal key={a.title.en} delay={i * 80} className={`py-6 md:px-6 ${i ? "border-t border-[rgb(122_85_8/.14)] md:border-l md:border-t-0" : "md:pl-0"}`}>
                <span className={`mb-3 grid h-[42px] w-[42px] place-items-center rounded-xl ${a.tone}`}><Ic name={a.icon} className="h-[22px] w-[22px]" /></span>
                <b className="block font-display text-[1.15rem] font-bold">{p(a.title)}</b>
                <p className="mt-1.5 text-muted">{p(a.body)}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="eyebrow">04 · {p({ en: "What you get", ur: "Aap ko kya milta hai" })}</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-bold">{t("features")}</h2>
          </Reveal>
          <div className="ss-gets mt-8">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title.en} delay={(i % 3) * 70}>
                <span className="ss-gic" aria-hidden><Ic name={f.icon} /></span>
                <b className="block pr-12 text-[1.02rem] font-bold">{p(f.title)}</b>
                <p className="mt-1.5 text-[15px] text-muted">{p(f.body)}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Journey teaser */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Reveal className="ss-teaser">
            <div className="flex flex-col justify-center gap-4 p-7 sm:p-12">
              <p className="eyebrow !text-gold-300">05 · {p({ en: "Your journey", ur: "Aap ka safar" })}</p>
              <h2 className="text-[clamp(1.6rem,3vw,2.3rem)] font-bold text-white">{p({ en: "Walk your path through a miniature city.", ur: "Apna raasta aik chhote se sheher mein tay karein." })}</h2>
              <p className="text-[#a9bdba]">{p({ en: "Every lesson, practice task, simulation and final project is a checkpoint on one road. Your real progress lights up the lane as you go.", ur: "Har lesson, practice, simulation aur final project aik hi sarak par checkpoint hai. Aap ki asal progress raasta roshan karti hai." })}</p>
              <div className="flex flex-wrap gap-2">
                <LevelPill level="beg"><span className="text-[#b7d39a]">{p({ en: "Beginner", ur: "Beginner" })}</span></LevelPill>
                <LevelPill level="int"><span className="text-[#f2c766]">{p({ en: "Intermediate", ur: "Intermediate" })}</span></LevelPill>
                <LevelPill level="adv"><span className="text-[#7fd6c8]">{p({ en: "Advanced", ur: "Advanced" })}</span></LevelPill>
              </div>
              <div>
                <Link href={user ? "/journey" : "/signup"} className="btn btn-gold">
                  <Ic name="journey" className="h-4 w-4" /> {p({ en: "Open the journey map", ur: "Journey map kholein" })}
                </Link>
              </div>
            </div>
            <RoadArt />
          </Reveal>
        </section>

        {/* Pricing */}
        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6" id="pricing">
          <Reveal className="text-center">
            <p className="eyebrow">06 · {t("pricing")}</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-bold">{t("pricing")}</h2>
            <p className="mt-2 text-muted">{t("pricingBody")}</p>
          </Reveal>
          <div className="mt-10">
            <PricingCards />
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Reveal className="ss-cta-band flex flex-wrap items-center justify-between gap-6 rounded-[28px] p-8 sm:p-12">
            <h2 className="max-w-[18ch] text-[clamp(1.6rem,3vw,2.4rem)] font-bold">{p({ en: "Five minutes a day is enough to start.", ur: "Shuru karne ke liye roz paanch minute kaafi hain." })}</h2>
            <div className="flex flex-wrap gap-3">
              <Link href={user ? "/dashboard" : "/signup"} className="btn btn-ink text-base">
                {user ? t("navDashboard") : t("signup")} <Ic name="arrow" className="h-4 w-4" />
              </Link>
              {!user && (
                <Link href="/login" className="btn btn-ghost text-base !border-[rgba(43,30,2,.3)] !bg-white/40">
                  {t("login")}
                </Link>
              )}
            </div>
          </Reveal>
        </section>

        {/* Contact */}
        <section id="contact" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-6 sm:px-6" aria-labelledby="contact-h">
          <div className="card flex flex-wrap items-center justify-between gap-x-10 gap-y-3 p-6 sm:p-8">
            <div className="max-w-md">
              <h2 id="contact-h" className="text-2xl font-bold">{p({ en: "Questions? Talk to us", ur: "Sawal hain? Hum se baat karein" })}</h2>
              <p className="mt-1 text-muted">{p({ en: "Follow us on Instagram or send an email. We read every message.", ur: "Instagram par follow karein ya email bhejein. Hum har message parhte hain." })}</p>
            </div>
            <ContactLinks />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** Hero visual: Sathi (3D where possible, 2D otherwise) with floating cards and a live mini question. */
/** Short course names for the collapsed (vertical) path cards. */
const SHORT_NAME: Record<CourseId, { en: string; ur: string }> = {
  excel: { en: "Excel for Work", ur: "Excel for Work" },
  design: { en: "Canva", ur: "Canva" },
  social: { en: "Social Media", ur: "Social Media" },
  free: { en: "Freelancing", ur: "Freelancing" },
};

function HeroArt({ course }: { course: CourseId | null }) {
  const { p, t } = useApp();
  const [pick, setPick] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const OPTS = ["=SUM(C2:C9)", '=SUMIF(A2:A9,"Lahore",C2:C9)', "=SUMIF(A2:A9,Lahore,C2:C9)"];
  const RIGHT = 1;
  const answer = (i: number) => {
    setPick(i);
    sathiBus.emit(i === RIGHT ? "celebrate" : "sad");
  };
  // a warm light follows the cursor (pointer devices only)
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !card.current) return;
    const r = card.current.getBoundingClientRect();
    card.current.style.setProperty("--lx", `${((e.clientX - r.left) / r.width) * 100}%`);
    card.current.style.setProperty("--ly", `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <div ref={card} onPointerMove={move} className="ss-hero-visual ss-hero-art mx-auto w-full max-w-[520px]">
      {/* Sathi has the whole top of the card to himself; the "Try it" card sits below him, never over him */}
      <div className="absolute inset-[3%_6%_43%_6%]">
        <SathiMascot course={course} size={300} greet label={p({ en: "Sathi, your learning companion", ur: "Sathi, aap ka learning saathi" })} />
      </div>
      <div className="ss-float bottom-[3.5%] left-[4%] right-[4%] !animate-none" role="group" aria-label={p({ en: "Try it: a mini Excel question", ur: "Try karein: chhota Excel sawal" })}>
        <p className="eyebrow flex items-center justify-between gap-2 !text-[10px]">
          <span>Excel · SUMIF · {p({ en: "Try it", ur: "Try karein" })}</span>
          {/* the XP and streak chips live inside the card, so they never overlap Sathi's outfit */}
          <span className="flex items-center gap-1.5 normal-case tracking-normal">
            <span className="ss-xp !h-6 !px-2 !text-[11px]">+10 XP</span>
            <span className="ss-streak !h-6 !px-2 !text-[11px]"><Ic name="flame" /> 7</span>
          </span>
        </p>
        <p className="mt-0.5 text-[13px] font-semibold">{p({ en: "Total the sales for Lahore only.", ur: "Sirf Lahore ki sales ka total nikalein." })}</p>
        <div className="ss-tryq mt-1.5 grid gap-1 [&_button]:!min-h-[32px] [&_button]:!px-2 [&_button]:!py-1 [&_button]:!text-[11.5px]">
          {OPTS.map((o, i) => (
            <button key={o} type="button" onClick={() => answer(i)} className={pick === i ? (i === RIGHT ? "right" : "wrong") : ""} aria-pressed={pick === i}>
              {o}
            </button>
          ))}
        </div>
        <p className="mt-1.5 min-h-[1.2em] text-[12px] font-semibold" aria-live="polite">
          <span className="mr-1.5 font-mono text-[10px] font-bold tracking-wider text-[#5c6662] dark:text-[#b3c3c1]">SATHI</span>
          {pick == null ? <span className="text-[#14201f] dark:text-[#ecf3ef]">{p({ en: "Pick a formula. I'll tell you if it's right.", ur: "Formula chunein. Main bataunga sahi hai ya nahi." })} <span className="text-[#5c6662] dark:text-[#b3c3c1]">({p(ex)})</span></span> : pick === RIGHT ? <span className="text-[#1f7a46] dark:text-[#86dba6]">{p({ en: "Shabaash! Criteria in quotes, then the sum range.", ur: "Shabaash! Shart quotes mein, phir sum range." })}</span> : <span className="text-[#b2362c] dark:text-[#ff9d92]">{t("incorrect")} {p({ en: "Hint: Lahore needs double quotes.", ur: "Ishara: Lahore ko double quotes chahiye." })}</span>}
        </p>
      </div>
    </div>
  );
}

/** Learn → Practise → Simulate → Prove, auto-playing (paused on hover/focus and with reduced motion). */
function HowStepper() {
  const { p, t } = useApp();
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (reduced || hold) return;
    const tm = setInterval(() => setI((x) => (x + 1) % STEPS.length), 5200);
    return () => clearInterval(tm);
  }, [reduced, hold]);
  return (
    <section id="how" className="ss-how scroll-mt-20 border-y border-[rgb(122_85_8/.12)] bg-[linear-gradient(180deg,rgba(255,251,236,.78)_0%,rgba(255,232,160,.42)_100%)] dark:bg-none" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Reveal>
          <p className="eyebrow">02 · {t("howItWorks")}</p>
          <h2 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-bold">{p({ en: "Learn → Practise → Simulate → Prove", ur: "Seekhein → Practice → Simulate → Saabit karein" })}</h2>
        </Reveal>
        <div className="mt-8 grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
          <div role="tablist" aria-label={t("howItWorks")} className="grid content-start gap-1">
            {STEPS.map((s, k) => (
              <button key={s.key} role="tab" id={`how-tab-${s.key}`} aria-controls="how-demo" aria-selected={i === k} className="ss-howstep focus-ring" onClick={() => setI(k)}>
                <span className="n">0{k + 1}</span>
                <span>
                  <b className="flex items-center gap-2 font-display text-[1.05rem] font-bold"><Ic name={s.icon} className="h-[18px] w-[18px] text-jade-600" /> {p(s.title)}</b>
                  <span className="mt-1 block text-[15px] text-muted">{p(s.body)}</span>
                </span>
              </button>
            ))}
          </div>
          <div id="how-demo" role="tabpanel" aria-labelledby={`how-tab-${STEPS[i].key}`} className="relative min-h-[360px] overflow-hidden rounded-[22px] border border-line bg-white p-6">
            <div key={i} className="pop-in">
              <HowDemo step={STEPS[i].key} />
            </div>
            <p className="absolute bottom-4 left-6 text-xs text-muted">{p(ex)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowDemo({ step }: { step: string }) {
  const { p, t } = useApp();
  if (step === "learn")
    return (
      <div data-course="excel">
        <div className="flex items-center gap-3"><CourseTile id="excel" size={36} /><span><p className="eyebrow !text-[10px]">Excel for Work · {p({ en: "Lesson", ur: "Lesson" })}</p><b>SUMIF</b></span></div>
        <p className="mt-4 text-[15px]">{p({ en: "SUMIF adds only the rows that match a condition: the range to check, what to look for, then the numbers to add.", ur: "SUMIF sirf woh rows jodta hai jo shart poori karein: check wali range, kya dhoondna hai, phir jodne wale numbers." })}</p>
        <div className="mt-4 rounded-xl bg-sand px-3 py-2 font-mono text-sm">=SUMIF(A2:A9,&quot;Lahore&quot;,C2:C9)</div>
        <div className="mt-4 grid gap-2 text-sm">
          {[{ en: "Objective", ur: "Maqsad" }, { en: "Worked example", ur: "Hal shuda misal" }, { en: "Common mistakes", ur: "Aam ghaltiyan" }].map((x, k) => (
            <div key={x.en} className="flex items-center gap-2"><span className={`grid h-5 w-5 place-items-center rounded-full ${k < 2 ? "bg-jade-600 text-white" : "border border-line"}`}>{k < 2 && <Ic name="check" className="h-3 w-3" />}</span>{p(x)}</div>
          ))}
        </div>
      </div>
    );
  if (step === "practise")
    return (
      <div>
        <p className="font-semibold">{p({ en: "Total the sales for Lahore only.", ur: "Sirf Lahore ki sales ka total nikalein." })}</p>
        <div className="mt-3 rounded-xl bg-sand px-3 py-2 font-mono text-sm">=SUMIF(A2:A9,Lahore,C2:C9)</div>
        <div className="mt-4 rounded-xl border border-gold-300 bg-gold-50 p-3">
          <p className="text-sm font-bold text-gold-700">{p({ en: "Partly correct", ur: "Kuch had tak sahi" })} · +10 XP</p>
          <p className="mt-1 text-sm">{p({ en: "Lahore needs double quotes: \"Lahore\".", ur: "Lahore ko double quotes chahiye: \"Lahore\"." })}</p>
        </div>
        <div className="mt-3 rounded-xl border border-coral-200 bg-coral-50 p-3 text-sm"><b className="text-coral-700">{t("incorrect")}</b> {p({ en: "Check the sum range.", ur: "Sum range check karein." })}</div>
      </div>
    );
  if (step === "simulate")
    return (
      <div data-course="social">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><CourseTile id="social" size={36} /><b>{p({ en: "Marketing Studio", ur: "Marketing Studio" })}</b></div>
          <SimBadge>{p({ en: "Simulation", ur: "Simulation" })}</SimBadge>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[["Reach", "12,400"], ["CTR", "1.8%"], ["CPC", "Rs 14"]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line p-3"><p className="eyebrow !text-[10px]">{k}</p><b className="font-mono text-lg">{v}</b></div>
          ))}
        </div>
        <div className="mt-4 flex h-24 items-end gap-2">
          {[30, 45, 38, 60, 72, 55, 80].map((h, k) => <span key={k} className="flex-1 rounded-t-md" style={{ height: `${h}%`, background: "var(--cc)", opacity: 0.35 + k * 0.09 }} />)}
        </div>
        <div className="mt-3 flex gap-2"><LogoOrb k="facebook" size={34} /><LogoOrb k="instagram" size={34} /></div>
      </div>
    );
  return (
    <div className="grid place-items-center pt-4 text-center">
      <div className="w-full max-w-sm rounded-2xl border-2 border-gold-300 bg-gradient-to-b from-gold-50 to-white p-6 dark:from-transparent">
        <Ic name="certificate" className="mx-auto h-10 w-10 text-gold-600" />
        <p className="eyebrow mt-3">{p({ en: "Certificate of completion", ur: "Takmeel ka certificate" })}</p>
        <b className="mt-1 block font-display text-xl">Excel for Work</b>
        <p className="mt-2 text-sm text-muted">{p({ en: "With a portfolio link employers can open.", ur: "Portfolio link ke saath jo employers khol sakein." })}</p>
      </div>
    </div>
  );
}

/** Small 2D road with three districts and checkpoints (journey teaser illustration). */
function RoadArt() {
  return (
    <div className="relative min-h-[300px]" aria-hidden>
      <svg viewBox="0 0 520 380" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#13302f" /><stop offset="1" stopColor="#0f1a1b" /></linearGradient>
        </defs>
        <rect width="520" height="380" fill="url(#sky)" />
        {[[40, 230, 50, 70], [100, 210, 40, 90], [380, 200, 60, 100], [450, 225, 44, 75], [250, 170, 30, 130]].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="4" fill="#1b3332" />
        ))}
        <path d="M-10 330 C 120 320 120 250 220 250 S 340 300 400 220 S 470 120 540 110" fill="none" stroke="#2a3d3e" strokeWidth="34" strokeLinecap="round" />
        <path d="M-10 330 C 120 320 120 250 220 250 S 340 300 400 220 S 470 120 540 110" fill="none" stroke="#e8ae2e" strokeWidth="2" strokeDasharray="10 10" opacity=".6" />
        <path d="M-10 330 C 120 320 120 250 220 250 S 340 300 400 220" fill="none" stroke="#13897c" strokeWidth="8" strokeLinecap="round" opacity=".9" />
        {[[60, 318, "#13897c"], [150, 290, "#13897c"], [220, 250, "#13897c"], [320, 280, "#13897c"], [400, 220, "#e8ae2e"], [470, 140, "#475957"]].map(([x, y, c], i) => (
          <g key={i}>
            <circle cx={x as number} cy={y as number} r="13" fill={c as string} stroke="#fff" strokeWidth="3" />
          </g>
        ))}
        <path d="M400 186 l10 -16 l10 16 z" fill="#e8ae2e" />
        <rect x="150" y="60" width="86" height="26" rx="13" fill="#f7f3ea" /><text x="162" y="78" style={{ font: "700 12px var(--font-sans)" }} fill="#0f1a1b">Anarkali</text>
        <rect x="300" y="40" width="96" height="26" rx="13" fill="#f7f3ea" /><text x="311" y="58" style={{ font: "700 12px var(--font-sans)" }} fill="#0f1a1b">Mall Road</text>
        <rect x="400" y="80" width="104" height="26" rx="13" fill="#f7f3ea" /><text x="410" y="98" style={{ font: "700 12px var(--font-sans)" }} fill="#0f1a1b">Walled City</text>
      </svg>
    </div>
  );
}
