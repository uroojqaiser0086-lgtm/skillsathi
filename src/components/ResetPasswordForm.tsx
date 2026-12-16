"use client";
// Forgot password: (1) email -> "Send code"; (2) one "Reset password" screen with the email, the
// 6-digit code from the email, a new password and the confirmation. On submit the code is checked
// with verifyOtp(type "recovery") and the password saved with updateUser. Opening the emailed link
// instead skips the code (it lands here with ?mode=link). Bilingual, same look as AuthForm.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, MailCheck } from "lucide-react";
import * as authService from "@/services/authService";
import { newPasswordProblem } from "@/lib/authRules";
import type { Bi } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";
import { SathiMascot } from "./sathi/SathiMascot";
import { LangToggle } from "./LangToggle";

type Step = "email" | "reset" | "password" | "done";

export function ResetPasswordForm() {
  const { t, p, refresh } = useApp();
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi | null>(null);
  const [info, setInfo] = useState<Bi | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [verified, setVerified] = useState(false); // code already accepted (e.g. the password then failed a rule)
  const [loggedIn, setLoggedIn] = useState(false);

  // Arriving from the emailed link: /auth/callback or /auth/confirm has already set a recovery
  // session, so go straight to "choose a new password". A bad link comes back with ?error=link.
  const params = useSearchParams();
  useEffect(() => {
    if (params.get("error") === "link") {
      setError({ en: "That reset link has expired, was already used, or was opened in a different browser. Enter your email to get a new one, or use the 6-digit code from the email.", ur: "Yeh reset link expire ho gaya, pehle use ho chuka, ya kisi aur browser mein khola gaya. Naya link lene ke liye email likhein, ya email wala 6 digit code use karein." });
      return;
    }
    if (params.get("mode") !== "link") return;
    void authService.recoverySessionEmail().then((e) => {
      if (e) {
        setEmail(e);
        setStep("password");
        setInfo({ en: "Link confirmed. Choose your new password.", ur: "Link confirm ho gaya. Naya password chunein." });
      } else setError({ en: "We couldn't confirm the reset link. Ask for a new email below.", ur: "Reset link confirm nahi hua. Neeche se nayi email mangwayein." });
    });
  }, [params]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  function clearMessages() {
    setError(null);
    setInfo(null);
  }

  async function sendCode() {
    setBusy(true);
    clearMessages();
    const r = await authService.requestPasswordReset(email);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return false;
    }
    setInfo(r.info ?? null);
    setCooldown(60);
    return true;
  }

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    if (await sendCode()) {
      setVerified(false);
      setStep("reset");
    }
  }

  /** One submit: check the password rules first (so a typo doesn't use up the code), then the code, then save. */
  async function onReset(e: FormEvent) {
    e.preventDefault();
    clearMessages();
    const bad = newPasswordProblem(password, confirm);
    if (bad) return setError(bad);
    setBusy(true);
    if (!verified) {
      const v = await authService.verifyResetCode(email, code);
      if (!v.ok) {
        setBusy(false);
        setError(v.error);
        return;
      }
      setVerified(true);
    }
    const r = await authService.setNewPassword(email, password, confirm);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    finish();
  }

  function finish() {
    setPassword("");
    setConfirm("");
    setStep("done");
    void refresh();
    void authService.getUser().then((u) => {
      setLoggedIn(Boolean(u));
      setTimeout(() => router.replace(u ? "/dashboard" : "/login"), 2500);
    });
  }

  async function onPassword(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    clearMessages();
    const r = await authService.setNewPassword(email, password, confirm);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    finish();
  }

  const messages = (
    <>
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
    </>
  );

  return (
    <div className="jaali-light flex min-h-screen flex-col items-center px-4 py-8">
      <div className="flex w-full max-w-md items-center justify-between">
        <Logo />
        <LangToggle compact />
      </div>
      <span className="relative z-10 mt-8 -mb-6 block h-[84px] w-[84px]" aria-hidden><SathiMascot size={84} allow3D={false} pose={step === "done" ? "cheer" : "wave"} /></span>
      <div className="card w-full max-w-md !rounded-[22px] p-6 sm:p-8" data-testid={`reset-${step}`}>
        {step === "email" && (
          <form onSubmit={onEmail} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <KeyRound className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Reset your password", ur: "Password reset karein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "Enter the email you signed up with and we'll send you a 6-digit code.", ur: "Woh email likhein jis se account banaya tha, hum aap ko 6 digit ka code bhejenge." })}
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{t("email")}</span>
              <input className="input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy} data-testid="reset-send-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Send code", ur: "Code bhejein" })}
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={onReset} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <MailCheck className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Reset password", ur: "Password reset karein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "Type the 6-digit code from the email and choose a new password. Check spam too. The code works for a few minutes only.", ur: "Email wala 6 digit code likhein aur naya password chunein. Spam bhi dekhein. Code sirf kuch minute chalta hai." })}
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{t("email")}</span>
              <input className="input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setVerified(false); }} required data-testid="reset-email-input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "6-digit code", ur: "6 digit code" })}</span>
              <input
                className="input text-center font-display text-2xl tracking-[0.4em]"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setVerified(false); }}
                data-testid="reset-code-input"
                autoFocus
                required
                disabled={verified}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "New password", ur: "Naya password" })}</span>
              <input className="input" type="password" name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} data-testid="reset-password-input" />
              <span className="mt-1 block text-xs text-muted">{t("passwordHint")}</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "Confirm new password", ur: "Naya password dobara likhein" })}</span>
              <input className="input" type="password" name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} data-testid="reset-confirm-input" />
            </label>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy || (!verified && code.length < 6)} data-testid="reset-save-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Reset password", ur: "Password reset karein" })}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  setVerified(false);
                  clearMessages();
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Change email", ur: "Email badlein" })}
              </button>
              <button type="button" className="font-bold text-jade-700 disabled:text-muted" onClick={() => void sendCode().then((ok) => ok && setVerified(false))} disabled={cooldown > 0 || busy} data-testid="reset-resend-btn">
                {cooldown > 0
                  ? p({ en: `Resend code in ${cooldown}s`, ur: `${cooldown}s mein code dobara bhejein` })
                  : p({ en: "Resend code", ur: "Code dobara bhejein" })}
              </button>
            </div>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={onPassword} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <KeyRound className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Choose a new password", ur: "Naya password chunein" })}</h1>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "New password", ur: "Naya password" })}</span>
              <input className="input" type="password" name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoFocus />
              <span className="mt-1 block text-xs text-muted">{t("passwordHint")}</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "Type it again", ur: "Dobara likhein" })}</span>
              <input className="input" type="password" name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} />
            </label>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy} data-testid="reset-save-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Save new password", ur: "Naya password save karein" })}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Password changed", ur: "Password badal gaya" })}</h1>
            <p className="text-sm text-muted">
              {loggedIn
                ? p({ en: "You're logged in. Taking you to your dashboard… Other devices using the old password have been logged out.", ur: "Aap log in hain. Dashboard par le ja rahe hain… Purane password wale baqi devices se log out kar diya gaya hai." })
                : p({ en: "Taking you to log in with your new password…", ur: "Naye password se log in ke liye le ja rahe hain…" })}
            </p>
            <button type="button" className="btn btn-primary w-full" onClick={() => router.replace(loggedIn ? "/dashboard" : "/login")} data-testid="reset-continue-btn">
              {t("continue")}
            </button>
          </div>
        )}

        {step !== "done" && (
          <p className="mt-6 text-center text-sm text-muted">
            <Link className="font-bold text-jade-700 underline-offset-2 hover:underline" href="/login">
              {p({ en: "Back to log in", ur: "Log in par wapas" })}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
