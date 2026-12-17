"use client";
// Small client pieces for the admin console: a submit button that asks for confirmation,
// and the Admin Preview Mode switch.
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import { useApp } from "../AppProvider";

export function ConfirmSubmit({ children, confirm, className = "btn btn-ghost btn-sm", testId, name, value }: { children: React.ReactNode; confirm?: string; className?: string; testId?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={className} data-testid={testId} onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function PreviewSwitch() {
  const { adminPreview, setAdminPreview } = useApp();
  return (
    <div className="space-y-3">
      <p className="text-sm">Status: <b>{adminPreview ? "Admin Preview is ON" : "Learner experience (preview off)"}</b></p>
      <div className="flex flex-wrap gap-2">
        <button className={`btn ${adminPreview ? "btn-ghost" : "btn-gold"}`} onClick={() => setAdminPreview(!adminPreview)} data-testid="admin-preview-switch">
          {adminPreview ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />} {adminPreview ? "Turn preview off (see what learners see)" : "Turn preview on (unlock everything)"}
        </button>
        <Link href="/dashboard" className="btn btn-ghost">Open the learner home</Link>
      </div>
    </div>
  );
}
