"use client";
// Onboarding after sign-up: your name, which courses you want (loaded from the database), how
// confident you feel in each, then optional personalisation (language, look, goals). Confidence
// only personalises suggestions: it never awards XP, mastery or completion.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL } from "@/config/scoring";
import { GOALS } from "@/lib/goals";
import { courseMeta, DIFFICULTY } from "@/lib/courseMeta";
import { MODES, THEMES } from "@/lib/themes";
import type { Confidence, Lang, Profile, PublicCourse } from "@/lib/types";
import * as authService from "@/services/authService";
import * as courseService from "@/services/courseService";
import { CONFIDENCE, listCourseChoices, saveCourseChoices } from "@/services/courseChoiceService";
import * as progressService from "@/services/progressService";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";
import { Sathi, sathiFor } from "./brand/Sathi";

const STEPS = ["name", "courses", "confidence", "personal"] as const;
// keep the older single "skill level" field in step with the new per-course confidence
const LEVEL_FROM: Record<Confidence, Profile["skillLevel"]> = { beginner: "beginner", intermediate: "some", advanced: "confident" };

export function Onboarding() {
  const { t, p, profile, stats, setLang, lang, refresh, appearance, setAppearance, savePreferences } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  const [picked, setPicked] = useState<Record<string, Confidence>>({});
  const [language, setLanguage] = useState<Lang>(lang);
  const [goals, setGoals] = useState<string[]>([]);
  const [daily, setDaily] = useState(DEFAULT_DAILY_GOAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    courseService.listCourses().then(setCourses).catch(() => setCourses([]));
    listCourseChoices()
      .then((cs) => setPicked(Object.fromEntries(cs.filter((c) => c.active).map((c) => [c.courseSlug, c.confidence]))))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (profile) {
      setName((n) => n || profile.fullName);
      if (profile.learningGoals.length) setGoals(profile.learningGoals);
    }
    if (stats) setDaily(stats.dailyGoal);
  }, [profile, stats]);

  const chosen = (courses ?? []).filter((c) => picked[c.slug]);
  const canNext = step === 0 ? name.trim().length > 0 : step === 1 ? chosen.length > 0 : true;

  async function finish(skipPersonal = false) {
    setBusy(true);
    setError(null);
    try {
      const sel = chosen.map((c) => ({ courseSlug: c.slug, confidence: picked[c.slug] }));
      await saveCourseChoices(sel);
      const counts = sel.reduce<Record<string, number>>((a, s) => ({ ...a, [s.confidence]: (a[s.confidence] ?? 0) + 1 }), {});
      const main = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "beginner") as Confidence;
      await authService.updateProfile({ fullName: name.trim(), preferredLanguage: language, skillLevel: LEVEL_FROM[main], learningGoals: skipPersonal ? profile?.learningGoals ?? [] : goals, markOnboarded: true });
      if (!skipPersonal) await progressService.setDailyGoal(daily);
      await savePreferences({ personalised: true });
      setLang(language);
      await refresh();
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("genericError"));
      setBusy(false);
    }
  }

  const option = (selected: boolean) =>
    `focus-ring flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left font-semibold transition ${selected ? "border-jade-500 bg-jade-50 text-jade-800" : "border-line bg-white hover:bg-sand"}`;
  const wide = step === 1 || step === 2;

  return (
    <div className="flex min-h-screen flex-col items-center bg-cream px-4 py-8">
      <div className={`w-full ${wide ? "max-w-4xl" : "max-w-xl"} transition-all`}>
        <div className="flex items-center justify-between">
          <Logo href="/" />
          <span className="text-sm font-semibold text-muted">{p({ en: `Step ${step + 1} of ${STEPS.length}`, ur: `Qadam ${step + 1} / ${STEPS.length}` })}</span>
        </div>
        <div className="mt-6 flex gap-2" aria-hidden>
          {STEPS.map((s, i) => (
            <div key={s} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-jade-500" : "bg-line"}`} />
          ))}
        </div>

        <div className="card mt-6 p-6 sm:p-8" data-testid={`onb-${STEPS[step]}`}>
          {step === 0 && (
            <div className="pop-in flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
              <Sathi pose="wave" size={110} />
              <div className="mt-4 w-full sm:mt-0">
                <p className="text-sm font-bold uppercase tracking-wide text-jade-600">{p({ en: "Assalam o alaikum! I'm Sathi.", ur: "Assalam o alaikum! Main Sathi hoon." })}</p>
                <h1 className="mt-1 text-2xl font-extrabold">{t("onbName")}</h1>
                <input className="input mt-4" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ayesha Khan" autoFocus aria-label={t("fullName")} maxLength={120} />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="pop-in">
              <h1 className="text-2xl font-extrabold">{p({ en: "What would you like to learn?", ur: "Aap kya seekhna chahte hain?" })}</h1>
              <p className="mt-1 text-muted">{p({ en: "Pick one or more courses. You can change this later in your profile.", ur: "Ek ya zyada courses chunein. Baad mein profile se badal sakte hain." })}</p>
              {courses === null ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-sand" />)}</div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2" role="group" aria-label={p({ en: "Courses", ur: "Courses" })}>
                  {courses.map((c) => {
                    const on = Boolean(picked[c.slug]);
                    const meta = courseMeta(c.slug);
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        aria-pressed={on}
                        data-testid={`onb-course-${c.slug}`}
                        onClick={() => setPicked((s) => { const n = { ...s }; if (on) delete n[c.slug]; else n[c.slug] = "beginner"; return n; })}
                        className={`focus-ring relative flex gap-4 rounded-2xl border-2 p-4 text-left transition ${on ? "border-jade-500 bg-jade-50/60" : "border-line bg-white hover:border-jade-200"}`}
                      >
                        <span className="shrink-0 rounded-2xl p-1" style={{ background: `color-mix(in oklab, ${meta.accent} 12%, transparent)` }}>
                          <Sathi pose={on ? "cheer" : "wave"} course={sathiFor(c.slug)} size={72} title={`${p(c.name)} mascot`} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-lg font-extrabold leading-tight">{p(c.name)}</span>
                          <span className="mt-1 block text-sm text-muted">{p(c.description)}</span>
                          <span className="mt-2 flex flex-wrap gap-1">
                            {meta.skills.slice(0, 4).map((s) => <span key={s.en} className="rounded-md bg-sand px-1.5 py-0.5 text-xs font-semibold">{p(s)}</span>)}
                          </span>
                          <span className="mt-2 block text-xs font-bold text-muted">{p(DIFFICULTY[c.difficulty] ?? DIFFICULTY.beginner)}</span>
                        </span>
                        {on && <Check className="absolute right-3 top-3 h-5 w-5 text-jade-600" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="pop-in">
              <h1 className="text-2xl font-extrabold">{p({ en: "How confident are you in each skill?", ur: "Har skill mein aap ko kitna aitmaad hai?" })}</h1>
              <p className="mt-1 text-muted">{p({ en: "This only helps us suggest where to start. It doesn't skip anything or give XP.", ur: "Is se sirf yeh tay hota hai ke kahan se shuru karein. Kuch skip nahi hota, XP nahi milta." })}</p>
              <div className="mt-6 space-y-5">
                {chosen.map((c) => (
                  <fieldset key={c.slug} className="rounded-2xl border-2 border-line p-4" data-testid={`onb-conf-${c.slug}`}>
                    <legend className="flex items-center gap-2 px-1 font-extrabold">
                      <Sathi pose="think" course={sathiFor(c.slug)} size={36} title="" aria-hidden /> {p(c.name)}
                    </legend>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {CONFIDENCE.map((o) => {
                        const on = picked[c.slug] === o.id;
                        return (
                          <button key={o.id} type="button" aria-pressed={on} onClick={() => setPicked((s) => ({ ...s, [c.slug]: o.id }))} className={`focus-ring rounded-xl border-2 p-3 text-left transition ${on ? "border-jade-500 bg-jade-50" : "border-line bg-white hover:bg-sand"}`}>
                            <span className="flex items-center justify-between font-bold">{p(o.label)} {on && <Check className="h-4 w-4 text-jade-600" aria-hidden />}</span>
                            <span className="mt-0.5 block text-sm text-muted">{p(o.hint)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="pop-in space-y-7">
              <div>
                <h1 className="text-2xl font-extrabold">{p({ en: "Make it yours", ur: "Apne hisaab se set karein" })}</h1>
                <p className="mt-1 text-muted">{p({ en: "All optional. You can skip and change these anytime in Settings.", ur: "Sab optional. Skip karein, baad mein Settings se badal sakte hain." })}</p>
              </div>
              <section>
                <h2 className="font-extrabold">{t("onbLang")}</h2>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["en", "ur"] as const).map((l) => (
                    <button key={l} type="button" className={option(language === l)} aria-pressed={language === l} onClick={() => { setLanguage(l); setLang(l); }}>
                      {l === "en" ? "English" : "Roman Urdu"} {language === l && <Check className="h-5 w-5" aria-hidden />}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="font-extrabold">{p({ en: "Look and feel", ur: "Andaaz" })}</h2>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {THEMES.map((th) => (
                    <button key={th.id} type="button" aria-pressed={appearance.theme === th.id} onClick={() => setAppearance({ theme: th.id })} className={`focus-ring rounded-xl border-2 p-2.5 text-left text-sm font-bold ${appearance.theme === th.id ? "border-jade-500" : "border-line"}`}>
                      <span className="mb-1.5 flex h-4 overflow-hidden rounded">{th.swatch.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
                      {p(th.name)}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  {MODES.map((m) => (
                    <button key={m.id} type="button" aria-pressed={appearance.mode === m.id} onClick={() => setAppearance({ mode: m.id })} className={`focus-ring rounded-lg border-2 px-3 py-1.5 text-sm font-bold ${appearance.mode === m.id ? "border-jade-500 bg-jade-50" : "border-line"}`}>{p(m.name)}</button>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="font-extrabold">{t("onbGoals")}</h2>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {GOALS.map((g) => {
                    const on = goals.includes(g.id);
                    return (
                      <button key={g.id} type="button" className={option(on)} aria-pressed={on} onClick={() => setGoals((s) => (on ? s.filter((x) => x !== g.id) : [...s, g.id]))}>
                        {t(g.key)} {on && <Check className="h-5 w-5" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
                <h3 className="mt-5 font-extrabold">{t("onbDaily")}</h3>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {DAILY_GOAL_OPTIONS.map((n) => (
                    <button key={n} type="button" aria-pressed={daily === n} onClick={() => setDaily(n)} className={`${option(daily === n)} justify-center px-2 text-center`}>{n}</button>
                  ))}
                </div>
                <p className="mt-1 text-sm text-muted">{t("xpPerDay")}</p>
              </section>
            </div>
          )}

          {error && <p role="alert" className="mt-4 rounded-xl bg-coral-50 p-3 text-sm font-semibold text-coral-700">{error}</p>}

          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || busy}>{t("back")}</button>
            <div className="flex gap-2">
              {step === 3 && <button type="button" className="btn btn-ghost" onClick={() => finish(true)} disabled={busy} data-testid="onb-skip">{p({ en: "Skip for now", ur: "Abhi skip karein" })}</button>}
              {step < STEPS.length - 1 ? (
                <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)} disabled={!canNext} data-testid="onb-next">{t("next")}</button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => finish(false)} disabled={busy} data-testid="onb-finish">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {busy ? t("saving") : p({ en: "Start learning", ur: "Seekhna shuru karein" })}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
