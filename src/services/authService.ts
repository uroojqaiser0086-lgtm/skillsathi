"use client";
// authService: sign up, log in, log out, session, and the learner's profile.
// Supabase Auth when configured, otherwise a browser-only demo.
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { AuthUser, Bi, Lang, Profile } from "@/lib/types";
import { newDemoUser, readDemo, withDemoUser, writeDemo } from "./demo/store";

export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; error: Bi; unconfirmed?: boolean };

export type ProfilePatch = Partial<Pick<Profile, "fullName" | "preferredLanguage" | "skillLevel" | "learningGoals">> & {
  markOnboarded?: boolean;
};

const err = (en: string, ur: string): AuthResult => ({ ok: false, error: { en, ur } });

function friendlyAuthError(message: string): AuthResult {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return err("Email or password is wrong.", "Email ya password ghalat hai.");
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("already exists"))
    return err("An account with this email already exists. Please log in.", "Is email ka account pehle se hai. Log in karein.");
  if (m.includes("email not confirmed")) return err("Please confirm your email first. Check your inbox.", "Pehle apni email confirm karein. Inbox dekhein.");
  if (m.includes("password")) return err("Password is too weak. Use at least 8 characters.", "Password kamzor hai. Kam az kam 8 characters rakhein.");
  if (m.includes("rate limit") || m.includes("too many")) return err("Too many attempts. Please wait a minute and try again.", "Bohat zyada koshishein. Ek minute ruk kar dobara karein.");
  if (m.includes("invalid") && m.includes("email")) return err("Please enter a valid email address.", "Sahi email address likhein.");
  if (m.includes("fetch") || m.includes("network")) return err("Could not reach the server. Check your internet.", "Server tak rabta nahi hua. Internet check karein.");
  return err("Something went wrong: " + message, "Kuch ghalat ho gaya: " + message);
}

function validate(email: string, password: string): AuthResult | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Please enter a valid email address.", "Sahi email address likhein.");
  if (password.length < 8) return err("Password must be at least 8 characters.", "Password kam az kam 8 characters ka ho.");
  return null;
}

// ---------------------------------------------------------------- session

export async function getUser(): Promise<AuthUser | null> {
  if (isSupabaseMode) {
    const { data } = await browserSupabase().auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
  }
  const db = readDemo();
  const u = Object.values(db.users).find((x) => x.id === db.sessionUserId);
  return u ? { id: u.id, email: u.email } : null;
}

