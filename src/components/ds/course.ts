// Course identities for the redesign: each real course slug (or lab name) maps to one of four
// design ids, which select the course colour (data-course), the icon tile and the platform logos.
import type { IconName } from "./Icon";

export type CourseId = "excel" | "design" | "social" | "free";
export type LogoKey = "instagram" | "facebook" | "canva" | "fiverr" | "upwork";

export const COURSE_ORDER: CourseId[] = ["social", "free", "design", "excel"];

export const COURSE_SLUG: Record<CourseId, string> = {
  excel: "excel-for-work",
  design: "canva-small-business",
  social: "social-media-management",
  free: "freelancing-basics",
};

export const COURSE_ICON: Record<CourseId, IconName> = { excel: "sheet", design: "palette2", social: "megaphone", free: "briefcase2" };
export const COURSE_COLOR: Record<CourseId, string> = { excel: "#2B9A57", design: "#7653EE", social: "#EE6346", free: "#3461E6" };
/** Official logos supplied for each course (Excel has none supplied: it keeps a neutral badge). */
export const COURSE_LOGOS: Record<CourseId, LogoKey[]> = { social: ["facebook", "instagram"], free: ["fiverr", "upwork"], design: ["canva"], excel: [] };
export const LOGO_NAME: Record<LogoKey, string> = { instagram: "Instagram", facebook: "Facebook", canva: "Canva", fiverr: "Fiverr", upwork: "Upwork" };
export const logoSrc = (k: LogoKey) => `/brand/${k}.png`;

/** Map a course slug, lab id or path fragment to a design course id (null if none). */
export function courseIdOf(slugOrLab: string | null | undefined): CourseId | null {
  const s = (slugOrLab ?? "").toLowerCase();
  if (s.includes("excel")) return "excel";
  if (s.includes("canva") || s.includes("design")) return "design";
  if (s.includes("social") || s.includes("market")) return "social";
  if (s.includes("freelanc")) return "free";
  return null;
}
