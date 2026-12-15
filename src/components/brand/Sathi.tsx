// Sathi, SkillSathi's original mascot: a round, friendly learning companion with a two-leaf sprout
// (growing skills). One SVG with poses for different moments. Course outfits (redesign) only add
// accessories: the body, face and colours never change between courses. The Social Media and
// Freelancing outfits show the official Instagram and Upwork logos on their props, unaltered.
import type { SVGProps } from "react";

export type SathiPose = "wave" | "explain" | "think" | "cheer" | "support" | "celebrate";
export type SathiCourse = "excel" | "canva" | "marketing" | "freelance" | null;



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
  const c = { body: "var(--color-jade-500, #13897C)", belly: "var(--sathi-belly, #F7F3EA)" };
  const ink = "#1d2b2d";
  const arm = { stroke: c.body, strokeWidth: 9, strokeLinecap: "round" as const, fill: "none" };
  const label = title ?? "Sathi, your SkillSathi learning companion";
  const happy = pose === "cheer" || pose === "celebrate";
  return (
    <svg viewBox={course ? "-24 -14 168 142" : "0 0 120 120"} width={size} height={size} role="img" aria-label={label} {...rest}>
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
      <ellipse cx="47" cy="108" rx="9" ry="4.5" fill="var(--color-jade-700, #0E5C55)" />
      <ellipse cx="73" cy="108" rx="9" ry="4.5" fill="var(--color-jade-700, #0E5C55)" />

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

      {/* course outfits: accessories only */}
      {course && <Outfit course={course} />}
    </svg>
  );
}

const INK = "#23292A";
/** Course outfits, as in the design prototype: Excel glasses + calculator + formula and chart
 *  cards; Canva beret + palette + brush + swatches; Social Media phone (Instagram logo) + like,
 *  comment and "3 likes" bubbles; Freelancing briefcase + laptop (Upwork logo) + client card. */
