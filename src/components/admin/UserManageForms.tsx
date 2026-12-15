"use client";
// Client forms for admin user management (invite, edit, password reset, delete) with the server's reply.
import { useActionState } from "react";
import { KeyRound, Trash2, UserPlus } from "lucide-react";
import { deleteUser, editProfile, inviteUser, sendPasswordReset, type UserResult } from "@/app/(app)/admin/user-actions";
import { ConfirmSubmit } from "./AdminClient";

function Msg({ r }: { r: UserResult }) {
  if (!r) return null;
  return <p role="status" className={`mt-2 text-sm font-semibold ${r.ok ? "text-jade-700" : "text-coral-700"}`}>{r.message}</p>;
}

export function InviteUserForm() {
  const [r, action] = useActionState(inviteUser, null);
  return (
    <form action={action} data-testid="invite-user-form">
      <div className="flex flex-wrap gap-2">
        <input name="full_name" maxLength={120} placeholder="Full name" className="input max-w-[220px] py-1.5" autoComplete="off" />
        <input name="email" type="email" required maxLength={254} placeholder="name@example.com" className="input max-w-[260px] py-1.5" autoComplete="off" />
        <ConfirmSubmit className="btn btn-primary btn-sm" confirm="Send an invite email to create this account?"><UserPlus className="h-4 w-4" aria-hidden /> Invite user</ConfirmSubmit>
      </div>
      <Msg r={r} />
    </form>
  );
}

export function EditProfileForm({ id, name, lang }: { id: string; name: string; lang: string }) {
  const [r, action] = useActionState(editProfile, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-semibold">Full name<input name="full_name" defaultValue={name} required maxLength={120} className="input mt-1 py-1.5" /></label>
      <label className="block text-sm font-semibold">Language
        <select name="preferred_language" defaultValue={lang} className="ml-2 rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink"><option value="en">English</option><option value="ur">Roman Urdu</option></select>
      </label>
      <ConfirmSubmit className="btn btn-ghost btn-sm">Save profile</ConfirmSubmit>
      <Msg r={r} />
    </form>
  );
}

export function ResetPasswordForm({ id, email }: { id: string; email: string }) {
  const [r, action] = useActionState(sendPasswordReset, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <ConfirmSubmit className="btn btn-ghost btn-sm" confirm={`Email a password reset link to ${email}?`}><KeyRound className="h-4 w-4" aria-hidden /> Send password reset email</ConfirmSubmit>
      <Msg r={r} />
    </form>
  );
}

export function DeleteUserForm({ id, email }: { id: string; email: string }) {
  const [r, action] = useActionState(deleteUser, null);
  if (r?.ok) return <Msg r={r} />;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-semibold">Type <code>{email}</code> to confirm
        <input name="confirm_email" required autoComplete="off" className="input mt-1 py-1.5" />
      </label>
      <ConfirmSubmit className="btn btn-ghost btn-sm text-coral-700" confirm={`Permanently delete ${email} and all their progress, work and certificates? This can't be undone.`} testId="delete-user-btn"><Trash2 className="h-4 w-4" aria-hidden /> Delete account</ConfirmSubmit>
      <Msg r={r} />
    </form>
  );
}
