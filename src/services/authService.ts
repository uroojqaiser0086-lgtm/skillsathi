"use client";
// authService: sign up, log in, log out, session, and the learner's profile.
// Supabase Auth when configured, otherwise a browser-only demo.
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { AuthUser, Bi, Lang, Profile } from "@/lib/types";
import { RESET_SENT, codeProblem, emailProblem, newPasswordProblem, normaliseCode, normaliseEmail, passwordProblem, rejectedCodeMessage, retryAfterS } from "@/lib/authRules";
import { newDemoUser, readDemo, withDemoUser, writeDemo } from "./demo/store";

export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; error: Bi; unconfirmed?: boolean };

export type ProfilePatch = Partial<Pick<Profile, "fullName" | "preferredLanguage" | "skillLevel" | "learningGoals" | "preferences">> & {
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
  const bad = emailProblem(email) ?? passwordProblem(password);
  return bad ? { ok: false, error: bad } : null;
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
  const code = normaliseCode(rawCode);
  const badCode = codeProblem(code);
  if (badCode) return { ok: false, error: badCode };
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

// ---------------------------------------------------------------- password reset
// Same pattern as sign-up: we email a code, the learner types it here. The new-password step
// only opens after a valid code, so an old signed-in session can't change the password.

export type ResetResult =
  | { ok: true; info?: Bi }
  | { ok: false; error: Bi; /** Supabase's own wait before another email, in seconds */ waitS?: number; /** the reset session is gone: start again */ restart?: boolean };

/** Step 1: ask Supabase to email a reset code. Answers the same whether or not the account exists. */
export async function requestPasswordReset(rawEmail: string): Promise<ResetResult> {
  const email = normaliseEmail(rawEmail);
  const bad = emailProblem(email);
  if (bad) return { ok: false, error: bad };
  if (isSupabaseMode) {
    // The email carries both a 6-digit code (typed on this page) and a link. The link comes back
    // through /auth/callback (same browser) or /auth/confirm (token_hash, works on any device) and
    // lands on /reset-password?mode=link with a recovery session.
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password?mode=link")}`;
    const { error } = await browserSupabase().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      const m = error.message.toLowerCase();
      // Only problems the learner can act on are shown; "user not found" never is.
      const waitS = retryAfterS(error.message);
      if (waitS !== null)
        return { ok: false, waitS, error: { en: `A code was sent a moment ago. You can request another code in ${waitS} seconds.`, ur: `Code abhi abhi bheja gaya hai. Aap ${waitS} seconds mein doosra code mangwa sakte hain.` } };
      if (m.includes("rate limit") || m.includes("too many") || m.includes("seconds"))
        return { ok: false, error: { en: "Too many attempts. Please wait a minute and try again.", ur: "Bohat zyada koshishein. Ek minute ruk kar dobara karein." } };
      if (m.includes("fetch") || m.includes("network"))
        return { ok: false, error: { en: "Could not reach the server. Check your internet.", ur: "Server tak rabta nahi hua. Internet check karein." } };
    }
    return { ok: true, info: RESET_SENT };
  }
  return { ok: true, info: { en: "Demo mode: no email is sent. Use any 6-digit code.", ur: "Demo mode: email nahi jati. Koi bhi 6 digit ka code likhein." } };
}

/** Step 2: check the code. On success Supabase opens a recovery session, so there is no rush to type the new password. */
export async function verifyResetCode(rawEmail: string, rawCode: string, sentAt: number | null = null): Promise<ResetResult> {
  const email = normaliseEmail(rawEmail);
  const code = normaliseCode(rawCode);
  const bad = codeProblem(code);
  if (bad) return { ok: false, error: bad };
  if (!isSupabaseMode) return { ok: true };
  const { error } = await browserSupabase().auth.verifyOtp({ email, token: code, type: "recovery" });
  if (!error) return { ok: true };
  const m = error.message.toLowerCase();
  if (error.code === "otp_expired" || m.includes("expired") || m.includes("invalid") || m.includes("not found"))
    return { ok: false, error: rejectedCodeMessage(sentAt, Date.now()) };
  const f = friendlyAuthError(error.message);
  return f.ok ? { ok: true } : { ok: false, error: f.error };
}

/** Opened from the emailed link: is there a recovery session we can use to set a new password? */
export async function recoverySessionEmail(): Promise<string | null> {
  if (!isSupabaseMode) return null;
  const { data } = await browserSupabase().auth.getUser();
  return data.user?.email ?? null;
}

/** Step 3: save the new password, then sign out every other device. */
export async function setNewPassword(rawEmail: string, password: string, confirm: string): Promise<ResetResult> {
  const bad = newPasswordProblem(password, confirm);
  if (bad) return { ok: false, error: bad };
  if (isSupabaseMode) {
    const sb = browserSupabase();
    const { error } = await sb.auth.updateUser({ password });
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("different from the old") || m.includes("same"))
        return { ok: false, error: { en: "Choose a password you have not used for this account before.", ur: "Aisa password chunein jo is account ke liye pehle use na hua ho." } };
      if (m.includes("session") || m.includes("jwt") || m.includes("not authenticated"))
        return { ok: false, restart: true, error: { en: "This reset session has ended. Please request a new code.", ur: "Yeh reset session khatam ho gaya. Naya code mangwayein." } };
      if (m.includes("weak") || m.includes("pwned") || m.includes("leaked") || m.includes("known"))
        return { ok: false, error: { en: "This password is too easy to guess or has appeared in a data leak. Choose another.", ur: "Yeh password asaan hai ya kisi data leak mein aa chuka hai. Koi aur chunein." } };
      const f = friendlyAuthError(error.message);
      return f.ok ? { ok: true } : { ok: false, error: f.error };
    }
    await sb.auth.signOut({ scope: "others" });
    return { ok: true };
  }
  const db = readDemo();
  const u = db.users[normaliseEmail(rawEmail)];
  if (u) {
    u.password = password;
    db.sessionUserId = u.id;
    writeDemo(db);
  }
  return { ok: true };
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
  preferences?: unknown;
  full_name: string | null;
  email: string | null;
  preferred_language: Lang;
  skill_level: Profile["skillLevel"];
  learning_goals: string[] | null;
  plan: Profile["plan"];
  is_admin: boolean;
  suspended?: boolean | null;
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
    suspended: Boolean(r.suspended),
    onboardedAt: r.onboarded_at,
    createdAt: r.created_at,
    preferences: (r.preferences && typeof r.preferences === "object" ? r.preferences : {}) as Profile["preferences"],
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
    if (patch.preferences !== undefined) row.preferences = patch.preferences;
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
