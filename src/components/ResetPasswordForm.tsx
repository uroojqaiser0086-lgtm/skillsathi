"use client";
// Forgot password: email -> code from the email -> new password. Bilingual, same look as AuthForm.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, MailCheck } from "lucide-react";
import * as authService from "@/services/authService";
import type { Bi } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";

type Step = "email" | "code" | "password" | "done";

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
    if (await sendCode()) setStep("code");
  }

  async function onCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    clearMessages();
    const r = await authService.verifyResetCode(email, code);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setStep("password");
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
    setPassword("");
    setConfirm("");
    setStep("done");
    await refresh();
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
      <div className="card mt-10 w-full max-w-md p-6 sm:p-8" data-testid={`reset-${step}`}>
        {step === "email" && (
          <form onSubmit={onEmail} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <KeyRound className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Reset your password", ur: "Password reset karein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "Enter the email you signed up with. We will send you a code.", ur: "Woh email likhein jis se account banaya tha. Hum aap ko code bhejenge." })}
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{t("email")}</span>
              <input className="input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy} data-testid="reset-send-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Send reset code", ur: "Reset code bhejein" })}
            </button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={onCode} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <MailCheck className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Check your email", ur: "Apni email dekhein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "Type the reset code we sent to", ur: "Woh reset code likhein jo hum ne bheja" })} <strong className="text-ink">{email}</strong>.
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "Reset code", ur: "Reset code" })}</span>
              <input
                className="input text-center font-display text-2xl tracking-[0.4em]"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                data-testid="reset-code-input"
                autoFocus
                required
              />
            </label>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy || code.length < 6} data-testid="reset-verify-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Check code", ur: "Code check karein" })}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  clearMessages();
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Change email", ur: "Email badlein" })}
              </button>
              <button type="button" className="font-bold text-jade-700 disabled:text-muted" onClick={sendCode} disabled={cooldown > 0 || busy} data-testid="reset-resend-btn">
                {cooldown > 0
                  ? p({ en: `Resend in ${cooldown}s`, ur: `${cooldown}s mein dobara bhejein` })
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
              {p({ en: "You are logged in. Any other device using the old password has been logged out.", ur: "Aap log in hain. Purane password wale baqi devices se log out kar diya gaya hai." })}
            </p>
            <button type="button" className="btn btn-primary w-full" onClick={() => router.replace("/dashboard")} data-testid="reset-continue-btn">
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
