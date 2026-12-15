import Link from "next/link";

/** Sathi's face as a small brand mark (same mascot as everywhere else in the app). */
export function SathiMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="16 8 88 104" className={`${className} shrink-0`} aria-hidden>
      <path d="M60 31 C60 25 60 22 61 18" stroke="#3f7d4e" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M61 19 C52 12 44 14 42 20 C50 24 57 23 61 19 Z" fill="#7cc47f" />
      <path d="M61 19 C68 9 78 10 80 16 C73 22 66 22 61 19 Z" fill="#a6d98a" />
      <path d="M60 30 C86 30 98 50 98 72 C98 96 82 108 60 108 C38 108 22 96 22 72 C22 50 34 30 60 30 Z" fill="var(--color-jade-500, #13897C)" />
      <ellipse cx="60" cy="84" rx="25" ry="19" fill="#F7F3EA" />
      <ellipse cx="47" cy="57" rx="7" ry="8" fill="#fff" />
      <ellipse cx="73" cy="57" rx="7" ry="8" fill="#fff" />
      <circle cx="48" cy="58" r="3.6" fill="#1d2b2d" />
      <circle cx="74" cy="58" r="3.6" fill="#1d2b2d" />
      <circle cx="49" cy="56.8" r="1.2" fill="#fff" />
      <circle cx="75" cy="56.8" r="1.2" fill="#fff" />
      <ellipse cx="39" cy="68" rx="5" ry="3" fill="#ff8f8f" opacity="0.45" />
      <ellipse cx="81" cy="68" rx="5" ry="3" fill="#ff8f8f" opacity="0.45" />
      <path d="M52 68 Q60 76 68 68" stroke="#1d2b2d" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ href = "/", light = false, compact = false }: { href?: string; light?: boolean; compact?: boolean }) {
  return (
    <Link href={href} className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-lg" aria-label="SkillSathi home">
      <SathiMark className={compact ? "h-8 w-8" : "h-9 w-9"} />
      <span className={`font-display text-xl font-extrabold tracking-[-0.03em] ${light ? "text-white" : "text-ink"} ${compact ? "hidden sm:inline" : ""}`}>
        Skill<span className={light ? "text-gold-300" : "text-jade-600"}>Sathi</span>
      </span>
    </Link>
  );
}
