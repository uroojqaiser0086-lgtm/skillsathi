// Tasteful floating decoration: a few stars, sparkles, small clouds and course or achievement
// symbols drifting gently. Pure CSS (transform/opacity only), no JavaScript loop.
// Rules it keeps: it sits inside its parent (which must be `relative isolate overflow-hidden`;
// the layer is z-index -1, so it paints above the parent's background and under its content), never
// takes clicks (pointer-events: none), stays behind content, never widens the page, hides on
// small screens when `quietOnMobile`, and stops moving when motion is reduced (html[data-rm]).
import type { CourseId } from "./course";

type Kind = "star" | "sparkle" | "cloud" | "trophy" | "spark" | CourseId;

const SVG: Record<Kind, string> = {
  star: '<path d="M12 2.5l2.7 6 6.5.6-4.9 4.3 1.5 6.4L12 16.5 6.2 19.8l1.5-6.4L2.8 9.1l6.5-.6z" fill="currentColor"/>',
  sparkle: '<path d="M12 2c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z" fill="currentColor"/>',
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.4 4.4 0 0 0 7 18z" fill="currentColor"/>',
  trophy: '<path d="M7 4h10v3a5 5 0 0 1-10 0zM5 5H3v1a4 4 0 0 0 4 4M19 5h2v1a4 4 0 0 1-4 4M12 12v4M8 20h8M9 16h6v4H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  spark: '<circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  excel: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 9h18M3 15h18M9 3v18" stroke="currentColor" stroke-width="1.6"/>',
  design: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="1.6" fill="currentColor"/><circle cx="12.5" cy="7.5" r="1.6" fill="currentColor"/><circle cx="16" cy="10.5" r="1.6" fill="currentColor"/>',
  social: '<path d="M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.7-7 10-7 10z" fill="currentColor"/>',
  free: '<rect x="3" y="7" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 7V5h6v2" fill="none" stroke="currentColor" stroke-width="1.8"/>',
};

// Fixed positions (percent of the parent) so server and browser render the same thing.
const SPOTS: { x: number; y: number; s: number; d: number; dur: number }[] = [
  { x: 4, y: 14, s: 18, d: 0, dur: 7 },
  { x: 92, y: 10, s: 14, d: 1.2, dur: 8 },
  { x: 86, y: 70, s: 22, d: 0.6, dur: 9 },
  { x: 8, y: 78, s: 12, d: 2, dur: 6.5 },
  { x: 48, y: 6, s: 10, d: 1.6, dur: 7.5 },
  { x: 70, y: 88, s: 14, d: 0.3, dur: 8.5 },
  { x: 24, y: 92, s: 10, d: 2.4, dur: 7 },
  { x: 97, y: 42, s: 12, d: 1, dur: 6 },
];

const SETS: Record<string, Kind[]> = {
  sky: ["star", "sparkle", "cloud", "spark", "sparkle", "star", "cloud", "spark"],
  achievement: ["trophy", "star", "sparkle", "spark", "star", "sparkle", "trophy", "spark"],
};

export function FloatingDecor({
  variant = "sky",
  course,
  count = 6,
  tone = "text-gold-400",
  quietOnMobile = true,
  className = "",
}: {
  variant?: "sky" | "achievement" | "course";
  course?: CourseId | null;
  count?: number;
  tone?: string;
  quietOnMobile?: boolean;
  className?: string;
}) {
  const kinds: Kind[] =
    variant === "course" && course ? [course, "sparkle", "star", course, "spark", "cloud", course, "sparkle"] : SETS[variant === "course" ? "sky" : variant];
  return (
    <div aria-hidden className={`ss-decor pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {SPOTS.slice(0, Math.min(count, SPOTS.length)).map((sp, i) => {
        const k = kinds[i % kinds.length];
        return (
          <span
            key={i}
            className={`ss-decor-i ${tone} ${quietOnMobile && i >= 3 ? "max-sm:hidden" : ""} ${k === "cloud" ? "opacity-40" : "opacity-60"}`}
            style={{ left: `${sp.x}%`, top: `${sp.y}%`, width: k === "cloud" ? sp.s * 2 : sp.s, height: k === "cloud" ? sp.s * 2 : sp.s, animationDelay: `${sp.d}s`, animationDuration: `${sp.dur}s` }}
          >
            <svg viewBox="0 0 24 24" width="100%" height="100%" dangerouslySetInnerHTML={{ __html: SVG[k] }} />
          </span>
        );
      })}
    </div>
  );
}
