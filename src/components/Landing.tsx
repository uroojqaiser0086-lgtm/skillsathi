"use client";
import Link from "next/link";
import { ArrowRight, BarChart3, Briefcase, CheckCircle2, Flame, GraduationCap, Languages, ListChecks, Megaphone, MessageSquareText, Palette, Sheet, Sparkles, Store, Target, Zap } from "lucide-react";
import type { courseOutline } from "@content/learn";
import { countText } from "@/lib/plural";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { PublicNav, Footer } from "./PublicNav";
import { PricingCards } from "./PricingCards";

const AUDIENCE = [
  { icon: GraduationCap, title: { en: "University students", ur: "University students" }, body: { en: "Build job-ready skills next to your degree, 5 minutes at a time.", ur: "Degree ke saath job ke liye skills banayein, 5 minute roz." } },
  { icon: Briefcase, title: { en: "Fresh graduates", ur: "Fresh graduates" }, body: { en: "Show employers you can plan content and work in Excel from day one.", ur: "Employers ko dikhayein ke aap pehle din se content plan aur Excel chala sakte hain." } },
  { icon: Store, title: { en: "Helpers in a family business", ur: "Ghar ke business mein madadgar" }, body: { en: "Run the shop's Instagram and sales sheet with confidence.", ur: "Dukaan ka Instagram aur sales sheet aitmaad se chalayein." } },
];

const STEPS = [
  { icon: Target, title: { en: "Set your goal", ur: "Apna goal set karein" }, body: { en: "Tell us your level, your goal and how much time you have each day.", ur: "Apna level, goal aur roz ka waqt batayein." } },
  { icon: ListChecks, title: { en: "Take a short lesson", ur: "Chhota lesson parhein" }, body: { en: "Clear explanation, a Pakistani example and key takeaways.", ur: "Saaf wazahat, Pakistani misal aur aham baatein." } },
  { icon: MessageSquareText, title: { en: "Practise and get feedback", ur: "Practice aur feedback" }, body: { en: "Answer real tasks. Feedback names the exact mistake and how to fix it.", ur: "Asal kaam karein. Feedback bilkul ghalti aur us ka hal batata hai." } },
  { icon: BarChart3, title: { en: "Track your growth", ur: "Apni behtari dekhein" }, body: { en: "XP, streaks, mastery per topic and your full answer history.", ur: "XP, streak, har topic ki mastery aur jawabon ki poori history." } },
];

const FEATURES = [
  { icon: Sparkles, title: { en: "Feedback that names the mistake", ur: "Feedback jo ghalti ka naam le" }, body: { en: "Not just right or wrong. You see what was missing and how to fix it.", ur: "Sirf sahi ya ghalat nahi. Aap dekhte hain kya kami thi aur kaise theek karein." } },
  { icon: MessageSquareText, title: { en: "Asks when unsure", ur: "Shak ho to poochta hai" }, body: { en: "If an answer is unclear, you get a follow-up question instead of a guess.", ur: "Agar jawab saaf na ho, to andaaza lagane ke bajaye follow-up sawal aata hai." } },
  { icon: Languages, title: { en: "English or Roman Urdu", ur: "English ya Roman Urdu" }, body: { en: "Switch the whole app and your feedback with one tap.", ur: "Ek tap se poori app aur feedback ki zabaan badlein." } },
  { icon: Flame, title: { en: "XP, streaks and a daily goal", ur: "XP, streak aur rozana goal" }, body: { en: "Small daily wins that keep you coming back.", ur: "Chhoti rozana kamyabiyan jo aap ko wapas laati hain." } },
  { icon: Zap, title: { en: "Practical, local examples", ur: "Amli, maqami misalein" }, body: { en: "Lahore cafés, Karachi brands, Ramzan campaigns, sales in PKR.", ur: "Lahore ke café, Karachi ke brands, Ramzan campaigns, PKR mein sales." } },
  { icon: BarChart3, title: { en: "Progress saved to your account", ur: "Progress account mein save" }, body: { en: "Log in on any device and pick up where you left off.", ur: "Kisi bhi device par log in karein aur wahin se shuru karein." } },
];

