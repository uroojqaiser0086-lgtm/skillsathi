// Sathi, SkillSathi's original mascot: a round, friendly learning companion with a two-leaf sprout
// (growing skills). One SVG with poses for different moments, and course variants that add
// accessories and a course colour. Hand-drawn shapes only, no external assets.
import type { SVGProps } from "react";

export type SathiPose = "wave" | "explain" | "think" | "cheer" | "support" | "celebrate";
export type SathiCourse = "excel" | "canva" | "marketing" | "freelance" | null;

const COURSE_COLOR: Record<Exclude<SathiCourse, null>, { body: string; belly: string }> = {
  excel: { body: "#1f8a5b", belly: "#bfe8d0" },
  canva: { body: "#7c5ce0", belly: "#e2d9fb" },
  marketing: { body: "#e0663f", belly: "#fcd9c8" },
  freelance: { body: "#2f5fb3", belly: "#cfe0fa" },
};

/** Map a course slug (or lab name) to a Sathi variant. */
export function sathiFor(slugOrLab: string | null | undefined): SathiCourse {
  const s = (slugOrLab ?? "").toLowerCase();
  if (s.includes("excel")) return "excel";
  if (s.includes("canva") || s.includes("design")) return "canva";
  if (s.includes("social") || s.includes("market")) return "marketing";
  if (s.includes("freelanc")) return "freelance";
  return null;
}

