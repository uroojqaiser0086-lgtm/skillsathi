// Which SkillSathi course a page belongs to. Kept apart from scope.ts so the browser bundle stays small.
export type SkillId = "social" | "excel" | "design" | "free" | "business";

const SLUG: Record<string, SkillId> = { "social-media-management": "social", "excel-for-work": "excel", "canva-small-business": "design", "freelancing-basics": "free" };
export const LAB_SKILL: Record<string, SkillId> = { marketing: "social", excel: "excel", canva: "design", freelance: "free", cross: "business" };

/** The course a page belongs to, from its address. Null on pages about no single course (home, progress). */
export function skillFromPath(path: string): SkillId | null {
  const p = path.split(/[?#]/)[0];
  const learn = /^\/learn\/([^/]+)/.exec(p);
  if (learn) return SLUG[learn[1]] ?? null;
  if (/^\/(marketing-studio|daily\/marketing)/.test(p)) return "social";
  if (/^\/excel-lab/.test(p)) return "excel";
  if (/^\/design-lab/.test(p)) return "design";
  if (/^\/(freelance|freelance-practice|daily\/freelance)(\/|$)/.test(p)) return "free";
  if (/^\/(projects|weekly)/.test(p)) return "business";
  return null;
}