export function Landing({ courses, outlines }: { courses: PublicCourse[]; outlines: Record<string, ReturnType<typeof courseOutline>> }) {
  const { t, p } = useApp();
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main id="main" tabIndex={-1} className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-jade-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-jade-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Social media + Excel
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">{t("heroTitle")}</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">{t("heroBody")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="btn btn-primary text-base">
                {t("getStarted")} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/login" className="btn btn-ghost text-base">
                {t("login")}
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">{t("heroNote")}</p>
          </div>

          {/* Illustrative preview of a feedback card (not real user data) */}
          <div className="jaali relative overflow-hidden rounded-[2rem] bg-jade-700 p-5 sm:p-8" aria-label="Example of exercise feedback">
            <div className="rounded-2xl bg-white p-5 shadow-[0_6px_0_0_rgba(0,0,0,0.15)]">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Excel for Work · SUMIF</p>
              <p className="mt-2 font-semibold">{p({ en: "Total the sales for Lahore only.", ur: "Sirf Lahore ki sales ka total nikalein." })}</p>
              <div className="mt-3 rounded-xl bg-sand px-3 py-2 font-mono text-sm">=SUMIF(A2:A9,Lahore,C2:C9)</div>
              <div className="mt-4 rounded-xl border-2 border-gold-300 bg-gold-50 p-3">
                <p className="text-sm font-bold text-gold-700">{t("partly")} · +10 XP</p>
                <p className="mt-1 text-sm">{p({ en: "Lahore needs double quotes: \"Lahore\".", ur: "Lahore ko double quotes chahiye: \"Lahore\"." })}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-bold text-white">
                <Flame className="h-4 w-4 text-gold-300" aria-hidden /> {t("streak")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-bold text-white">
                <Zap className="h-4 w-4 text-gold-300" aria-hidden /> XP
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-bold text-white">
                <Languages className="h-4 w-4 text-gold-300" aria-hidden /> EN / Roman Urdu
              </span>
            </div>
            <p className="mt-3 text-xs text-jade-100">{p({ en: "Example for illustration.", ur: "Samjhane ke liye misal." })}</p>
          </div>
        </section>

        {/* Audience */}
        <section className="border-y-2 border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-3xl font-extrabold">{t("forWho")}</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {AUDIENCE.map(({ icon: Icon, title, body }) => (
                <div key={title.en} className="rounded-2xl bg-cream p-6">
                  <Icon className="h-8 w-8 text-jade-600" aria-hidden />
                  <h3 className="mt-3 text-lg font-bold">{p(title)}</h3>
                  <p className="mt-1 text-muted">{p(body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-extrabold">{t("howItWorks")}</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title.en} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 font-display font-extrabold">{i + 1}</span>
                  <Icon className="h-6 w-6 text-jade-600" aria-hidden />
                </div>
                <h3 className="mt-4 font-bold">{p(title)}</h3>
                <p className="mt-1 text-sm text-muted">{p(body)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="jaali bg-jade-800 text-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-3xl font-extrabold">{t("features")}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div key={title.en} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                  <Icon className="h-6 w-6 text-gold-300" aria-hidden />
                  <h3 className="mt-3 font-bold">{p(title)}</h3>
                  <p className="mt-1 text-sm text-jade-100">{p(body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Learning paths */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-extrabold">{t("paths")}</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {courses.map((c) => {
              const o = outlines[c.slug] ?? { modules: [], moduleCount: 0, lessonCount: 0 };
              const Icon = c.icon === "sheet" ? Sheet : c.icon === "briefcase" ? Briefcase : c.icon === "palette" ? Palette : Megaphone;
              return (
                <div key={c.slug} className="card p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-100 text-jade-700">
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-xl font-extrabold">{p(c.name)}</h3>
                      <p className="text-sm text-muted" data-testid={`landing-count-${c.slug}`}>
                        {p(countText(o.moduleCount, "module"))} · {p(countText(o.lessonCount, "lesson"))}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-muted">{p(c.description)}</p>
                  <ul className="mt-4 space-y-1.5">
                    {o.modules.map((m) => (
                      <li key={m.id} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden />
                        <span>
                          {p(m.title)} <span className="text-xs text-muted">· {p(countText(m.lessons, "lesson"))}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section className="border-t-2 border-line bg-white">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-3xl font-extrabold">{t("pricing")}</h2>
            <p className="mt-2 text-center text-muted">{t("pricingBody")}</p>
            <div className="mt-10">
              <PricingCards />
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
          <h2 className="text-3xl font-extrabold">{p({ en: "Five minutes a day is enough to start.", ur: "Shuru karne ke liye roz paanch minute kaafi hain." })}</h2>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/signup" className="btn btn-primary text-base">
              {t("signup")}
            </Link>
            <Link href="/login" className="btn btn-ghost text-base">
              {t("login")}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
