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
  en: "If an account exists for this email, we have sent it a reset link and code. Check your inbox and spam folder.",
  ur: "Agar is email ka account hai to hum ne reset link aur code bhej diya hai. Inbox aur spam folder dekhein.",
};
