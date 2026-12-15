"use client";
// Grant / revoke admin access by email, with the server's answer shown under each form.
import { useActionState } from "react";
import { ShieldCheck, ShieldMinus } from "lucide-react";
import { grantAdminByEmail, revokeAdminByEmail, type AccessResult } from "@/app/(app)/admin/access-actions";
import { ConfirmSubmit } from "./AdminClient";

function Msg({ r }: { r: AccessResult }) {
  if (!r) return null;
  return <p role="status" className={`mt-2 text-sm font-semibold ${r.ok ? "text-jade-700" : "text-coral-700"}`}>{r.message}</p>;
}

export function GrantAdminForm() {
  const [r, action] = useActionState(grantAdminByEmail, null);
  return (
    <form action={action} data-testid="grant-admin-form">
      <label htmlFor="grant-email" className="text-sm font-bold">Give admin access</label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input id="grant-email" name="email" type="email" required maxLength={254} placeholder="name@example.com" className="input max-w-sm py-1.5" autoComplete="off" />
        <ConfirmSubmit className="btn btn-primary btn-sm" confirm="Give this person full admin access? They will be able to manage users, courses and settings." testId="grant-admin-btn">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Grant admin
        </ConfirmSubmit>
      </div>
      <Msg r={r} />
    </form>
  );
}

export function RevokeAdminForm({ email, compact = false }: { email?: string; compact?: boolean }) {
  const [r, action] = useActionState(revokeAdminByEmail, null);
  return (
    <form action={action} data-testid="revoke-admin-form">
      {!compact && <label htmlFor="revoke-email" className="text-sm font-bold">Remove admin access (or cancel an invite)</label>}
      <div className={`${compact ? "" : "mt-1"} flex flex-wrap gap-2`}>
        {email ? <input type="hidden" name="email" value={email} /> : <input id="revoke-email" name="email" type="email" required maxLength={254} placeholder="name@example.com" className="input max-w-sm py-1.5" autoComplete="off" />}
        <ConfirmSubmit className="btn btn-ghost btn-sm" confirm={`Remove admin access${email ? ` from ${email}` : ""}?`}>
          <ShieldMinus className="h-4 w-4" aria-hidden /> {email ? (compact ? "Revoke" : "Remove admin") : "Remove admin"}
        </ConfirmSubmit>
      </div>
      <Msg r={r} />
    </form>
  );
}

/** One-click grant for a known account (student page). */
export function GrantAdminPrefilled({ email }: { email: string }) {
  const [r, action] = useActionState(grantAdminByEmail, null);
  return (
    <form action={action}>
      <input type="hidden" name="email" value={email} />
      <ConfirmSubmit className="btn btn-ghost btn-sm" confirm={`Give ${email} full admin access?`}>
        <ShieldCheck className="h-4 w-4" aria-hidden /> Make admin
      </ConfirmSubmit>
      <Msg r={r} />
    </form>
  );
}
