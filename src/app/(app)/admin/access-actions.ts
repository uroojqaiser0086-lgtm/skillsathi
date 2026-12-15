"use server";
// Grant or revoke admin access by email. Each action re-checks that the caller is an active admin,
// validates the email, writes with the service role and records an audit entry. The database also
// refuses to remove the last active admin (guard_last_admin trigger).
import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/server/adminGuard";

export type AccessResult = { ok: boolean; message: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm = (fd: FormData) => String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 254);
const done = () => revalidatePath("/admin", "layout");

export async function grantAdminByEmail(_prev: AccessResult, fd: FormData): Promise<AccessResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const email = norm(fd);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter a valid email address." };
  const { data: prof } = await ctx.db.from("profiles").select("id, is_admin, suspended").eq("email", email).maybeSingle();
  if (prof) {
    if (prof.is_admin) return { ok: true, message: `${email} is already an admin.` };
    const { error } = await ctx.db.from("profiles").update({ is_admin: true }).eq("id", prof.id);
    if (error) return { ok: false, message: "Couldn't save. Please try again." };
    await audit(ctx, "user.grant_admin", "user", prof.id, { email });
    done();
    return { ok: true, message: `${email} is now an admin${prof.suspended ? " (the account is suspended, so it can't use admin tools until restored)" : ""}.` };
  }
  const { error } = await ctx.db.from("admin_invites").upsert({ email, invited_by: ctx.adminId });
  if (error) return { ok: false, message: "Couldn't save the invite. Please try again." };
  await audit(ctx, "admin.invite", "email", email);
  done();
  return { ok: true, message: `No account uses ${email} yet. They become an admin automatically when they sign up and verify this email.` };
}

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