function Outfit({ course }: { course: Exclude<SathiCourse, null> }) {
  if (course === "excel")
    return (
      <g>
        <g fill="none" stroke={INK} strokeWidth="2.4">
          <circle cx="47" cy="57" r="10" />
          <circle cx="73" cy="57" r="10" />
          <path d="M57 55q3-3 6 0" />
        </g>
        <g transform="rotate(-10 8 92)">
          <rect x="-4" y="78" width="22" height="30" rx="4" fill="#1E6B3F" />
          <rect x="-1" y="81" width="16" height="7" rx="1.5" fill="#DAF0E2" />
          {[0, 1, 2].map((r) => [0, 1, 2].map((col) => <rect key={`${r}${col}`} x={-1 + col * 6} y={91 + r * 5.5} width="4" height="3.5" rx="1" fill={r === 2 && col === 2 ? "#E8AE2E" : "#F7F3EA"} />))}
        </g>
        <g>
          <rect x="92" y="-6" width="46" height="18" rx="5" fill="#fff" stroke="#2B9A57" strokeWidth="1.6" />
          <text x="97" y="7" style={{ font: "600 8.5px var(--font-mono, monospace)" }} fill="#2B9A57">=SUMIF</text>
        </g>
        <g>
          <rect x="-18" y="16" width="26" height="22" rx="4" fill="#fff" stroke="#2B9A57" strokeWidth="1.2" />
          <rect x="-14" y="28" width="5" height="6" fill="#B6E0C4" />
          <rect x="-7.5" y="24" width="5" height="10" fill="#7FC79A" />
          <rect x="-1" y="20" width="5" height="14" fill="#2B9A57" />
        </g>
      </g>
    );
  if (course === "canva")
    return (
      <g>
        <path d="M34 38q18-14 38-4q-4 8-18 9q-14 1-20-5z" fill="#7653EE" />
        <circle cx="55" cy="33" r="2.4" fill="#5B3ED0" />
        <g transform="rotate(-18 8 94)">
          <ellipse cx="8" cy="94" rx="15" ry="11" fill="#E9CFA3" />
          <circle cx="1" cy="98" r="2.6" fill="#C9A878" />
          <circle cx="4" cy="88" r="3" fill="#7653EE" />
          <circle cx="12" cy="88" r="3" fill="#E8AE2E" />
          <circle cx="17" cy="95" r="3" fill="#EE6346" />
          <circle cx="12" cy="100" r="2.6" fill="#13897C" />
        </g>
        <path d="M108 54l14-20" stroke="#7A4B2A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M121 36l5-8 1 9z" fill="#7653EE" />
        <rect x="-12" y="8" width="12" height="12" rx="3" fill="#7653EE" transform="rotate(-14 -6 14)" />
        <rect x="2" y="-2" width="11" height="11" rx="3" fill="#E8AE2E" transform="rotate(10 7 3)" />
        <rect x="112" y="4" width="12" height="12" rx="3" fill="#EE6346" transform="rotate(12 118 10)" />
      </g>
    );
  if (course === "marketing")
    return (
      <g>
        <g transform="rotate(-12 8 92)">
          <rect x="-1" y="74" width="20" height="34" rx="4" fill="#1C1C1C" />
          <rect x="1.5" y="78" width="15" height="26" rx="2" fill="#fff" />
          <image href="/brand/instagram.png" x="3" y="84" width="12" height="12" preserveAspectRatio="xMidYMid meet" />
        </g>
        <g>
          <circle cx="116" cy="10" r="11" fill="#EE6346" />
          <path d="M110 19l-3 6 8-4z" fill="#EE6346" />
          <path d="M116 15c-7-5-6-10-3-10 2 0 3 2 3 2s1-2 3-2c3 0 4 5-3 10z" fill="#fff" />
        </g>
        <g>
          <rect x="-20" y="12" width="26" height="16" rx="7" fill="#fff" stroke={INK} strokeWidth="1.2" />
          <path d="M-13 28l-2 5 6-5z" fill="#fff" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="-13" cy="20" r="1.6" fill={INK} />
          <circle cx="-7" cy="20" r="1.6" fill={INK} />
          <circle cx="-1" cy="20" r="1.6" fill={INK} />
        </g>
        <g>
          <rect x="108" y="30" width="30" height="13" rx="6.5" fill={INK} />
          <circle cx="114.5" cy="36.5" r="4.5" fill="#E8AE2E" />
          <text x="112.6" y="39.3" style={{ font: "800 7px var(--font-sans, sans-serif)" }} fill={INK}>3</text>
          <text x="121" y="39.3" style={{ font: "700 6.5px var(--font-sans, sans-serif)" }} fill="#fff">likes</text>
        </g>
      </g>
    );
  return (
    <g>
      <g>
        <path d="M95 114l3-16h28l-3 16z" fill="#2A2F33" />
        <path d="M97.6 111l2.6-11h22.6l-2.6 11z" fill="#fff" />
        <image href="/brand/upwork.png" x="104" y="100.5" width="12" height="10" preserveAspectRatio="xMidYMid meet" />
        <rect x="90" y="114" width="38" height="3.5" rx="1.5" fill="#2A2F33" />
      </g>
      <g transform="rotate(-8 8 96)">
        <rect x="-6" y="88" width="28" height="19" rx="3.5" fill="#3461E6" />
        <rect x="-6" y="88" width="28" height="5" rx="2" fill="#2448B5" />
        <rect x="5" y="90" width="6" height="4" rx="1" fill="#E8AE2E" />
        <path d="M3 88v-4h10v4" fill="none" stroke={INK} strokeWidth="2" />
      </g>
      <g>
        <rect x="86" y="-8" width="52" height="22" rx="6" fill="#fff" stroke="#3461E6" strokeWidth="1.6" />
        <circle cx="96" cy="3" r="6" fill="#3461E6" />
        <text x="92.6" y="5.4" style={{ font: "800 5.5px var(--font-sans, sans-serif)" }} fill="#fff">SC</text>
        <text x="105" y="1.5" style={{ font: "700 6px var(--font-sans, sans-serif)" }} fill="#14307E">New client</text>
        <text x="105" y="9" style={{ font: "500 5.5px var(--font-sans, sans-serif)" }} fill="#47575A">Start today?</text>
      </g>
      <g>
        <circle cx="-8" cy="22" r="9" fill="#2B9A57" />
        <path d="M-12 22l3 3 6-6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}
