// Small presentational components: progress bar, ring, stat card, verdict badge.
import { Sathi, type SathiCourse, type SathiPose } from "./brand/Sathi";
import type { ReactNode } from "react";
import type { Verdict } from "@/lib/types";

export function ProgressBar({ value, tone = "jade", label }: { value: number; tone?: "jade" | "gold"; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="ss-bar !h-2 w-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
      <span style={{ width: `${v}%`, ...(tone === "gold" ? { background: "var(--color-gold-400)" } : {}) }} />
    </div>
  );
}

export function ProgressRing({ value, size = 96, stroke = 10, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(122 85 8 / 0.13)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--cc, var(--color-gold-400))"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.7,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function StatCard({ icon, label, value, tone = "jade", testId }: { icon: ReactNode; label: string; value: ReactNode; tone?: "jade" | "gold" | "coral"; testId?: string }) {
  const tones = { jade: "bg-jade-100 text-jade-700", gold: "bg-gold-100 text-gold-700", coral: "bg-coral-100 text-coral-700" };
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] [&>svg]:h-6 [&>svg]:w-6 ${tones[tone]}`}>{icon}</span>
      <div>
        <p className="font-mono text-2xl font-bold leading-none tracking-tight" data-testid={testId}>
          {value}
        </p>
        <p className="mt-1 text-sm font-semibold text-muted">{label}</p>
      </div>
    </div>
  );
}

export const VERDICT_STYLE: Record<Verdict, { box: string; text: string; chip: string }> = {
  correct: { box: "border-jade-300 bg-jade-50", text: "text-jade-700", chip: "bg-jade-100 text-jade-700" },
  partly: { box: "border-gold-300 bg-gold-50", text: "text-gold-700", chip: "bg-gold-100 text-gold-700" },
  incorrect: { box: "border-coral-100 bg-coral-50", text: "text-coral-700", chip: "bg-coral-100 text-coral-700" },
  unsure: { box: "border-iris-100 bg-iris-50", text: "text-iris-700", chip: "bg-iris-100 text-iris-700" },
};

/** Page header used across the app: an icon tile, the title, a one-line description and an optional mascot. */
export function PageTitle({ children, sub, icon, mascot, course = null }: { children: ReactNode; sub?: ReactNode; icon?: ReactNode; mascot?: SathiPose; course?: SathiCourse }) {
  const cid = course === "canva" ? "design" : course === "marketing" ? "social" : course === "freelance" ? "free" : course === "excel" ? "excel" : undefined;
  return (
    <header className="ss-pagehead" data-course={cid}>
      {icon && <span className="ic" aria-hidden>{icon}</span>}
      <div className="min-w-0 flex-1">
        <h1>{children}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-muted">{sub}</p>}
      </div>
      {mascot && <Sathi pose={mascot} course={course} size={84} className="hidden shrink-0 sm:block" aria-hidden title="" />}
    </header>
  );
}
