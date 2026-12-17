"use client";
// Forgot password in three steps: (1) email -> "Send code"; (2) type the emailed code, checked with
// verifyOtp(type "recovery"), which opens a recovery session; (3) choose a new password, saved with
// updateUser. Two separate clocks: how long the code works (RESET_CODE_TTL_S, set in Supabase) and
// the wait before asking for another (RESET_RESEND_S). A refresh keeps the place in this tab.
// Opening an emailed link instead lands here with ?mode=link. Bilingual, same look as AuthForm.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, MailCheck } from "lucide-react";
import * as authService from "@/services/authService";
import { RESET_CODE_TTL_S, RESET_RESEND_S, clock, newPasswordProblem, normaliseEmail, secondsLeft } from "@/lib/authRules";
import type { Bi } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Logo } from "./Logo";
import { SathiMascot } from "./sathi/SathiMascot";
import { LangToggle } from "./LangToggle";

type Step = "email" | "code" | "password" | "done";

// Where the learner is, for this browser tab only. Never holds the code or a password.
const KEY = "skillsathi-reset";
type Saved = { email: string; sentAt: number; verifiedAt?: number };
const RESUME_MS = 30 * 60_000;
function readSaved(): Saved | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
    return x && typeof x.email === "string" && typeof x.sentAt === "number" && Date.now() - (x.verifiedAt ?? x.sentAt) < RESUME_MS ? x : null;
  } catch {
    return null;
  }
}
function save(x: Saved | null) {
  try {
    if (x) sessionStorage.setItem(KEY, JSON.stringify(x));
    else sessionStorage.removeItem(KEY);
  } catch {}
}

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
  const [sentAt, setSentAt] = useState<number | null>(null); // when the current code was requested
  const [resendAt, setResendAt] = useState(0); // when another code may be requested
  const [now, setNow] = useState(() => Date.now());
  const [loggedIn, setLoggedIn] = useState(false);
  const inFlight = useRef(false); // blocks a second request from a double click or Enter key
  const cooldown = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const codeLeft = secondsLeft(sentAt, RESET_CODE_TTL_S, now);

  // Arriving from the emailed link: /auth/callback or /auth/confirm has already set a recovery
  // session, so go straight to "choose a new password". A bad link comes back with ?error=link.
  const params = useSearchParams();
  useEffect(() => {
    if (params.get("error") === "link") {
      setError({ en: "That reset link has expired, was already used, or was opened in a different browser. Enter your email to get a new one, or use the 6-digit code from the email.", ur: "Yeh reset link expire ho gaya, pehle use ho chuka, ya kisi aur browser mein khola gaya. Naya link lene ke liye email likhein, ya email wala 6 digit code use karein." });
      return;
    }
    if (params.get("mode") !== "link") {
      // Refreshed or came back in the same tab: carry on from the same step.
      const x = readSaved();
      if (!x) return;
      setEmail(x.email);
      setSentAt(x.sentAt);
      setResendAt(x.sentAt + RESET_RESEND_S * 1000);
      if (!x.verifiedAt) return setStep("code");
      void authService.recoverySessionEmail().then((e) => {
        if (e && normaliseEmail(e) === x.email) setStep("password");
        else save(null);
      });
      return;
    }
    void authService.recoverySessionEmail().then((e) => {
      if (e) {
        setEmail(e);
        setStep("password");
        setInfo({ en: "Link confirmed. Choose your new password.", ur: "Link confirm ho gaya. Naya password chunein." });
      } else setError({ en: "We couldn't confirm the reset link. Ask for a new email below.", ur: "Reset link confirm nahi hua. Neeche se nayi email mangwayein." });
    });
  }, [params]);

  useEffect(() => {
    if (step !== "code") return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [step]);

  function clearMessages() {
    setError(null);
    setInfo(null);
  }

  /** Runs one request at a time. */
  async function once(job: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    clearMessages();
    try {
      await job();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const sendCode = () =>
    once(async () => {
      const startedAt = Date.now();
      const to = normaliseEmail(email);
      const r = await authService.requestPasswordReset(to);
      if (!r.ok) {
        setError(r.error);
        if (r.waitS) {
          setNow(Date.now());
          setResendAt(Date.now() + r.waitS * 1000);
          // The earlier code to this address still works, so let the learner type it.
          const x = readSaved();
          if (x?.email === to) {
            setSentAt(x.sentAt);
            setStep("code");
          }
        }
        return;
      }
      setEmail(to);
      setCode("");
      setNow(Date.now());
      setSentAt(startedAt);
      setResendAt(startedAt + RESET_RESEND_S * 1000);
      save({ email: to, sentAt: startedAt });
      setInfo(r.info ?? null);
      setStep("code");
    });

  function onEmail(e: FormEvent) {
    e.preventDefault();
    void sendCode();
  }

  function onCode(e: FormEvent) {
    e.preventDefault();
    void once(async () => {
      const v = await authService.verifyResetCode(email, code, sentAt);
      if (!v.ok) return setError(v.error);
      save({ email: normaliseEmail(email), sentAt: sentAt ?? Date.now(), verifiedAt: Date.now() });
      setCode("");
      setInfo({ en: "Code verified. Now choose your new password.", ur: "Code verify ho gaya. Ab naya password chunein." });
      setStep("password");
    });
  }

  function finish() {
    save(null);
    setPassword("");
    setConfirm("");
    setStep("done");
    void refresh();
    void authService.getUser().then((u) => {
      setLoggedIn(Boolean(u));
      setTimeout(() => router.replace(u ? "/dashboard" : "/login"), 2500);
    });
  }

  function onPassword(e: FormEvent) {
    e.preventDefault();
    const bad = newPasswordProblem(password, confirm);
    if (bad) {
      setInfo(null);
      return setError(bad);
    }
    void once(async () => {
      const r = await authService.setNewPassword(email, password, confirm);
      if (r.ok) return finish();
      setError(r.error);
      if (r.restart) {
        save(null);
        setStep("email");
      }
    });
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
              {p({ en: "Enter the email you signed up with and we'll send you a 6-digit code. It works for 10 minutes.", ur: "Woh email likhein jis se account banaya tha, hum aap ko 6 digit ka code bhejenge. Yeh 10 minute chalega." })}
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

        {step === "code" && (
          <form onSubmit={onCode} className="space-y-4" noValidate>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-50 text-jade-700">
              <MailCheck className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-3xl font-extrabold">{p({ en: "Enter your code", ur: "Apna code likhein" })}</h1>
            <p className="text-sm text-muted">
              {p({ en: "Type the 6-digit code we sent to", ur: "Woh 6 digit code likhein jo hum ne bheja hai" })} <strong className="break-all text-ink">{email}</strong>
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "6-digit code", ur: "6 digit code" })}</span>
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
            <p className={`text-sm font-semibold ${codeLeft > 0 ? "text-muted" : "text-coral-700"}`} data-testid="reset-code-validity">
              {codeLeft > 0
                ? p({ en: `Your code is valid for 10 minutes (${clock(codeLeft)} left).`, ur: `Aap ka code 10 minute tak chalega (${clock(codeLeft)} baaqi).` })
                : p({ en: "Your code has expired. Please request a new one.", ur: "Aap ka code expire ho gaya hai. Naya code mangwayein." })}
            </p>
            {messages}
            <button type="submit" className="btn btn-primary w-full" disabled={busy || code.length < 6} data-testid="reset-verify-btn">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {p({ en: "Verify code", ur: "Code verify karein" })}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1 font-bold text-muted hover:text-ink"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  clearMessages();
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Change email", ur: "Email badlein" })}
              </button>
              <button type="button" className="min-h-[44px] font-bold text-jade-700 disabled:text-muted" onClick={() => void sendCode()} disabled={cooldown > 0 || busy} data-testid="reset-resend-btn">
                {cooldown > 0
                  ? p({ en: `Request another code in ${cooldown}s`, ur: `${cooldown}s mein doosra code mangwayein` })
                  : p({ en: "Send a new code", ur: "Naya code bhejein" })}
              </button>
            </div>
            <p className="text-xs text-muted">{p({ en: "A new code replaces the old one. The wait is only for sending another email: your current code keeps working.", ur: "Naya code purane ko khatam kar deta hai. Yeh intezar sirf doosri email ke liye hai: aap ka mojooda code chalta rahega." })}</p>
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
              <input className="input" type="password" name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoFocus data-testid="reset-password-input" />
              <span className="mt-1 block text-xs text-muted">{t("passwordHint")}</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{p({ en: "Confirm new password", ur: "Naya password dobara likhein" })}</span>
              <input className="input" type="password" name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} data-testid="reset-confirm-input" />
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
            <h1 className="text-3xl font-extrabold">{p({ en: "Your password has been successfully reset", ur: "Aap ka password kamyabi se reset ho gaya" })}</h1>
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
