"use server";
// User management from the admin console: invite a new user, edit a profile, send a password reset
// email and delete an account. Every action re-checks admin rights, is confirmed in the browser and
// is written to the audit log. Admins never see or set passwords: Supabase Auth emails the user.
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/server/adminGuard";

export type UserResult = { ok: boolean; message: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f-]{36}$/i;
const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const done = () => revalidatePath("/admin", "layout");
const EMAIL_NOTE = "If nothing arrives, the project's email sending (SMTP) is not set up yet; see docs/password-reset-setup.md.";

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function inviteUser(_p: UserResult, fd: FormData): Promise<UserResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const email = s(fd, "email", 254).toLowerCase();
  const name = s(fd, "full_name", 120);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter a valid email address." };
  const { data: exists } = await ctx.db.from("profiles").select("id").eq("email", email).maybeSingle();
  if (exists) return { ok: false, message: `${email} already has an account.` };
  const redirectTo = `${await siteUrl()}/auth/callback?next=${encodeURIComponent("/reset-password?mode=link")}`;
  const { data, error } = await ctx.db.auth.admin.inviteUserByEmail(email, { data: { full_name: name }, redirectTo });
  if (error) return { ok: false, message: `Supabase could not send the invite: ${error.message}. ${EMAIL_NOTE}` };
  await audit(ctx, "user.invite", "user", data.user?.id ?? null, { email });
  done();
  return { ok: true, message: `Invite email sent to ${email}. They set their own password from the email, then get their account. ${EMAIL_NOTE}` };
}

export async function editProfile(_p: UserResult, fd: FormData): Promise<UserResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const id = s(fd, "id");
  const name = s(fd, "full_name", 120);
  const lang = s(fd, "preferred_language");
  if (!UUID.test(id) || !name || !["en", "ur"].includes(lang)) return { ok: false, message: "Check the name and language." };
  const { error } = await ctx.db.from("profiles").update({ full_name: name, preferred_language: lang }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  await audit(ctx, "user.edit_profile", "user", id, { full_name: name, preferred_language: lang });
  done();
  return { ok: true, message: "Profile saved." };
}

export async function sendPasswordReset(_p: UserResult, fd: FormData): Promise<UserResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const id = s(fd, "id");
  if (!UUID.test(id)) return { ok: false, message: "Unknown user." };
  const { data: prof } = await ctx.db.from("profiles").select("email").eq("id", id).maybeSingle();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!prof?.email || !url || !anon) return { ok: false, message: "Unknown user." };
  // The same recovery email the learner gets from "Forgot password"; the admin never sees the link.
  const pub = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await pub.auth.resetPasswordForEmail(prof.email, { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent("/reset-password?mode=link")}` });
  if (error) return { ok: false, message: `Supabase could not send the email: ${error.message}. ${EMAIL_NOTE}` };
  await audit(ctx, "user.password_reset_sent", "user", id, { email: prof.email });
  return { ok: true, message: `Password reset email sent to ${prof.email}. ${EMAIL_NOTE}` };
}

export async function deleteUser(_p: UserResult, fd: FormData): Promise<UserResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const id = s(fd, "id");
  const typed = s(fd, "confirm_email", 254).toLowerCase();
  if (!UUID.test(id)) return { ok: false, message: "Unknown user." };
  if (id === ctx.adminId) return { ok: false, message: "You can't delete your own account here." };
  const { data: prof } = await ctx.db.from("profiles").select("email, is_admin").eq("id", id).maybeSingle();
  if (!prof) return { ok: false, message: "Unknown user." };
  if (typed !== prof.email.toLowerCase()) return { ok: false, message: "Type the account's email exactly to confirm." };
  await audit(ctx, "user.delete", "user", id, { email: prof.email, was_admin: prof.is_admin });
  const { error } = await ctx.db.auth.admin.deleteUser(id);
  if (error) return { ok: false, message: /active admin/.test(error.message) ? "SkillSathi needs at least one active admin." : `Couldn't delete: ${error.message}` };
  done();
  return { ok: true, message: `${prof.email} and all their data were deleted.` };
}
