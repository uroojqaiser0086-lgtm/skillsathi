"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import * as authService from "@/services/authService";
import type { Bi } from "@/lib/types";
import { useApp } from "./AppProvider";
import { SathiMascot } from "./sathi/SathiMascot";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { t, p, refresh } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(() => (params.get("email") ?? "").slice(0, 254)); // prefilled from an admin invite email
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi | null>(null);
  const [info, setInfo] = useState<Bi | null>(null);
  // "code" = waiting for the learner to type the code we emailed them.
  const [step, setStep] = useState<"form" | "code">("form");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function goNext() {
    await refresh();
    const next = params.get("next");
    router.replace(mode === "signup" ? "/onboarding" : next && next.startsWith("/") ? next : "/dashboard");
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const r = await authService.verifyEmailCode(email, code);
    if (!r.ok) {
      setError(r.error);
      setBusy(false);
      return;
    }
    await goNext();
  }

  async function onResend() {
    setError(null);
    setInfo(null);
    const r = await authService.resendEmailCode(email);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setCooldown(60);
    setInfo({ en: "New code sent. Check your inbox and spam folder.", ur: "Naya code bhej diya. Inbox aur spam folder dekhein." });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const r = mode === "signup" ? await authService.signUp({ email, password, fullName }) : await authService.signIn({ email, password });
    if (!r.ok) {
      if (r.unconfirmed) {
        // Logged in with an email that was never verified: send a fresh code and ask for it.
        await authService.resendEmailCode(email);
        setCooldown(60);
        setStep("code");
        setInfo(r.error);
      } else setError(r.error);
      setBusy(false);
      return;
    }
    if (r.needsConfirmation) {
      setStep("code");
      setCooldown(60);
      setBusy(false);
      return;
    }
    await goNext();
  }

  // ?error=verify: a sign-up link that is expired, already used or broken (auth/confirm, auth/callback)
  const linkProblem = params.get("error") === "verify";
  const rawUrlError = params.get("error");
  const urlError = linkProblem
    ? p({ en: "That verification link is invalid or has expired. Enter your email and we'll send a new code.", ur: "Yeh verification link ghalat hai ya expire ho gaya. Apni email likhein, hum naya code bhej denge." })
    : rawUrlError;

  async function resendFromLink() {
    if (!email.trim()) {
      setError({ en: "Type your email first.", ur: "Pehle apni email likhein." });
      return;
    }
    setBusy(true);
    setError(null);
    const r = await authService.resendEmailCode(email);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setCooldown(60);
    setStep("code");
    setInfo({ en: "We sent a new verification email. Use the code in it, or click its link.", ur: "Hum ne nayi verification email bhej di. Us ka code likhein ya link par click karein." });
  }

  return (
    <div className="jaali-light flex min-h-screen flex-col items-center px-4 py-8">
      <div className="flex w-full max-w-md items-center justify-between">
        <Logo />
        <LangToggle compact />
      </div>
      <span className="relative z-10 mt-8 -mb-6 block h-[84px] w-[84px]" aria-hidden><SathiMascot size={84} allow3D={false} greet /></span>
      <div className="card w-full max-w-md !rounded-[22px] p-6 sm:p-8">
        {step === "code" ? (
          <form onSubmit={onVerify} className="space-y-4" noValidate data-testid="verify-step">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <MailCheck className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Check your email", ur: "Apni email dekhein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "We sent a verification code to", ur: "Hum ne verification code bheja hai" })} <strong className="text-ink">{email}</strong>.{" "}
              {p({ en: "Type it below to finish.", ur: "Neeche likh kar mukammal karein." })}
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "Verification code", ur: "Verification code" })}</span>
              <input
                className="input text-center font-display text-2xl tracking-[0.4em]"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                data-testid="code-input"
                autoFocus
                required
              />
            </label>
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-xl bg-coral-50 p-3 text-sm font-semibold text-coral-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {p(error)}
              </p>
            )}
            {info && (
              <p role="status" className="flex items-start gap-2 rounded-xl bg-jade-50 p-3 text-sm font-semibold text-jade-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {p(info)}
              </p>
            )}
            <button type="submit" className="btn btn-primary w-full" disabled={busy || code.length < 6} data-testid="verify-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Verify email", ur: "Email verify karein" })}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink"
                onClick={() => {
                  setStep("form");
                  setCode("");
                  setError(null);
                  setInfo(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Change email", ur: "Email badlein" })}
              </button>
              <button type="button" className="font-bold text-jade-700 disabled:text-muted" onClick={onResend} disabled={cooldown > 0} data-testid="resend-btn">
                {cooldown > 0
                  ? p({ en: `Resend in ${cooldown}s`, ur: `${cooldown}s mein dobara bhejein` })
                  : p({ en: "Resend code", ur: "Code dobara bhejein" })}
              </button>
            </div>
            <p className="text-xs text-muted">{p({ en: "Can't find it? Check your spam folder.", ur: "Nahi mila? Spam folder dekhein." })}</p>
          </form>
        ) : (
        <>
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
            {mode === "login" && (
              <Link
                className="mt-1 inline-block text-xs font-bold text-jade-700 underline-offset-2 hover:underline"
                href="/reset-password"
                data-testid="forgot-password-link"
              >
                {p({ en: "Forgot password?", ur: "Password bhool gaye?" })}
              </Link>
            )}
          </label>
          {(error || urlError) && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-coral-50 p-3 text-sm font-semibold text-coral-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {error ? p(error) : urlError}
            </p>
          )}
          {linkProblem && !error && step === "form" && (
            <button type="button" className="btn btn-ghost w-full" onClick={resendFromLink} disabled={busy || cooldown > 0} data-testid="resend-verify">
              {p({ en: "Send a new verification email", ur: "Nayi verification email bhejein" })}
            </button>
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
        </>
        )}
      </div>
    </div>
  );
}
