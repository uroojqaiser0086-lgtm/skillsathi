// Sathi, SkillSathi's mascot, ported unchanged from the redesign prototype (SkillSathi-prototype.html:
// SATHI_STYLE, sathiAcc() and sathiSVG()): teal body, cream face plate, eyes, smile and a gold spark
// on top. The four course outfits (Excel, Canva, Social Media, Freelancing) only add accessories.
// The 3D Sathi (components/three/engine.js buildSathi) has the same proportions.
import type { SVGProps } from "react";

export type SathiPose = "wave" | "explain" | "think" | "cheer" | "support" | "celebrate" | "sad";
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

const SATHI_STYLE = { body: "#13897C", bodyDark: "#0E5C55", face: "#F7F3EA", eye: "#0F1A1B", spark: "#E8AE2E", cheek: "#F3A58F" };

function sathiAcc(course: string | null | undefined): [string, string] {
  // Returns [behind, front] SVG fragments for each course outfit (same core Sathi).
  const ink = "#23292A";
  if (course === "excel") return ["", `
    <g fill="none" stroke="${ink}" stroke-width="2.4"><circle cx="48" cy="62" r="10"/><circle cx="72" cy="62" r="10"/><path d="M58 60q2-3 4 0"/></g>
    <g transform="rotate(-10 8 92)"><rect x="-4" y="78" width="22" height="30" rx="4" fill="#1E6B3F"/><rect x="-1" y="81" width="16" height="7" rx="1.5" fill="#DAF0E2"/>${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${-1 + c * 6}" y="${91 + r * 5.5}" width="4" height="3.5" rx="1" fill="${r === 2 && c === 2 ? "#E8AE2E" : "#F7F3EA"}"/>`).join("")).join("")}</g>
    <g><rect x="92" y="-6" width="46" height="18" rx="5" fill="#fff" stroke="#2B9A57" stroke-width="1.6"/><text x="97" y="7" style="font:600 8.5px var(--font-mono)" fill="#2B9A57">=SUMIF</text></g>
    <g><rect x="-18" y="16" width="26" height="22" rx="4" fill="#fff" stroke="#2B9A57" stroke-width="1.2"/><rect x="-14" y="28" width="5" height="6" fill="#B6E0C4"/><rect x="-7.5" y="24" width="5" height="10" fill="#7FC79A"/><rect x="-1" y="20" width="5" height="14" fill="#2B9A57"/></g>`];
  if (course === "design") return ["", `
    <path d="M28 30q18-14 38-4q-4 8-18 9q-14 1-20-5z" fill="#7653EE"/><circle cx="49" cy="25" r="2.4" fill="#5B3ED0"/>
    <g transform="rotate(-18 8 94)"><ellipse cx="8" cy="94" rx="15" ry="11" fill="#E9CFA3"/><circle cx="1" cy="98" r="2.6" fill="#C9A878"/><circle cx="4" cy="88" r="3" fill="#7653EE"/><circle cx="12" cy="88" r="3" fill="#E8AE2E"/><circle cx="17" cy="95" r="3" fill="#EE6346"/><circle cx="12" cy="100" r="2.6" fill="#13897C"/></g>
    <path d="M108 54l14-20" stroke="#7A4B2A" stroke-width="3.2" stroke-linecap="round"/><path d="M121 36l5-8 1 9z" fill="#7653EE"/>
    <rect x="-12" y="8" width="12" height="12" rx="3" fill="#7653EE" transform="rotate(-14 -6 14)"/><rect x="2" y="-2" width="11" height="11" rx="3" fill="#E8AE2E" transform="rotate(10 7 3)"/><rect x="112" y="4" width="12" height="12" rx="3" fill="#EE6346" transform="rotate(12 118 10)"/>`];
  if (course === "social") return ["", `
    <g transform="rotate(-12 8 92)"><rect x="0" y="76" width="17" height="30" rx="4" fill="#1C1C1C"/><rect x="2" y="80" width="13" height="22" rx="2" fill="#FDE3DB"/><rect x="3.5" y="82" width="10" height="9" fill="#EE6346"/><rect x="3.5" y="93" width="7" height="2" fill="${ink}"/></g>
    <g><circle cx="116" cy="10" r="11" fill="#EE6346"/><path d="M110 19l-3 6 8-4z" fill="#EE6346"/><path d="M116 15c-7-5-6-10-3-10 2 0 3 2 3 2s1-2 3-2c3 0 4 5-3 10z" fill="#fff"/></g>
    <g><rect x="-20" y="12" width="26" height="16" rx="7" fill="#fff" stroke="${ink}" stroke-width="1.2"/><path d="M-13 28l-2 5 6-5z" fill="#fff" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="-13" cy="20" r="1.6" fill="${ink}"/><circle cx="-7" cy="20" r="1.6" fill="${ink}"/><circle cx="-1" cy="20" r="1.6" fill="${ink}"/></g>
    <g><rect x="108" y="30" width="30" height="13" rx="6.5" fill="${ink}"/><circle cx="114.5" cy="36.5" r="4.5" fill="#E8AE2E"/><text x="112.6" y="39.3" style="font:800 7px var(--font-sans)" fill="${ink}">3</text><text x="121" y="39.3" style="font:700 6.5px var(--font-sans)" fill="#fff">likes</text></g>`];
  if (course === "free") return [`
    <g><path d="M93 112l3-14h26l-3 14z" fill="#2A2F33"/><path d="M95.5 109l2.4-9.5h21.2l-2.4 9.5z" fill="#3461E6"/><rect x="88" y="112" width="36" height="3.5" rx="1.5" fill="#2A2F33"/></g>`, `
    <g transform="rotate(-8 8 96)"><rect x="-6" y="88" width="28" height="19" rx="3.5" fill="#3461E6"/><rect x="-6" y="88" width="28" height="5" rx="2" fill="#2448B5"/><rect x="5" y="90" width="6" height="4" rx="1" fill="#E8AE2E"/><path d="M3 88v-4h10v4" fill="none" stroke="${ink}" stroke-width="2"/></g>
    <g><rect x="86" y="-8" width="52" height="22" rx="6" fill="#fff" stroke="#3461E6" stroke-width="1.6"/><circle cx="96" cy="3" r="6" fill="#3461E6"/><text x="92.6" y="5.4" style="font:800 5.5px var(--font-sans)" fill="#fff">SC</text><text x="105" y="1.5" style="font:700 6px var(--font-sans)" fill="#14307E">New client</text><text x="105" y="9" style="font:500 5.5px var(--font-sans)" fill="#47575A">Start today?</text></g>
    <g><circle cx="-8" cy="22" r="9" fill="#2B9A57"/><path d="M-12 22l3 3 6-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`];
  return ["", ""];
}
function sathiSVG(mood: string = "happy", opts: { mark?: boolean; course?: string | null } = {}): string {
  const s = SATHI_STYLE;
  const mouth = ({ happy: '<path d="M52 74q8 7 16 0" fill="none" stroke="' + s.eye + '" stroke-width="3.2" stroke-linecap="round"/>',
    wow: '<ellipse cx="60" cy="76" rx="5" ry="6" fill="' + s.eye + '"/>',
    think: '<path d="M53 76h13" stroke="' + s.eye + '" stroke-width="3.2" stroke-linecap="round"/>',
    proud: '<path d="M50 72q10 11 20 0z" fill="' + s.eye + '"/>',
    // sad (wrong answer): a small frown and worried brows (added to the prototype's moods)
    sad: '<path d="M53 79q7-5 14 0" fill="none" stroke="' + s.eye + '" stroke-width="3.2" stroke-linecap="round"/><path d="M41 52l11-4M79 52l-11-4" stroke="' + s.eye + '" stroke-width="2.8" stroke-linecap="round"/>' } as Record<string, string>)[mood] || "";
  const arms = opts.mark ? "" : `<path d="M22 70q-10 4-12 14" stroke="${s.body}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M98 70q10-6 12-${mood === "proud" ? 26 : 14}" stroke="${s.body}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
  const [behind, front] = opts.mark ? ["", ""] : sathiAcc(opts.course);
  const vb = opts.mark ? "0 0 120 112" : opts.course ? "-22 -10 162 134" : "0 0 120 124";
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sathi${opts.course ? " — " + ({ excel: "Excel", design: "Canva", social: "Social Media", free: "Freelancing" } as Record<string, string>)[opts.course] + " outfit" : ""}">
    ${behind}${arms}
    <path d="M60 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${s.spark}"/>
    <path d="M60 22c26 0 42 18 42 44 0 28-18 44-42 44S18 94 18 66c0-26 16-44 42-44z" fill="${s.body}"/>
    <path d="M60 104c18 0 34-12 38-30-4 22-20 34-38 34s-34-12-38-34c4 18 20 30 38 30z" fill="${s.bodyDark}" opacity=".6"/>
    <ellipse cx="60" cy="66" rx="31" ry="27" fill="${s.face}"/>
    <ellipse cx="48" cy="62" rx="5" ry="${mood === "think" ? 3 : 6.5}" fill="${s.eye}"/><ellipse cx="72" cy="62" rx="5" ry="${mood === "think" ? 3 : 6.5}" fill="${s.eye}"/>
    <circle cx="50" cy="59.5" r="1.7" fill="#fff"/><circle cx="74" cy="59.5" r="1.7" fill="#fff"/>
    <ellipse cx="39" cy="73" rx="5" ry="3" fill="${s.cheek}" opacity=".7"/><ellipse cx="81" cy="73" rx="5" ry="3" fill="${s.cheek}" opacity=".7"/>
    ${mouth}
    ${opts.mark ? "" : `<ellipse cx="46" cy="116" rx="9" ry="5" fill="${s.bodyDark}"/><ellipse cx="74" cy="116" rx="9" ry="5" fill="${s.bodyDark}"/>`}
    ${front}
  </svg>`;
}

const MOOD: Record<SathiPose, string> = { wave: "happy", support: "happy", explain: "wow", think: "think", cheer: "proud", celebrate: "proud", sad: "sad" };
const OUTFIT: Record<string, string> = { excel: "excel", canva: "design", marketing: "social", freelance: "free" };

/** Renders the prototype SVG. `mark` gives the small face-only version. */
export function Sathi({ pose = "wave", course = null, size = 96, title, mark = false, ...rest }: { pose?: SathiPose; course?: SathiCourse; size?: number; title?: string; mark?: boolean } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const outfit = course ? OUTFIT[course] : null;
  const full = sathiSVG(MOOD[pose] ?? "happy", { mark, course: outfit });
  const vb = /viewBox="([^"]+)"/.exec(full)?.[1] ?? "0 0 120 124";
  const inner = full.replace(/^\s*<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const [, , w, h] = vb.split(" ").map(Number);
  const label = title ?? "Sathi, your SkillSathi learning companion";
  return (
    <svg viewBox={vb} width={size} height={(size * h) / w} role={title === "" ? undefined : "img"} aria-label={title === "" ? undefined : label} xmlns="http://www.w3.org/2000/svg" {...rest} dangerouslySetInnerHTML={{ __html: inner }} />
  );
}
