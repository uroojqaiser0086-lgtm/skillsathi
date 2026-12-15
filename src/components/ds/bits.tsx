// Small shared redesign components: course icon tile, level pill, logo medallion, platform
// badges, mini logos, the Simulation badge and a slim progress bar. Presentation only.
import type { ReactNode } from "react";
import { Ic } from "./Icon";
import { COURSE_ICON, COURSE_LOGOS, LOGO_NAME, logoSrc, type CourseId, type LogoKey } from "./course";

export function CourseTile({ id, size = 40, className = "" }: { id: CourseId; size?: number; className?: string }) {
  return (
    <span className={`ss-cico ${className}`} data-course={id} style={{ ["--z" as string]: `${size}px` }} aria-hidden>
      <Ic name={COURSE_ICON[id]} />
    </span>
  );
}

/** Course icon tile with the course's official platform logos tucked in the corner. */
export function CourseTileWithLogos({ id, size = 44 }: { id: CourseId; size?: number }) {
  const logos = COURSE_LOGOS[id];
  return (
    <span className="ss-icostack" style={{ width: size, height: size }}>
      <CourseTile id={id} size={size} />
      {logos.length > 0 && (
        <span className="mini">
          {logos.map((k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={logoSrc(k)} alt={LOGO_NAME[k]} />
          ))}
        </span>
      )}
    </span>
  );
}

export type LevelKey = "beg" | "int" | "adv";
export function levelKey(l: string): LevelKey {
  const s = l.toLowerCase();
  return s.startsWith("adv") ? "adv" : s.startsWith("int") ? "int" : "beg";
}
/** Level pill: colour AND a bar count (1, 2 or 3), so colour is never the only signal. */
export function LevelPill({ level, children }: { level: LevelKey | string; children: ReactNode }) {
  return (
    <span className={`ss-lvl ${levelKey(level)}`}>
      <i aria-hidden>
        <b />
        <b />
        <b />
      </i>
      {children}
    </span>
  );
}

/** An official platform logo in a cream medallion. The logo itself is never altered. */
export function LogoOrb({ k, size = 56, float = false, delay = false, className = "" }: { k: LogoKey; size?: number; float?: boolean; delay?: boolean; className?: string }) {
  return (
    <span className={`logo-orb ${float ? "float" : ""} ${delay ? "d1" : ""} ${className}`} style={{ ["--z" as string]: `${size}px` }} title={LOGO_NAME[k]}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoSrc(k)} alt={`${LOGO_NAME[k]} logo`} draggable={false} />
    </span>
  );
}

/** Platform badges for a course: the real logos (or a neutral badge for Excel) plus a label. */
export function PlatformBadges({ id, label, size = 22 }: { id: CourseId; label?: ReactNode; size?: number }) {
  const logos = COURSE_LOGOS[id];
  return (
    <span className="ss-brand" style={{ ["--s" as string]: `${size}px` }}>
      {logos.length ? (
        logos.map((k) => (
          <i key={k} className="bm" title={LOGO_NAME[k]}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc(k)} alt={LOGO_NAME[k]} />
          </i>
        ))
      ) : (
        <i className="bm gen" title="Microsoft Excel">
          <Ic name="sheet" />
        </i>
      )}
      {label && <span>{label}</span>}
    </span>
  );
}

export function MiniLogos({ keys, size = 18 }: { keys: LogoKey[]; size?: number }) {
  return (
    <>
      {keys.map((k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={k} src={logoSrc(k)} alt={LOGO_NAME[k]} width={size} height={size} className="inline-block shrink-0 object-contain align-middle" />
      ))}
    </>
  );
}

export function SimBadge({ children }: { children?: ReactNode }) {
  return <span className="ss-sim">{children ?? "Simulation"}</span>;
}

export function SlimBar({ value, label, className = "" }: { value: number; label?: string; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`ss-bar ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}
