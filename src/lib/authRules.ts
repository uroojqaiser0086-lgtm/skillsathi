// Plain rules shared by the sign-up, log-in and password-reset screens.
// No network and no browser APIs, so they are unit tested directly.
import type { Bi } from "./types";

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 72; // bcrypt, which Supabase uses, ignores anything longer

export function normaliseEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function emailProblem(email: string): Bi | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { en: "Please enter a valid email address.", ur: "Sahi email address likhein." };
  return null;
}

export function passwordProblem(password: string): Bi | null {
  if (password.length < MIN_PASSWORD) return { en: "Password must be at least 8 characters.", ur: "Password kam az kam 8 characters ka ho." };
  if (password.length > MAX_PASSWORD) return { en: "Password is too long. Use 72 characters or fewer.", ur: "Password bohat lamba hai. 72 characters ya kam rakhein." };
  return null;
}

/** Codes from our emails are 6 to 8 digits. Spaces and dashes people type are ignored. */
export function normaliseCode(raw: string): string {
  return raw.replace(/[\s-]+/g, "");
}

export function codeProblem(code: string): Bi | null {
  if (!/^\d{6,8}$/.test(code)) return { en: "Enter the code from the email (numbers only).", ur: "Email wala code likhein (sirf numbers)." };
  return null;
}

export function newPasswordProblem(password: string, confirm: string): Bi | null {
  const weak = passwordProblem(password);
  if (weak) return weak;
  if (password !== confirm) return { en: "The two passwords do not match.", ur: "Dono passwords ek jaise nahi hain." };
  return null;
}

/** The same message whether or not an account exists, so the screen can't be used to find accounts. */
export const RESET_SENT: Bi = {
  en: "If an account exists, we've sent a verification code to this email. Please check your spam folder if you have not received it.",
  ur: "Agar account mojood hai to hum ne is email par verification code bhej diya hai. Na mile to spam folder dekhein.",
};

// ---------------------------------------------------------------- password reset timings
// Two separate clocks. How long a code works is decided by Supabase (Authentication > Sign In /
// Providers > Email > Email OTP Expiration): RESET_CODE_TTL_S must match that setting, changing it
// here alone changes only what the page says. The cooldown is only about asking for another email.

/** How long a reset code works, in seconds. Must equal the Supabase "Email OTP Expiration". */
export const RESET_CODE_TTL_S = 600;
/** Wait before another code can be requested. Supabase refuses sooner requests too. */
export const RESET_RESEND_S = 60;

/** Whole seconds left of a period that started at `startedAt` (ms). 0 when it is over or never started. */
export function secondsLeft(startedAt: number | null, periodS: number, now: number): number {
  if (!startedAt) return 0;
  return Math.min(periodS, Math.max(0, Math.ceil((startedAt + periodS * 1000 - now) / 1000)));
}

/** 605 -> "10:05" */
export function clock(totalS: number): string {
  return `${Math.floor(totalS / 60)}:${String(totalS % 60).padStart(2, "0")}`;
}

/** Supabase says "you can only request this after 22 seconds": the number, or null. */
export function retryAfterS(message: string): number | null {
  const m = /after (\d{1,4}) seconds?/i.exec(message);
  return m ? Number(m[1]) : null;
}

/**
 * Supabase gives the same error (otp_expired) for a mistyped, a replaced, an already used and a
 * really expired code. The time the code was sent tells the learner which one to act on.
 */
export function rejectedCodeMessage(sentAt: number | null, now: number): Bi {
  if (sentAt && now - sentAt >= RESET_CODE_TTL_S * 1000)
    return { en: "Your verification code has expired. Please request a new one.", ur: "Aap ka verification code expire ho gaya hai. Naya code mangwayein." };
  return {
    en: "Incorrect verification code. Please try again. Use the code from the newest email: each new code replaces the old one.",
    ur: "Verification code ghalat hai. Dobara koshish karein. Sab se nayi email wala code likhein: har naya code purane ko khatam kar deta hai.",
  };
}
