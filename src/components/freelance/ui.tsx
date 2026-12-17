"use client";
// Freelancing Lab design kit: a clean, professional marketplace look (white surfaces, slate
// text, SkillSathi jade as the accent), shared by every Lab page for one consistent language.
import { Portal } from "../ds/Portal";
import { Sathi } from "../brand/Sathi";
import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, Lightbulb, Loader2, Star, X, Zap } from "lucide-react";
import { AVATARS, type Bi } from "@content/freelance";
import type { FlAvatarChoice } from "@/lib/freelance/model";
import type { Tip } from "@/lib/freelance/profileCheck";
import { useApp } from "../AppProvider";
import { useFreelance } from "./FreelanceProvider";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------------------------------------------------------------- buttons
type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";
const VARIANT: Record<Variant, string> = {
  primary: "bg-jade-600 text-white hover:bg-jade-700 shadow-sm",
  secondary: "border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50",
  ghost: "text-slate-700 hover:bg-slate-100",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  dark: "bg-slate-900 text-white hover:bg-slate-800",
};
const SIZE = { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };
export function btn(variant: Variant = "primary", size: keyof typeof SIZE = "md", extra = "") {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT[variant],
    SIZE[size],
    extra,
  );
}
export function Button({ variant = "primary", size = "md", busy, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} className={btn(variant, size, className)}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
export function LinkButton({ href, variant = "primary", size = "md", className, children, ...rest }: { href: string; variant?: Variant; size?: keyof typeof SIZE; className?: string; children: ReactNode; "data-testid"?: string }) {
  return (
    <Link href={href} className={btn(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

// ---------------------------------------------------------------- surfaces
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode; "data-testid"?: string }) {
  return (
    <section className={cx("rounded-xl border border-slate-200 bg-white", className)} {...rest}>
      {children}
    </section>
  );
}
export function CardHeader({ title, action, sub }: { title: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export function Pill({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "jade" | "gold" | "red" | "iris" | "dark"; className?: string }) {
  const t = {
    slate: "bg-slate-100 text-slate-700",
    jade: "bg-jade-50 text-jade-700 ring-1 ring-jade-200",
    gold: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    red: "bg-red-50 text-red-700 ring-1 ring-red-200",
    iris: "bg-iris-50 text-iris-700 ring-1 ring-iris-100",
    dark: "bg-slate-900 text-white",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", t, className)}>{children}</span>;
}
export function SkillChip({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  const cls = cx("inline-flex items-center rounded-full px-3 py-1 text-[13px] font-medium transition", active ? "bg-jade-600 text-white" : "bg-slate-100 text-slate-700", onClick && !active && "hover:bg-slate-200");
  return onClick ? (
    <button type="button" onClick={onClick} className={cls} aria-pressed={active}>
      {children}
    </button>
  ) : (
    <span className={cls}>{children}</span>
  );
}
export function SimBadge({ className }: { className?: string }) {
  const { p } = useApp();
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900", className)} title={p({ en: "Fictional, for practice", ur: "Farzi, practice ke liye" })}>
      {p({ en: "Simulated", ur: "Simulated" })}
    </span>
  );
}

// ---------------------------------------------------------------- stars, avatar, flag
export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center", className)} aria-label={`${value.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-slate-300" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} aria-hidden />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-amber-400" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} aria-hidden />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function AvatarArt({ id, size = 48 }: { id: string; size?: number }) {
  const a = AVATARS.find((x) => x.id === id) ?? AVATARS[0];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="block">
      <rect width="64" height="64" fill={a.bg} />
      {a.style === "hijab" ? (
        <>
          <path d="M14 64c0-14 8-24 18-24s18 10 18 24z" fill={a.shirt} />
          <path d="M17 34c0-12 7-20 15-20s15 8 15 20c0 6-3 10-6 12H23c-3-2-6-6-6-12z" fill={a.hair} />
          <ellipse cx="32" cy="31" rx="9" ry="10.5" fill={a.skin} />
        </>
      ) : (
        <>
          <path d="M12 64c0-13 9-21 20-21s20 8 20 21z" fill={a.shirt} />
          <rect x="28" y="38" width="8" height="7" rx="3" fill={a.skin} />
          {a.style === "long" && <path d="M19 30c0-11 6-17 13-17s13 6 13 17v14H19z" fill={a.hair} />}
          <ellipse cx="32" cy="29" rx="10" ry="11.5" fill={a.skin} />
          {a.style === "short" && <path d="M21.5 27c0-8 4.5-12.5 10.5-12.5S42.5 19 42.5 27c-2-4-5.5-6-10.5-6s-8.5 2-10.5 6z" fill={a.hair} />}
          {a.style === "long" && <path d="M21.5 27c1-8 5-12 10.5-12s9.5 4 10.5 12c-3-3-6-5-10.5-5S24.5 24 21.5 27z" fill={a.hair} />}
          {a.style === "curly" && (
            <g fill={a.hair}>
              {[22, 26, 30, 34, 38, 42].map((x, i) => (
                <circle key={i} cx={x} cy={i % 2 ? 17 : 19} r="4.2" />
              ))}
              <circle cx="21" cy="24" r="3.5" />
              <circle cx="43" cy="24" r="3.5" />
            </g>
          )}
          {a.style === "cap" && (
            <>
              <path d="M21 25c0-7 5-11 11-11s11 4 11 11z" fill={a.hair} />
              <rect x="30" y="23" width="17" height="3.5" rx="1.75" fill={a.hair} />
            </>
          )}
          {a.style === "bun" && (
            <>
              <circle cx="32" cy="12.5" r="5" fill={a.hair} />
              <path d="M21.5 27c0-8 4.5-12 10.5-12s10.5 4 10.5 12c-2.5-3.5-6-5.5-10.5-5.5s-8 2-10.5 5.5z" fill={a.hair} />
            </>
          )}
        </>
      )}
      <circle cx="28.2" cy="30.5" r="1.2" fill="#1f2937" />
      <circle cx="35.8" cy="30.5" r="1.2" fill="#1f2937" />
      <path d="M28.5 35.5c2 1.6 5 1.6 7 0" stroke="#1f2937" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Avatar({ choice, name, size = 48, online, className }: { choice: FlAvatarChoice | null | undefined; name: string; size?: number; online?: boolean; className?: string }) {
  return (
    <span className={cx("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <span className="block h-full w-full overflow-hidden rounded-full ring-1 ring-black/5">
        {choice?.kind === "avatar" ? (
          <AvatarArt id={choice.id} size={size} />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-bold text-white" style={{ background: choice?.kind === "initials" ? choice.color : "#0a8458", fontSize: size * 0.38 }}>
            {initials(name)}
          </span>
        )}
      </span>
      {online && <span className="absolute bottom-0 right-0 h-[28%] w-[28%] rounded-full border-2 border-white bg-jade-500" aria-hidden />}
    </span>
  );
}

export function CountryTag({ code, label }: { code: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="rounded-sm bg-slate-800 px-1 text-[9px] font-bold leading-[14px] text-white">{code}</span>
      {label}
    </span>
  );
}

// ---------------------------------------------------------------- forms
export function Field({ label, hint, error, count, max, children, htmlFor, optional }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; count?: number; max?: number; children: ReactNode; htmlFor?: string; optional?: boolean }) {
  const { p } = useApp();
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-slate-800">
          {label} {optional && <span className="font-normal text-slate-400">({p({ en: "optional", ur: "ikhtiyari" })})</span>}
        </label>
        {max !== undefined && count !== undefined && <span className={cx("text-xs tabular-nums", count > max ? "text-red-600" : "text-slate-400")}>{count.toLocaleString()} / {max.toLocaleString()}</span>}
      </div>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-red-600" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </div>
  );
}
export const inputCls = (err?: boolean) =>
  cx(
    "w-full rounded-lg border bg-white px-3 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-jade-500 focus:ring-2 focus:ring-jade-500/20",
    err ? "border-red-400" : "border-slate-300",
  );

// ---------------------------------------------------------------- modal
export function Modal({ open, onClose, title, children, footer, wide, testId }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; testId?: string }) {
  const body = useRef<HTMLDivElement>(null);
  // Runs once per opening. Parents pass a new onClose on every render; reacting to that moved the
  // cursor out of the text box on each key press.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The dialog is drawn a moment after it opens (Portal), so focus its first field then.
    const t = setTimeout(() => body.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus({ preventScroll: true }), 30);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <Portal>
    <div className="fixed inset-0 z-[72] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} data-testid={testId}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div className={cx("relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl", wide ? "sm:max-w-3xl" : "sm:max-w-xl")}>
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>
        <div ref={body} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-6 py-4">{footer}</footer>}
      </div>
    </div>
    </Portal>
  );
}

// ---------------------------------------------------------------- feedback bits
export function TipList({ tips, empty, testId }: { tips: Pick<Tip, "kind" | "text">[]; empty?: Bi; testId?: string }) {
  const { p } = useApp();
  if (!tips.length) return empty ? <p className="text-sm text-slate-500">{p(empty)}</p> : null;
  return (
    <ul className="space-y-2.5" data-testid={testId}>
      {tips.map((t, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
          {t.kind === "good" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-label="Good" />
          ) : t.kind === "fix" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-label={p({ en: "Improve", ur: "Behtar karein" })} />
          ) : (
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-iris-500" aria-label="Idea" />
          )}
          <span>{p(t.text)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ScoreBar({ value, className }: { value: number; className?: string }) {
  const tone = value >= 75 ? "bg-jade-500" : value >= 50 ? "bg-amber-400" : "bg-red-400";
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full transition-all duration-500", tone)} style={{ width: `${Math.max(2, value)}%` }} />
    </div>
  );
}

export function ScoreRing({ value, size = 72, label }: { value: number; size?: number; label?: string }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 75 ? "#12a06c" : value >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e2e8f0" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (value / 100) * c} style={{ transition: "stroke-dashoffset 600ms ease" }} />
      </svg>
      <span className="absolute text-center">
        <span className="block text-lg font-extrabold leading-none text-slate-900">{value}</span>
        {label && <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>}
      </span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-lg bg-slate-200/70", className)} aria-hidden />;
}

export function PageLoading() {
  const { p } = useApp();
  return (
    <div className="space-y-4" aria-live="polite" aria-label={p({ en: "Loading", ur: "Load ho raha hai" })}>
      <Skeleton className="h-10 w-1/3" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48 lg:col-span-2" />
        <Skeleton className="h-48" />
      </div>
      <Skeleton className="h-32" />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { p } = useApp();
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
      <p className="font-semibold">{p({ en: "Something went wrong", ur: "Kuch ghalat ho gaya" })}</p>
      <p className="mt-1">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          {p({ en: "Try again", ur: "Dobara koshish" })}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <span className="relative inline-flex">
        <Sathi pose="think" course="freelance" size={72} aria-hidden title="" />
        <span className="absolute -bottom-1 -right-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-jade-50 text-jade-600 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      </span>
      <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
      {body && <p className="mt-1 max-w-md text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Toaster() {
  const { toasts } = useFreelance();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[90] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            "pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg",
            t.kind === "error" ? "bg-red-600 text-white" : t.kind === "xp" ? "bg-slate-900 text-amber-300" : "bg-slate-900 text-white",
          )}
          data-testid={`toast-${t.kind}`}
        >
          {t.kind === "xp" ? <Zap className="h-4 w-4" aria-hidden /> : t.kind === "error" ? <AlertCircle className="h-4 w-4" aria-hidden /> : t.kind === "success" ? <CheckCircle2 className="h-4 w-4 text-jade-300" aria-hidden /> : <Info className="h-4 w-4" aria-hidden />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- time and money
export function hoursAgo(h: number, p: (b: Bi) => string) {
  if (h < 1) return p({ en: "Just now", ur: "Abhi abhi" });
  if (h < 24) return p({ en: `${h} hour${h === 1 ? "" : "s"} ago`, ur: `${h} ghante pehle` });
  const d = Math.floor(h / 24);
  return p({ en: `${d} day${d === 1 ? "" : "s"} ago`, ur: `${d} din pehle` });
}
export function since(iso: string, now: number, p: (b: Bi) => string) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return p({ en: "just now", ur: "abhi abhi" });
  if (m < 60) return p({ en: `${m} min ago`, ur: `${m} minute pehle` });
  return hoursAgo(Math.round(m / 60), p).toLowerCase();
}
export const usd = (n: number) => `$${n.toLocaleString("en-US", Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const money = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K+` : `$${n}`);