export async function signUp(input: { email: string; password: string; fullName: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const bad = validate(email, input.password);
  if (bad) return bad;
  if (!input.fullName.trim()) return err("Please enter your name.", "Apna naam likhein.");

  if (isSupabaseMode) {
    const { data, error } = await browserSupabase().auth.signUp({
      email,
      password: input.password,
      options: {
        data: { full_name: input.fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    if (error) return friendlyAuthError(error.message);
    // Supabase returns a user with no identities when the email is already taken (and confirmations are on).
    if (data.user && data.user.identities && data.user.identities.length === 0)
      return err("An account with this email already exists. Please log in.", "Is email ka account pehle se hai. Log in karein.");
    return { ok: true, needsConfirmation: !data.session };
  }

  const db = readDemo();
  if (db.users[email]) return err("An account with this email already exists. Please log in.", "Is email ka account pehle se hai. Log in karein.");
  const data = newDemoUser(email, input.fullName.trim());
  db.users[email] = { id: data.profile.id, email, password: input.password };
  db.data[data.profile.id] = data;
  db.sessionUserId = data.profile.id;
  writeDemo(db);
  return { ok: true };
}

export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) return err("Please enter your email and password.", "Email aur password likhein.");
  if (isSupabaseMode) {
    const { error } = await browserSupabase().auth.signInWithPassword({ email, password: input.password });
    if (error && error.message.toLowerCase().includes("email not confirmed"))
      return { ok: false, unconfirmed: true, error: { en: "Please verify your email first. We sent you a new code.", ur: "Pehle apni email verify karein. Hum ne naya code bhej diya hai." } };
    return error ? friendlyAuthError(error.message) : { ok: true };
  }
  const db = readDemo();
  const u = db.users[email];
  if (!u || u.password !== input.password) return err("Email or password is wrong.", "Email ya password ghalat hai.");
  db.sessionUserId = u.id;
  writeDemo(db);
  return { ok: true };
}

/** Checks the code from the "confirm your email" message and logs the learner in. */
export async function verifyEmailCode(rawEmail: string, rawCode: string): Promise<AuthResult> {
  const email = rawEmail.trim().toLowerCase();
  const code = rawCode.replace(/\s+/g, "");
  if (!/^\d{6,8}$/.test(code)) return err("Enter the code from the email (numbers only).", "Email wala code likhein (sirf numbers).");
  if (!isSupabaseMode) return { ok: true };
  const { error } = await browserSupabase().auth.verifyOtp({ email, token: code, type: "email" });
  if (!error) return { ok: true };
  const m = error.message.toLowerCase();
  if (m.includes("expired") || m.includes("invalid"))
    return err("That code is wrong or has expired. Check the latest email or send a new code.", "Yeh code ghalat hai ya expire ho gaya. Nayi email dekhein ya naya code mangwayein.");
  return friendlyAuthError(error.message);
}

/** Sends a fresh sign-up code to an email that is not verified yet. */
export async function resendEmailCode(rawEmail: string): Promise<AuthResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!isSupabaseMode) return { ok: true };
  const { error } = await browserSupabase().auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
  });
  return error ? friendlyAuthError(error.message) : { ok: true };
}

export async function signOut(): Promise<void> {
  if (isSupabaseMode) {
    await browserSupabase().auth.signOut();
    return;
  }
  const db = readDemo();
  db.sessionUserId = null;
  writeDemo(db);
}

// ---------------------------------------------------------------- profile

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  preferred_language: Lang;
  skill_level: Profile["skillLevel"];
  learning_goals: string[] | null;
  plan: Profile["plan"];
  is_admin: boolean;
  onboarded_at: string | null;
  created_at: string;
};

function rowToProfile(r: ProfileRow): Profile {
  return {
    id: r.id,
    fullName: r.full_name ?? "",
    email: r.email ?? "",
    preferredLanguage: r.preferred_language ?? "en",
    skillLevel: r.skill_level ?? "beginner",
    learningGoals: r.learning_goals ?? [],
    plan: r.plan ?? "free",
    isAdmin: Boolean(r.is_admin),
    onboardedAt: r.onboarded_at,
    createdAt: r.created_at,
  };
}

export async function getProfile(): Promise<Profile | null> {
  if (isSupabaseMode) {
    const sb = browserSupabase();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return null;
    const { data, error } = await sb.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToProfile(data as ProfileRow) : null;
  }
  try {
    return withDemoUser((u) => u.profile);
  } catch {
    return null;
  }
}

export async function updateProfile(patch: ProfilePatch): Promise<Profile> {
  if (isSupabaseMode) {
    const sb = browserSupabase();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) throw new Error("Not signed in");
    const row: Record<string, unknown> = {};
    if (patch.fullName !== undefined) row.full_name = patch.fullName;
    if (patch.preferredLanguage !== undefined) row.preferred_language = patch.preferredLanguage;
    if (patch.skillLevel !== undefined) row.skill_level = patch.skillLevel;
    if (patch.learningGoals !== undefined) row.learning_goals = patch.learningGoals;
    if (patch.markOnboarded) row.onboarded_at = new Date().toISOString();
    const { data, error } = await sb.from("profiles").update(row).eq("id", u.user.id).select("*").single();
    if (error) throw new Error(error.message);
    return rowToProfile(data as ProfileRow);
  }
  return withDemoUser((u) => {
    const { markOnboarded, ...rest } = patch;
    u.profile = { ...u.profile, ...rest };
    if (markOnboarded) u.profile.onboardedAt = new Date().toISOString();
    return u.profile;
  });
}
