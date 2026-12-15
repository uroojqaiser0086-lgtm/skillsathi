"use client";
import Link from "next/link";
import { MyCertificates } from "./cert/MyCertificates";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Crown, Loader2, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { DAILY_GOAL_OPTIONS } from "@/config/scoring";
import { formatDate } from "@/lib/dates";
import { GOALS, LEVELS } from "@/lib/goals";
import type { Lang, Profile } from "@/lib/types";
import * as authService from "@/services/authService";
import * as progressService from "@/services/progressService";
import { useApp } from "./AppProvider";
import { PageTitle } from "./ui";

export function ProfileView() {
  const { t, p, lang, profile, stats, usage, setLang, refresh, signOut } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [level, setLevel] = useState<Profile["skillLevel"]>("beginner");
  const [goals, setGoals] = useState<string[]>([]);
  const [daily, setDaily] = useState(30);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.fullName);
    setLevel(profile.skillLevel);
    setGoals(profile.learningGoals);
  }, [profile]);
  useEffect(() => {
    if (stats) setDaily(stats.dailyGoal);
  }, [stats]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      if (!name.trim()) throw new Error(p({ en: "Please enter your name.", ur: "Apna naam likhein." }));
      await authService.updateProfile({ fullName: name.trim(), skillLevel: level, learningGoals: goals, preferredLanguage: lang });
      await progressService.setDailyGoal(daily);
      await refresh();
      setMsg({ ok: true, text: t("saved") });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : t("genericError") });
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) => `focus-ring rounded-xl border-2 px-3 py-2 text-sm font-semibold ${on ? "border-jade-500 bg-jade-50 text-jade-800" : "border-line bg-white hover:bg-sand"}`;

  if (!profile) return null;
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle icon={<UserRound />} sub={p({ en: "Your details, goals and certificates.", ur: "Aap ki maloomat, goals aur certificates." })}>{t("profileTitle")}</PageTitle>

      <section className="card p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-jade-600 font-display text-2xl font-extrabold text-white">{profile.fullName.slice(0, 1).toUpperCase() || "?"}</span>
          <div>
            <p className="text-lg font-bold">{profile.fullName}</p>
            <p className="text-sm text-muted">{profile.email}</p>
            <p className="text-xs text-muted">
              {t("memberSince")} {formatDate(profile.createdAt, lang)}
            </p>
          </div>
        </div>

        <label className="mt-6 block">
          <span className="mb-1 block text-sm font-bold">{t("fullName")}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} data-testid="profile-name" />
        </label>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-bold">{t("language")}</legend>
          <div className="flex flex-wrap gap-2">
            {(["en", "ur"] as Lang[]).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} className={chip(lang === l)} onClick={() => setLang(l)}>
                {l === "en" ? "English" : "Roman Urdu"}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-bold">{t("level")}</legend>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" aria-pressed={level === l.id} className={chip(level === l.id)} onClick={() => setLevel(l.id)}>
                {t(l.key)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-bold">{t("goals")}</legend>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => {
              const on = goals.includes(g.id);
              return (
                <button key={g.id} type="button" aria-pressed={on} className={chip(on)} onClick={() => setGoals((s) => (on ? s.filter((x) => x !== g.id) : [...s, g.id]))}>
                  {t(g.key)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-bold">
            {t("dailyGoal")} ({t("xpPerDay")})
          </legend>
          <div className="flex flex-wrap gap-2">
            {DAILY_GOAL_OPTIONS.map((n) => (
              <button key={n} type="button" aria-pressed={daily === n} className={chip(daily === n)} onClick={() => setDaily(n)} data-testid={`daily-${n}`}>
                {n} XP
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex items-center gap-3">
          <button className="btn btn-primary" onClick={save} disabled={busy} data-testid="save-profile">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {t("saveChanges")}
          </button>
          {msg && (
            <span role="status" className={`text-sm font-semibold ${msg.ok ? "text-jade-700" : "text-coral-600"}`}>
              {msg.text}
            </span>
          )}
        </div>
      </section>

      <section className="card mt-5 p-6">
        <h2 className="text-xl font-extrabold">{t("account")}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <dt className="text-muted">{t("plan")}</dt>
          <dd className="font-bold" data-testid="profile-plan">{profile.plan === "premium" ? "Premium" : "Free"}</dd>
          <dt className="text-muted">{t("aiMarkedThisMonth")}</dt>
          <dd className="font-bold">
            {usage?.used ?? 0} / {usage?.limit ?? 0}
          </dd>
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/pricing" className="btn btn-gold btn-sm">
            <Crown className="h-4 w-4" aria-hidden /> {t("pricing")}
          </Link>
          <Link href="/settings" className="btn btn-ghost btn-sm" data-testid="profile-settings">
            <Settings className="h-4 w-4" aria-hidden /> {p({ en: "Settings, courses and avatar", ur: "Settings, courses aur avatar" })}
          </Link>
          {profile.isAdmin && (
            <Link href="/admin" className="btn btn-ghost btn-sm">
              <ShieldCheck className="h-4 w-4" aria-hidden /> {t("navAdmin")}
            </Link>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await signOut();
              router.replace("/login");
            }}
            data-testid="logout-btn"
          >
            <LogOut className="h-4 w-4" aria-hidden /> {t("logout")}
          </button>
        </div>
      </section>
      <MyCertificates />
    </div>
  );
}
