"use client";
// Small building blocks for the Ads Manager simulation screens.
import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import type { Bi } from "@content/lab";
import type { Issue } from "@/lib/lab/fbConfig";
import { useApp } from "../../AppProvider";

/** A white Ads Manager-style section card. */
export function Panel({ title, help, children, id }: { title: string; help?: string; children: ReactNode; id?: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby={id}>
      <h3 id={id} className="text-base font-extrabold text-slate-900">
        {title}
      </h3>
      {help && <p className="mt-0.5 text-sm text-slate-500">{help}</p>}
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children, htmlFor, counter }: { label: string; hint?: string; children: ReactNode; htmlFor?: string; counter?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-bold text-slate-800">
          {label}
        </label>
        {counter && <span className="text-xs text-slate-500">{counter}</span>}
      </div>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export const fbInput =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#1b74e4] focus:ring-2 focus:ring-[#1b74e4]/25";

export function Chip({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      data-testid={testId}
      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
        on ? "border-[#1b74e4] bg-[#e7f0fd] text-[#0b5cd5]" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
      }`}
    >
      {children}
    </button>
  );
}

export function Tip({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  const Icon = tone === "warn" ? AlertTriangle : Info;
  return (
    <p className={`flex items-start gap-2 rounded-lg p-3 text-sm ${tone === "warn" ? "bg-amber-50 text-amber-900" : "bg-[#eef4fd] text-slate-700"}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone === "warn" ? "text-amber-600" : "text-[#1b74e4]"}`} aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function IssueList({ issues, fields, level }: { issues: Issue[]; fields?: string[]; level?: Issue["level"] }) {
  const { p } = useApp();
  const list = issues.filter((i) => (!fields || fields.includes(i.field)) && (!level || i.level === level));
  if (!list.length) return null;
  return (
    <ul className="space-y-1">
      {list.map((i, k) => (
        <li key={k} className={`flex items-start gap-2 text-sm font-semibold ${i.severity === "error" ? "text-red-700" : "text-amber-800"}`}>
          {i.severity === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
          {p(i.message)}
        </li>
      ))}
    </ul>
  );
}

export function Explain({ q, a }: { q: Bi; a: Bi }) {
  const { p } = useApp();
  return (
    <details className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <summary className="cursor-pointer font-bold text-slate-800">{p(q)}</summary>
      <p className="mt-2 text-slate-600">{p(a)}</p>
    </details>
  );
}
