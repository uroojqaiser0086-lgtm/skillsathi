import Link from "next/link";

export function Logo({ href = "/", light = false, compact = false }: { href?: string; light?: boolean; compact?: boolean }) {
  return (
    <Link href={href} className="focus-ring inline-flex items-center gap-2 rounded-lg" aria-label="SkillSathi home">
      <svg viewBox="0 0 64 64" className={`${compact ? "h-8 w-8" : "h-9 w-9"} shrink-0`} aria-hidden>
        <rect width="64" height="64" rx="16" fill={light ? "#ffffff" : "var(--color-jade-600)"} />
        <path
          d="M41 21.5c-2.3-2.4-5.6-3.8-9.3-3.8-6 0-10.2 3.3-10.2 8.1 0 4.6 3.5 6.6 9.4 7.9 4.4 1 6 1.8 6 3.6 0 1.9-2 3.2-5.2 3.2-3.4 0-6.2-1.4-8.3-3.8l-3.9 4.4c2.8 3 7.2 4.8 12 4.8 6.6 0 11.1-3.4 11.1-8.6 0-4.8-3.4-6.9-9.6-8.2-4.1-.9-5.7-1.6-5.7-3.3 0-1.6 1.7-2.7 4.2-2.7 2.6 0 4.8 1 6.6 2.8z"
          fill={light ? "var(--color-jade-600)" : "#ffffff"}
        />
        <circle cx="47" cy="17" r="5" fill="var(--color-gold-400)" />
      </svg>
      <span className={`font-display text-xl font-extrabold ${light ? "text-white" : "text-ink"} ${compact ? "hidden sm:inline" : ""}`}>
        Skill<span className={light ? "text-gold-300" : "text-jade-600"}>Sathi</span>
      </span>
    </Link>
  );
}
