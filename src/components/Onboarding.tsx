"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL } from "@/config/scoring";
import { GOALS, LEVELS } from "@/lib/goals";
import type { Lang, Profile } from "@/lib/types";
import * as authService from "@/services/authService";
import * as progressService from "@/services/progressService";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";

const STEPS = 4;

export function Onboarding() {
  const { t, profile, stats, setLang, lang, refresh } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<Lang>(lang);
  const [level, setLevel] = useState<Profile["skillLevel"]>("beginner");
  const [goals, setGoals] = useState<string[]>([]);
  const [daily, setDaily] = useState(DEFAULT_DAILY_GOAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName((n) => n || profile.fullName);
      if (profile.learningGoals.length) setGoals(profile.learningGoals);
      setLevel(profile.skillLevel);
    }
    if (stats) setDaily(stats.dailyGoal);
  }, [profile, stats]);

  const canNext = step !== 0 || name.trim().length > 0;

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      await authService.updateProfile({ fullName: name.trim(), preferredLanguage: language, skillLevel: level, learningGoals: goals, markOnboarded: true });
      await progressService.setDailyGoal(daily);
      setLang(language);
      await refresh();
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("genericError"));
      setBusy(false);
    }
  }

  const option = (selected: boolean) =>
    `focus-ring flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left font-semibold transition ${
      selected ? "border-jade-500 bg-jade-50 text-jade-800" : "border-line bg-white hover:bg-sand"
    }`;

  return (
    <div className="jaali-light flex min-h-screen flex-col items-center px-4 py-8">
      <div className="w-full max-w-lg">
        <Logo href="/" />
        <div className="mt-8 flex gap-2" aria-label={`Step ${step + 1} of ${STEPS}`}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <div key={i} className={`h-2.5 flex-1 rounded-full ${i <= step ? "bg-jade-500" : "bg-line"}`} />
          ))}
        </div>
        <div className="card mt-6 p-6 sm:p-8">
          <p className="text-sm font-bold uppercase tracking-wide text-jade-600">{t("onbTitle")}</p>

          {step === 0 && (
            <div className="pop-in mt-3">
              <h1 className="text-2xl font-extrabold">{t("onbName")}</h1>
              <input className="input mt-5" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ayesha Khan" autoFocus aria-label={t("fullName")} />
            </div>
          )}

          {step === 1 && (
            <div className="pop-in mt-3">
              <h1 className="text-2xl font-extrabold">{t("onbLang")}</h1>
              <div className="mt-5 space-y-3">
                {(["en", "ur"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={option(language === l)}
                    aria-pressed={language === l}
                    onClick={() => {
                      setLanguage(l);
                      setLang(l);
                    }}
                  >
                    {l === "en" ? "English" : "Roman Urdu"}
                    {language === l && <Check className="h-5 w-5" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="pop-in mt-3">
              <h1 className="text-2xl font-extrabold">{t("onbLevel")}</h1>
              <div className="mt-5 space-y-3">
                {LEVELS.map((l) => (
                  <button key={l.id} type="button" className={option(level === l.id)} aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>
                    {t(l.key)}
                    {level === l.id && <Check className="h-5 w-5" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="pop-in mt-3">
              <h1 className="text-2xl font-extrabold">{t("onbGoals")}</h1>
              <div className="mt-5 space-y-3">
                {GOALS.map((g) => {
                  const on = goals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      className={option(on)}
                      aria-pressed={on}
                      onClick={() => setGoals((s) => (on ? s.filter((x) => x !== g.id) : [...s, g.id]))}
                    >
                      {t(g.key)}
                      {on && <Check className="h-5 w-5" aria-hidden />}
                    </button>
                  );
                })}
              </div>
              <h2 className="mt-7 text-lg font-extrabold">{t("onbDaily")}</h2>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {DAILY_GOAL_OPTIONS.map((n) => (
                  <button key={n} type="button" aria-pressed={daily === n} onClick={() => setDaily(n)} className={`${option(daily === n)} justify-center px-2 text-center`}>
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted">{t("xpPerDay")}</p>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-coral-50 p-3 text-sm font-semibold text-coral-700">
              {error}
            </p>
          )}

          <div className="mt-8 flex justify-between gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || busy}>
              {t("back")}
            </button>
            {step < STEPS - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                {t("next")}
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={finish} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {busy ? t("saving") : t("finish")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
