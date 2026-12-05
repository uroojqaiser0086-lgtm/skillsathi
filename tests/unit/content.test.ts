// Course content checks for every course, so new courses are covered automatically.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COURSES } from "@content/index";
import { N8N_EXERCISE_SLUGS } from "@/config/marking";

type Any = Record<string, unknown>;
function walk(o: unknown, path: string, out: string[]) {
  if (o && typeof o === "object") {
    const r = o as Any;
    if ("en" in r && typeof r.en === "string") {
      if (typeof r.ur !== "string" || !r.ur.trim()) out.push(`${path}: missing Roman Urdu`);
      if (!r.en.trim()) out.push(`${path}: empty English`);
    }
    for (const [k, v] of Object.entries(r)) walk(v, `${path}.${k}`, out);
  } else if (typeof o === "string" && /\b(todo|tbd|lorem|placeholder|coming soon)\b/i.test(o)) out.push(`${path}: placeholder text`);
}

const lessons = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ c, m, l }))));
const exercises = lessons.flatMap(({ c, l }) => l.exercises.map((e) => ({ c, l, e })));

describe("course content", () => {
  it("has the four advertised courses (baseline D1)", () => {
    expect(COURSES.map((c) => c.slug)).toEqual(["social-media-management", "excel-for-work", "freelancing-basics", "canva-small-business"]);
    expect(lessons.length).toBeGreaterThanOrEqual(26);
    expect(exercises.length).toBeGreaterThanOrEqual(76);
  });

  it("every bilingual field has English and Roman Urdu, and nothing is placeholder text", () => {
    const out: string[] = [];
    for (const c of COURSES) walk(c, c.slug, out);
    expect(out).toEqual([]);
  });

  it("every lesson has objectives, takeaways and at least one question", () => {
    for (const { l } of lessons) {
      expect(l.exercises.length, l.slug).toBeGreaterThan(0);
      expect(l.objectives.length, l.slug).toBeGreaterThan(0);
      expect(l.takeaways.length, l.slug).toBeGreaterThan(0);
    }
  });

  it("slugs are unique across all courses", () => {
    const ls = lessons.map(({ l }) => l.slug);
    const es = exercises.map(({ e }) => e.slug);
    expect(new Set(ls).size).toBe(ls.length);
    expect(new Set(es).size).toBe(es.length);
  });

  it("every question has an explanation and a valid answer key", () => {
    for (const { e } of exercises) {
      expect(e.explanation.en, e.slug).toBeTruthy();
      if (e.checkType === "choice") expect(e.options?.some((o) => o.id === String(e.correctAnswer)), e.slug).toBe(true);
      if (e.checkType === "formula") expect((e.criteria as { accepted?: string[] })?.accepted?.length, e.slug).toBeGreaterThan(0);
    }
  });

  it("every AI-marked question exists, has a rubric, and has a rubric in the n8n workflow", () => {
    const prepare = readFileSync(join(__dirname, "../../n8n/src/grade_prepare.js"), "utf8");
    for (const slug of N8N_EXERCISE_SLUGS) {
      const found = exercises.find(({ e }) => e.slug === slug);
      expect(found, slug).toBeTruthy();
      expect(found!.e.criteria, slug).toBeTruthy();
      expect(prepare.includes(`  ${slug}: '`), `n8n rubric for ${slug}`).toBe(true);
    }
  });

  it("supabase/seed.sql is in sync with the content files", () => {
    const seed = readFileSync(join(__dirname, "../../supabase/seed.sql"), "utf8");
    for (const { e } of exercises) expect(seed.includes(`'${e.slug}'`), `seed has ${e.slug}`).toBe(true);
    for (const c of COURSES) expect(seed.includes(`'${c.slug}'`), c.slug).toBe(true);
  });
});
