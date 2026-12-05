"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import * as authService from "@/services/authService";
import type { Bi } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { t, p, refresh } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi | null>(null);
  const [info, setInfo] = useState<Bi | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const r = mode === "signup" ? await authService.signUp({ email, password, fullName }) : await authService.signIn({ email, password });
    if (!r.ok) {
      setError(r.error);
      setBusy(false);
      return;
    }
    if (r.needsConfirmation) {
      setInfo({ en: t("checkEmail"), ur: t("checkEmail") });
      setBusy(false);
      return;
    }
    await refresh();
    const next = params.get("next");
    router.replace(mode === "signup" ? "/onboarding" : next && next.startsWith("/") ? next : "/dashboard");
  }

  const urlError = params.get("error");

  return (
    <div className="jaali-light flex min-h-screen flex-col items-center px-4 py-8">
      <div className="flex w-full max-w-md items-center justify-between">
        <Logo />
        <LangToggle compact />
      </div>
      <div className="card mt-10 w-full max-w-md p-6 sm:p-8">
        <h1 className="text-3xl font-extrabold">{mode === "signup" ? t("createYourAccount") : t("welcomeBack")}</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {mode === "signup" && (
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{t("fullName")}</span>
              <input className="input" name="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{t("email")}</span>
            <input className="input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{t("password")}</span>
            <input
              className="input"
              type="password"
              name="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            {mode === "signup" && <span className="mt-1 block text-xs text-muted">{t("passwordHint")}</span>}
          </label>
          {(error || urlError) && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-coral-50 p-3 text-sm font-semibold text-coral-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {error ? p(error) : urlError}
            </p>
          )}
          {info && (
            <p role="status" className="flex items-start gap-2 rounded-xl bg-jade-50 p-3 text-sm font-semibold text-jade-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {p(info)}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {mode === "signup" ? t("createAccount") : t("login")}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          {mode === "signup" ? t("haveAccount") : t("noAccount")}{" "}
          <Link className="font-bold text-jade-700 underline-offset-2 hover:underline" href={mode === "signup" ? "/login" : "/signup"}>
            {mode === "signup" ? t("login") : t("signup")}
          </Link>
        </p>
      </div>
    </div>
  );
}
