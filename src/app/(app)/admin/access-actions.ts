"use server";
// Grant or revoke admin access by email. Each action re-checks that the caller is an active admin,
// validates the email, writes with the service role and records an audit entry. The database also
// refuses to remove the last active admin (guard_last_admin trigger).
import { revalidatePath } from "next/cache";
import { audit, requireAdmin, type AdminCtx } from "@/lib/server/adminGuard";
import { adminAccessEmail, sendEmail, siteUrl, type EmailStatus } from "@/lib/server/adminEmail";

export type AccessResult = { ok: boolean; message: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm = (fd: FormData) => String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 254);
const done = () => revalidatePath("/admin", "layout");

export async function grantAdminByEmail(_prev: AccessResult, fd: FormData): Promise<AccessResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const email = norm(fd);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter a valid email address." };
  const { data: prof } = await ctx.db.from("profiles").select("id, is_admin, suspended, full_name").eq("email", email).maybeSingle();
  if (prof) {
    if (prof.is_admin) return { ok: true, message: `${email} is already an admin.` };
    const { error } = await ctx.db.from("profiles").update({ is_admin: true }).eq("id", prof.id);
    if (error) return { ok: false, message: "Couldn't save. Please try again." };
    const sent = await notify(ctx, email, prof.full_name ?? null, true);
    await audit(ctx, "user.grant_admin", "user", prof.id, { email, email_status: sent });
    done();
    return { ok: true, message: `${emailLine(sent, email)}${prof.suspended ? " Note: the account is suspended, so it can't use admin tools until restored." : ""}` };
  }
  const { error } = await ctx.db.from("admin_invites").upsert({ email, invited_by: ctx.adminId });
  if (error) return { ok: false, message: "Couldn't save the invite. Please try again." };
  const sent = await notify(ctx, email, null, false);
  await audit(ctx, "admin.invite", "email", email, { email_status: sent });
  done();
  return { ok: true, message: `${emailLine(sent, email)} No account uses ${email} yet, so they become an admin when they sign up and verify this email.` };
}

/** Email the new admin. Access is already granted; a failed email never undoes it. */
async function notify(ctx: AdminCtx, to: string, name: string | null, existing: boolean): Promise<EmailStatus> {
  try {
    const { data: me } = await ctx.db.from("profiles").select("full_name, email").eq("id", ctx.adminId).maybeSingle();
    const granter = me?.full_name?.trim() || me?.email || "A SkillSathi admin";
    const { subject, html, text } = adminAccessEmail({ to, name, granter, existing, site: await siteUrl() });
    return await sendEmail({ to, subject, html, text });
  } catch {
    return "failed";
  }
}
const emailLine = (s: EmailStatus, email: string) => (s === "sent" ? `Admin access granted. Email sent to ${email}.` : "Admin access granted, but the email couldn't be sent.");

export async function revokeAdminByEmail(_prev: AccessResult, fd: FormData): Promise<AccessResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const email = norm(fd);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter a valid email address." };
  const { data: prof } = await ctx.db.from("profiles").select("id, is_admin").eq("email", email).maybeSingle();
  if (!prof) {
    const { data: inv } = await ctx.db.from("admin_invites").delete().eq("email", email).select("email");
    if (!inv?.length) return { ok: false, message: `No account or pending invite found for ${email}.` };
    await audit(ctx, "admin.invite_cancel", "email", email);
    done();
    return { ok: true, message: `Pending admin invite for ${email} cancelled.` };
  }
  if (prof.id === ctx.adminId) return { ok: false, message: "You can't remove your own admin access. Ask another admin." };
  if (!prof.is_admin) return { ok: true, message: `${email} is not an admin.` };
  const { error } = await ctx.db.from("profiles").update({ is_admin: false }).eq("id", prof.id);
  if (error) return { ok: false, message: /active admin/.test(error.message) ? "SkillSathi needs at least one active admin." : "Couldn't save. Please try again." };
  await audit(ctx, "user.revoke_admin", "user", prof.id, { email });
  done();
  return { ok: true, message: `Admin access removed from ${email}.` };
}
