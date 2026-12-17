// One place for what a course certificate claims, so the certificate page, the PDF, the share text
// and the completion page always say the same, true thing.
//
// Rule (decided 16 Dec 2026): a course certificate needs every Learn lesson done AND every graded
// practice lesson passed. Certificates issued before that rule was enforced on the server only
// required the graded practice, so they keep the "passed the graded practice" wording.
// CERT_FULL_RULE_FROM is the date the server rule went live (set when the migration is applied);
// while it is null every certificate is treated as a practice-only certificate.
import type { Bi, LessonProgress, PublicCourse } from "./types";

export const CERT_FULL_RULE_FROM: string | null = null;

export type CertKind = "full" | "practice";

/** Which rule a certificate was issued under: the stored rule when the database has one. */
export function certKind(issuedAt: string, rule?: string | null): CertKind {
  if (rule === "full" || rule === "practice") return rule;
  return CERT_FULL_RULE_FROM && new Date(issuedAt) >= new Date(CERT_FULL_RULE_FROM) ? "full" : "practice";
}

/** The sentence under the learner's name, and the facts box. */
export function certWording(kind: CertKind, graded: number, learnTotal: number): { line: string; facts: string[]; lessonsLabel: string } {
  if (kind === "full")
    return {
      line: "has completed all lessons and passed the graded practice of",
      facts: [`${learnTotal} lessons`, `${graded} of ${graded} graded practice passed`],
      lessonsLabel: "Lessons + practice",
    };
  return {
    line: "has passed the graded practice for",
    facts: [`${graded} of ${graded} graded practice lessons`],
    lessonsLabel: "Graded practice",
  };
}

/** Share text that only claims what the certificate claims. */
export function certShareText(kind: CertKind, firstName: string, course: string, graded: number, score: number | null) {
  const what = kind === "full" ? `completed ${course} on SkillSathi: every lesson, and the graded practice (${graded} of ${graded})` : `passed the graded practice for ${course} on SkillSathi (${graded} of ${graded})`;
  return {
    linkedin: `I just ${what}${score != null ? `, with an average score of ${score}%` : ""}. Small steps, real skills. #SkillSathi #LearningInPakistan`,
    whatsapp:
      kind === "full"
        ? `${firstName} ne SkillSathi par ${course} mukammal kar liya: saare lessons aur graded practice (${graded}/${graded}). 🎉`
        : `${firstName} ne SkillSathi par ${course} ki graded practice paas kar li (${graded}/${graded}). 🎉`,
  };
}

/**
 * Skills the learner actually showed: the graded practice lessons they passed and the Learn modules
 * they finished. Never the course's whole skills list.
 */
export function earnedSkills(course: PublicCourse, progress: Record<string, LessonProgress>, learnModules: { title: Bi; lessonIds: string[] }[], learnDone: Set<string>): Bi[] {
  const out: Bi[] = [];
  for (const m of course.modules) for (const l of m.lessons) if (progress[l.id]?.status === "completed") out.push(l.title);
  for (const m of learnModules) if (m.lessonIds.length && m.lessonIds.every((id) => learnDone.has(id))) out.push(m.title);
  const seen = new Set<string>();
  return out.filter((b) => (seen.has(b.en) ? false : (seen.add(b.en), true)));
}
