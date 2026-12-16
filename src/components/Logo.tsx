import Link from "next/link";
import { Sathi } from "./brand/Sathi";

/** Sathi as a small brand mark: the prototype's sathiSVG() "mark" version (no arms, feet or outfit). */
export function SathiMark({ className = "h-8 w-8" }: { className?: string }) {
  return <Sathi mark title="" aria-hidden className={`${className} shrink-0`} width={undefined} height={undefined} />;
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
