// Friendly empty states: Sathi the mascot on a soft backdrop, a short title, one line and an action.
// Theme-aware (uses CSS variables), so it reads in light and dark mode.
import type { ReactNode } from "react";
import { Sathi, type SathiCourse, type SathiPose } from "./Sathi";

export function EmptyIllustration({ title, body, action, pose = "wave", course = null, compact = false, testId }: { title: ReactNode; body?: ReactNode; action?: ReactNode; pose?: SathiPose; course?: SathiCourse; compact?: boolean; testId?: string }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "py-4" : "py-8"}`} data-testid={testId}>
      <div className="relative">
        <svg width={compact ? 110 : 150} height={compact ? 70 : 96} viewBox="0 0 150 96" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden>
          <ellipse cx="75" cy="58" rx="70" ry="34" fill="var(--color-jade-100)" opacity="0.8" />
          <circle cx="18" cy="22" r="4" fill="var(--color-gold-300)" />
          <circle cx="132" cy="18" r="3" fill="var(--color-iris-200, #c7c2f5)" />
          <path d="M124 70 l4 -8 l4 8 l-8 -5 h8 z" fill="var(--color-gold-300)" />
        </svg>
        <Sathi pose={pose} course={course} size={compact ? 64 : 92} className="relative" aria-hidden title="" />
      </div>
      <h3 className={`mt-3 font-extrabold ${compact ? "text-base" : "text-lg"}`}>{title}</h3>
      {body && <p className="mt-1 max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
