"use client";
// Marketing Lab home inside a course: what the Lab is, the platform simulations, challenges
// by level (with locks) and the learner's previous simulations.
import Link from "next/link";
import { CheckCircle2, FlaskConical, Lock, Megaphone, PlayCircle, ShieldCheck, Trophy, Zap } from "lucide-react";
import { CHALLENGES, challengeUnlocked, getBusiness, getChallenge, labPlatformsFor, type ChallengeLevel } from "@content/lab";
import type { PublicCourse } from "@/lib/types";
import { useApp } from "../AppProvider";
import { CourseTabs } from "./CourseTabs";
import { useLabRuns } from "./useLabRuns";
import { fmtNum, fmtPkr } from "./format";

const LEVELS: { id: ChallengeLevel; name: { en: string; ur: string }; tone: string }[] = [
  { id: "beginner", name: { en: "Beginner", ur: "Beginner" }, tone: "bg-jade-100 text-jade-700" },
  { id: "intermediate", name: { en: "Intermediate", ur: "Intermediate" }, tone: "bg-gold-100 text-gold-700" },
  { id: "advanced", name: { en: "Advanced", ur: "Advanced" }, tone: "bg-coral-50 text-coral-700" },
];

export function LabHub({ course }: { course: PublicCourse }) {
  const { p } = useApp();
  const { runs } = useLabRuns();
  const platforms = labPlatformsFor(course.slug);
  const completed = new Set((runs ?? []).filter((r) => r.goalMet).map((r) => r.challengeSlug));
  const tried = new Set((runs ?? []).map((r) => r.challengeSlug));
  const base = `/learn/${course.slug}/lab`;

  return (
    <div className="mx-auto max-w-4xl">
      <CourseTabs courseSlug={course.slug} active="lab" />

      <Link href="/marketing-studio" className="card focus-ring mb-4 flex items-center gap-4 p-5 hover:border-iris-100" data-testid="lab-marketing-studio">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
          <FlaskConical className="h-6 w-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold">{p({ en: "New: Marketing Studio", ur: "Naya: Marketing Studio" })}</span>
          <span className="block text-sm text-muted">{p({ en: "Personas, SMART goals, content calendars, captions, community management, crisis handling, A/B tests, funnels and a campaign report.", ur: "Personas, SMART goals, content calendar, captions, community management, crisis, A/B tests, funnels aur campaign report." })}</span>
        </span>
      </Link>

      <div className="card jaali-light p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-iris-100 text-iris-700">
            <FlaskConical className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-3xl font-extrabold">{p({ en: "Marketing Lab", ur: "Marketing Lab" })}</h1>
            <p className="mt-1 text-muted">
              {p({
                en: "Practise real marketing work in a safe simulation: plan campaigns, choose audiences and budgets, write ads, and learn from the results.",
                ur: "Mehfooz simulation mein asal marketing ka kaam practice karein: campaigns plan karein, audience aur budget chunein, ads likhein aur nataij se seekhein.",
              })}
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-sm font-semibold text-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden />
          {p({
            en: "Everything here is simulated. No real ads are published, no ad accounts are connected and no money is spent. Businesses and results are fictional.",
            ur: "Yahan sab kuch simulated hai. Koi asal ad publish nahi hota, koi ad account connect nahi hota aur koi paisa kharch nahi hota. Businesses aur nataij farzi hain.",
          })}
        </p>
      </div>

      {platforms.map((pl) => (
        <section key={pl.id} className="mt-8" aria-labelledby={`pl-${pl.id}`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id={`pl-${pl.id}`} className="flex items-center gap-2 text-2xl font-extrabold">
                <Megaphone className="h-6 w-6 text-iris-600" aria-hidden /> {p(pl.name)}
              </h2>
              <p className="text-muted">{p(pl.tagline)}</p>
            </div>
            <Link href={`${base}/${pl.id}?challenge=fb-free-practice`} className="btn btn-ghost btn-sm" data-testid="free-practice">
              <PlayCircle className="h-4 w-4" aria-hidden /> {p({ en: "Free practice", ur: "Free practice" })}
            </Link>
          </div>

          {LEVELS.map((lvl) => {
            const list = CHALLENGES.filter((c) => c.platform === pl.id && c.level === lvl.id && c.goals.length > 0);
            if (!list.length) return null;
            return (
              <div key={lvl.id} className="mt-6">
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-muted">{p(lvl.name)}</h3>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {list.map((c) => {
                    const open = challengeUnlocked(c, completed);
                    const done = completed.has(c.slug);
                    const b = c.businessSlug ? getBusiness(c.businessSlug) : null;
                    const body = (
                      <div className={`card h-full p-4 ${open ? "transition hover:border-iris-500" : "opacity-70"} ${done ? "border-jade-300" : ""}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-2xl" aria-hidden>
                            {b?.icon ?? "🧪"}
                          </span>
                          <span className={`rounded-lg px-2 py-0.5 text-xs font-bold ${lvl.tone}`}>{p(lvl.name)}</span>
                        </div>
                        <h4 className="mt-2 font-extrabold">{p(c.title)}</h4>
                        {b && <p className="text-xs font-semibold text-muted">{b.name}</p>}
                        <p className="mt-2 text-sm text-muted">{p(c.brief)}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-gold-100 px-2 py-0.5 text-gold-700">
                            <Zap className="h-3 w-3" aria-hidden /> {c.xp} XP
                          </span>
                          {done ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-jade-100 px-2 py-0.5 text-jade-700" data-testid={`done-${c.slug}`}>
                              <CheckCircle2 className="h-3 w-3" aria-hidden /> {p({ en: "Goal met", ur: "Goal poora" })}
                            </span>
                          ) : tried.has(c.slug) ? (
                            <span className="rounded-lg bg-sand px-2 py-0.5 text-muted">{p({ en: "Tried", ur: "Koshish ki" })}</span>
                          ) : null}
                          {!open && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-sand px-2 py-0.5 text-muted">
                              <Lock className="h-3 w-3" aria-hidden />
                              {lvl.id === "intermediate"
                                ? p({ en: "Meet 2 beginner goals to open", ur: "Kholne ke liye 2 beginner goals poore karein" })
                                : p({ en: "Meet 1 intermediate goal to open", ur: "Kholne ke liye 1 intermediate goal poora karein" })}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                    return (
                      <li key={c.slug}>
                        {open ? (
                          <Link href={`${base}/${pl.id}?challenge=${c.slug}`} className="block h-full" data-testid={`challenge-${c.slug}`}>
                            {body}
                          </Link>
                        ) : (
                          <div aria-disabled="true">{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>
      ))}

      <p className="mt-6 text-sm text-muted">
        {p({ en: "More platform simulations will be added to the Lab later.", ur: "Lab mein mazeed platform simulations baad mein shamil honge." })}
      </p>

      <section className="mt-8" aria-labelledby="lab-history">
        <h2 id="lab-history" className="flex items-center gap-2 text-2xl font-extrabold">
          <Trophy className="h-6 w-6 text-gold-500" aria-hidden /> {p({ en: "Your simulations", ur: "Aap ki simulations" })}
        </h2>
        {runs === null ? (
          <p className="mt-3 text-muted">{p({ en: "Loading…", ur: "Load ho raha hai…" })}</p>
        ) : runs.length === 0 ? (
          <p className="card mt-3 p-4 text-muted">
            {p({ en: "No simulations yet. Start with a beginner challenge.", ur: "Abhi koi simulation nahi. Beginner challenge se shuru karein." })}
          </p>
        ) : (
          <ul className="mt-3 space-y-2" data-testid="lab-history-list">
            {runs.slice(0, 20).map((r) => {
              const c = getChallenge(r.challengeSlug);
              const b = getBusiness(r.businessSlug);
              return (
                <li key={r.id}>
                  <Link
                    href={`${base}/facebook-ads?challenge=${r.challengeSlug}&run=${r.id}`}
                    className="card flex flex-wrap items-center gap-x-4 gap-y-1 p-3 transition hover:border-iris-500"
                  >
                    <span className="text-xl" aria-hidden>
                      {b?.icon ?? "🧪"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{c ? p(c.title) : r.challengeSlug}</span>
                      <span className="block text-xs text-muted">
                        {b?.name} · {new Date(r.createdAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-muted">
                      {fmtPkr(r.spend)} · {fmtNum(r.conversions)} {p({ en: "results", ur: "results" })} · ROAS {r.roas.toFixed(2)}
                    </span>
                    <span className={`rounded-lg px-2 py-0.5 text-xs font-bold ${r.quality >= 80 ? "bg-jade-100 text-jade-700" : r.quality >= 60 ? "bg-gold-100 text-gold-700" : "bg-coral-50 text-coral-700"}`}>
                      {r.quality}/100
                    </span>
                    {r.goalMet && <CheckCircle2 className="h-4 w-4 text-jade-600" aria-label={p({ en: "Goal met", ur: "Goal poora" })} />}
                    {r.xpAwarded > 0 && <span className="text-xs font-bold text-gold-700">+{r.xpAwarded} XP</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