export function Sathi({ pose = "wave", course = null, size = 96, title, ...rest }: { pose?: SathiPose; course?: SathiCourse; size?: number; title?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const c = course ? COURSE_COLOR[course] : { body: "var(--color-jade-600)", belly: "var(--sathi-belly, #d7efe6)" };
  const ink = "#1d2b2d";
  const arm = { stroke: c.body, strokeWidth: 9, strokeLinecap: "round" as const, fill: "none" };
  const label = title ?? "Sathi, your SkillSathi learning companion";
  const happy = pose === "cheer" || pose === "celebrate";
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={label} {...rest}>
      <title>{label}</title>
      {/* soft ground shadow */}
      <ellipse cx="60" cy="112" rx="30" ry="4" fill="#000" opacity="0.08" />

      {/* arms behind the body for some poses */}
      {pose === "wave" && <path d="M28 72 Q16 66 20 54" {...arm} />}
      {pose === "explain" && <path d="M28 74 Q20 80 22 88" {...arm} />}
      {pose === "think" && <path d="M28 74 Q20 82 24 90" {...arm} />}
      {(pose === "cheer" || pose === "celebrate") && <path d="M30 66 Q18 54 20 40" {...arm} />}

      {/* body */}
      <path d="M60 30 C86 30 98 50 98 72 C98 96 82 108 60 108 C38 108 22 96 22 72 C22 50 34 30 60 30 Z" fill={c.body} />
      <ellipse cx="60" cy="84" rx="25" ry="19" fill={c.belly} />
      {/* feet */}
      <ellipse cx="47" cy="108" rx="9" ry="4.5" fill={c.body} />
      <ellipse cx="73" cy="108" rx="9" ry="4.5" fill={c.body} />

      {/* sprout */}
      <path d="M60 31 C60 25 60 22 61 18" stroke="#3f7d4e" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M61 19 C52 12 44 14 42 20 C50 24 57 23 61 19 Z" fill="#7cc47f" />
      <path d="M61 19 C68 9 78 10 80 16 C73 22 66 22 61 19 Z" fill="#a6d98a" />

      {/* eyes */}
      {happy ? (
        <>
          <path d="M42 58 Q47 52 52 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M68 58 Q73 52 78 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <ellipse cx="47" cy="57" rx="7" ry="8" fill="#fff" />
          <ellipse cx="73" cy="57" rx="7" ry="8" fill="#fff" />
          <circle cx={pose === "think" ? 49 : 48} cy={pose === "think" ? 54 : 58} r="3.6" fill={ink} />
          <circle cx={pose === "think" ? 75 : 74} cy={pose === "think" ? 54 : 58} r="3.6" fill={ink} />
          <circle cx={pose === "think" ? 50 : 49} cy={pose === "think" ? 52.8 : 56.8} r="1.2" fill="#fff" />
          <circle cx={pose === "think" ? 76 : 75} cy={pose === "think" ? 52.8 : 56.8} r="1.2" fill="#fff" />
        </>
      )}
      {pose === "support" && (
        <>
          <path d="M40 47 Q46 45 51 48" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M69 48 Q74 45 80 47" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      )}
      {/* cheeks */}
      <ellipse cx="39" cy="68" rx="5" ry="3" fill="#ff8f8f" opacity="0.45" />
      <ellipse cx="81" cy="68" rx="5" ry="3" fill="#ff8f8f" opacity="0.45" />
      {/* mouth */}
      {happy ? (
        <path d="M50 67 Q60 80 70 67 Z" fill={ink} />
      ) : pose === "explain" ? (
        <ellipse cx="60" cy="70" rx="5" ry="4" fill={ink} />
      ) : pose === "think" ? (
        <path d="M54 71 Q60 69 66 71" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M52 68 Q60 76 68 68" stroke={ink} strokeWidth="3" strokeLinecap="round" fill="none" />
      )}

      {/* front arms */}
      {pose === "wave" && (
        <>
          <path d="M92 72 Q104 62 102 48" {...arm} />
          <path d="M100 40 l4 -4 M106 46 l5 -1 M96 36 l1 -5" stroke="#e7b75d" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {pose === "explain" && (
        <>
          <path d="M92 70 Q104 66 112 58" {...arm} />
          <circle cx="113" cy="56" r="2.5" fill="#e7b75d" />
        </>
      )}
      {pose === "think" && (
        <>
          <path d="M90 82 Q84 78 74 74" {...arm} />
          <circle cx="96" cy="36" r="3" fill="#cbd5e1" />
          <circle cx="104" cy="28" r="4" fill="#cbd5e1" />
          <circle cx="113" cy="18" r="5.5" fill="#cbd5e1" />
        </>
      )}
      {(pose === "cheer" || pose === "celebrate") && <path d="M90 66 Q102 54 100 40" {...arm} />}
      {pose === "cheer" && <path d="M14 34 l3 3 M18 28 l-1 4 M104 30 l4 -2 M108 38 l4 1" stroke="#e7b75d" strokeWidth="2.6" strokeLinecap="round" />}
      {pose === "support" && (
        <>
          <path d="M30 80 Q42 92 54 88" {...arm} />
          <path d="M90 80 Q78 92 66 88" {...arm} />
          <path d="M60 96 C52 90 50 84 55 82 C58 81 60 83 60 85 C60 83 62 81 65 82 C70 84 68 90 60 96 Z" fill="#ef6b6b" />
        </>
      )}
      {pose === "celebrate" && (
        <>
          {/* graduation cap */}
          <path d="M38 32 L60 24 L82 32 L60 40 Z" fill={ink} />
          <rect x="52" y="34" width="16" height="6" rx="1.5" fill={ink} />
          <path d="M82 32 L84 44" stroke="#e7b75d" strokeWidth="2" />
          <circle cx="84" cy="45" r="2.2" fill="#e7b75d" />
          {[["#e7b75d", 14, 24], ["#7cc47f", 104, 22], ["#ef6b6b", 22, 46], ["#8b7cf6", 108, 50], ["#5ab0e0", 12, 64]].map(([f, x, y], i) => (
            <rect key={i} x={x as number} y={y as number} width="5" height="5" rx="1" fill={f as string} transform={`rotate(${i * 25} ${x} ${y})`} />
          ))}
        </>
      )}

      {/* course accessories */}
      {course === "excel" && (
        <g transform="translate(70 84)">
          <rect x="0" y="0" width="24" height="18" rx="2.5" fill="#fff" stroke="#14623f" strokeWidth="1.6" />
          <path d="M0 6 H24 M0 12 H24 M8 0 V18 M16 0 V18" stroke="#14623f" strokeWidth="1" />
          <rect x="1" y="1" width="7" height="5" fill="#bfe8d0" />
        </g>
      )}
      {course === "marketing" && (
        <g transform="translate(78 78) rotate(-18)">
          <path d="M0 6 L14 0 V20 L0 14 Z" fill="#fff" stroke="#9c3a1d" strokeWidth="1.6" />
          <rect x="-5" y="6" width="6" height="8" rx="1.5" fill="#fbbf24" stroke="#9c3a1d" strokeWidth="1.4" />
          <path d="M18 4 l4 -3 M19 10 h5 M18 16 l4 3" stroke="#9c3a1d" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      {course === "freelance" && (
        <>
          <path d="M33 52 C33 30 87 30 87 52" stroke="#1d2b4f" strokeWidth="4" fill="none" />
          <rect x="27" y="48" width="9" height="14" rx="4" fill="#1d2b4f" />
          <rect x="84" y="48" width="9" height="14" rx="4" fill="#1d2b4f" />
          <g transform="translate(66 88)">
            <rect x="0" y="0" width="28" height="17" rx="2" fill="#dbe4f3" stroke="#1d2b4f" strokeWidth="1.6" />
            <rect x="-3" y="17" width="34" height="3" rx="1.5" fill="#1d2b4f" />
            <circle cx="14" cy="8.5" r="2.5" fill="#2f5fb3" />
          </g>
        </>
      )}
      {course === "canva" && (
        <>
          <path d="M36 38 C40 26 80 24 86 36 C78 34 46 34 36 38 Z" fill="#ef6b6b" />
          <circle cx="62" cy="27" r="2.5" fill="#ef6b6b" />
          <g transform="translate(72 86)">
            <path d="M12 0 C22 0 26 8 22 12 C19 15 16 11 13 14 C10 17 14 20 10 20 C2 20 0 12 2 7 C4 2 8 0 12 0 Z" fill="#fde7c8" stroke="#6b4f2a" strokeWidth="1.4" />
            <circle cx="8" cy="6" r="2" fill="#ef4444" />
            <circle cx="14" cy="5" r="2" fill="#3b82f6" />
            <circle cx="18" cy="9" r="2" fill="#22c55e" />
          </g>
        </>
      )}
    </svg>
  );
}
