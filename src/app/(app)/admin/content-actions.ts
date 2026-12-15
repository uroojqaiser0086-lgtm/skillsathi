"use server";
// Learn content editing from the admin console. Admin rights are re-checked on every call; input is
// validated into the LearnLesson shape; nothing is ever hard-deleted (archive hides; "restore
// original" removes only the admin edit of a lesson that exists in code). Every save is audited.
import { revalidatePath } from "next/cache";
import { LEARN_BASE, type LearnLesson } from "@content/learn";
import type { Bi } from "@/lib/types";
import { audit, requireAdmin } from "@/lib/server/adminGuard";
import { clearLearnCache } from "@/lib/server/learnCatalog";

export type ContentResult = { ok: boolean; message: string } | null;
const ID = /^[a-z0-9-]{2,60}$/;
const STATUSES = ["draft", "published", "archived"] as const;
const VISUALS = ["sheet", "formula", "pivot", "chart", "compare", "design", "chat", "metrics", "funnel", "palette", "beforeAfter", "profile", "calendar"];
const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const courseOk = (c: string) => LEARN_BASE.some((x) => x.slug === c);
const done = () => {
  clearLearnCache();
  revalidatePath("/admin", "layout");
};

function bi(v: unknown, max = 1200, need = true): Bi {
  const o = (v ?? {}) as Record<string, unknown>;
  const en = String(o.en ?? "").trim().slice(0, max);
  const ur = String(o.ur ?? "").trim().slice(0, max) || en;
  if (need && !en) throw new Error("Every English field marked required needs text.");
  return { en, ur };
}
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);

/** Turns the editor's JSON into a clean LearnLesson, or throws a message for the admin. */
function cleanLesson(raw: unknown, id: string): LearnLesson {
  const r = (raw ?? {}) as Record<string, unknown>;
  const checks = list(r.checks, 4).map((c) => {
    const o = c as Record<string, unknown>;
    const options = list(o.options, 6).map((x) => bi(x, 300)).filter((x) => x.en);
    const correct = Number(o.correct);
    if (options.length < 2) throw new Error("Each knowledge check needs at least two options.");
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) throw new Error("Pick the correct option for every knowledge check.");
    return { q: bi(o.q, 400), options, correct, why: bi(o.why, 600) };
  });
  if (checks.length < 1) throw new Error("Add at least one knowledge check (two to four is best).");
  const ex = (r.example ?? {}) as Record<string, unknown>;
  const minutes = Math.round(Number(r.minutes));
  let visual: LearnLesson["visual"];
  if (r.visual != null && r.visual !== "") {
    const v = typeof r.visual === "string" ? JSON.parse(r.visual) : r.visual;
    if (!v || typeof v !== "object" || !VISUALS.includes((v as { k?: string }).k ?? "")) throw new Error("The visual must be JSON with a known type (k).");
    if (JSON.stringify(v).length > 20000) throw new Error("The visual is too large.");
    visual = v as LearnLesson["visual"];
  }
  const practice = r.practice as { href?: string; label?: unknown } | undefined;
  const href = String(practice?.href ?? "").trim();
  if (href && !/^\/[a-zA-Z0-9/_?=&.-]{0,200}$/.test(href)) throw new Error("The practice link must be a SkillSathi path starting with /.");
  return {
    id,
    title: bi(r.title, 120),
    minutes: Number.isFinite(minutes) ? Math.min(15, Math.max(1, minutes)) : 5,
    objective: bi(r.objective, 300),
    explain: list(r.explain, 6).map((x) => bi(x, 1200)).filter((x) => x.en),
    why: bi(r.why, 600),
    ...(visual ? { visual } : {}),
    example: { title: bi(ex.title, 160), body: list(ex.body, 6).map((x) => bi(x, 800)).filter((x) => x.en) },
    steps: list(r.steps, 10).map((x) => bi(x, 300)).filter((x) => x.en),
    mistakes: list(r.mistakes, 6).map((m) => ({ mistake: bi((m as { mistake?: unknown }).mistake, 300), fix: bi((m as { fix?: unknown }).fix, 300) })).filter((m) => m.mistake.en),
    checks,
    summary: list(r.summary, 6).map((x) => bi(x, 300)).filter((x) => x.en),
    ...(href ? { practice: { href, label: bi(practice?.label, 120) } } : {}),
    tags: list(r.tags, 12).map((t) => String(t).toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30)).filter(Boolean),
  };
}

export async function saveLesson(_p: ContentResult, fd: FormData): Promise<ContentResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const course = s(fd, "course");
  const id = s(fd, "id", 80).toLowerCase();
  const moduleId = s(fd, "module_id");
  const status = s(fd, "status") as (typeof STATUSES)[number];
  const sort = Math.round(Number(s(fd, "sort")) || 0);
  if (!courseOk(course) || !/^[a-z0-9-]{2,80}$/.test(id) || !ID.test(moduleId) || !STATUSES.includes(status)) return { ok: false, message: "Check the lesson id, module and status." };
  let lesson: LearnLesson;
  try {
    lesson = cleanLesson(JSON.parse(String(fd.get("data") ?? "{}")), id);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "The lesson could not be read." };
  }
  const { error } = await ctx.db.from("learn_lessons").upsert({ id, course_slug: course, module_id: moduleId, sort, status, data: lesson, updated_by: ctx.adminId, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: `Couldn't save: ${error.message}` };
  await audit(ctx, "content.lesson_save", "lesson", id, { course, module: moduleId, status });
  done();
  return { ok: true, message: status === "published" ? "Saved and published. Learners see it within a minute." : status === "draft" ? "Saved as a draft. Only admins (in Admin Preview) can see it." : "Archived. Learners no longer see it; their progress is kept." };
}

export async function saveModule(_p: ContentResult, fd: FormData): Promise<ContentResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, message: "Only an active admin can do this." };
  const course = s(fd, "course");
  const id = s(fd, "id").toLowerCase();
  const status = s(fd, "status") as (typeof STATUSES)[number];
  const sort = Math.round(Number(s(fd, "sort")) || 0);
  if (!courseOk(course) || !ID.test(id) || !STATUSES.includes(status)) return { ok: false, message: "Check the module id and status." };
  let title: Bi, blurb: Bi;
  try {
    title = bi({ en: s(fd, "title_en", 120), ur: s(fd, "title_ur", 120) }, 120);
    blurb = bi({ en: s(fd, "blurb_en", 300), ur: s(fd, "blurb_ur", 300) }, 300, false);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Check the title." };
  }
  const { error } = await ctx.db.from("learn_modules").upsert({ id, course_slug: course, title, blurb, sort, status, updated_by: ctx.adminId, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: `Couldn't save: ${error.message}` };
  await audit(ctx, "content.module_save", "module", id, { course, status, sort });
  done();
  return { ok: true, message: "Module saved." };
}

export async function setLessonStatus(fd: FormData) {
  const ctx = await requireAdmin();
  const id = s(fd, "id", 80);
  const status = s(fd, "status") as (typeof STATUSES)[number];
  if (!ctx || !STATUSES.includes(status)) return;
  const { data } = await ctx.db.from("learn_lessons").update({ status, updated_by: ctx.adminId, updated_at: new Date().toISOString() }).eq("id", id).select("id");
  if (!data?.length) {
    // A code lesson with no edit yet: store a copy with the new status.
    const base = LEARN_BASE.flatMap((c) => c.modules.flatMap((m, mi) => m.lessons.map((l, li) => ({ c: c.slug, m: m.id, l, sort: (li + 1) * 10, mi })))).find((x) => x.l.id === id);
    if (!base) return;
    await ctx.db.from("learn_lessons").insert({ id, course_slug: base.c, module_id: base.m, sort: base.sort, status, data: base.l, updated_by: ctx.adminId });
  }
  await audit(ctx, "content.lesson_status", "lesson", id, { status });
  done();
}

export async function restoreLesson(fd: FormData) {
  const ctx = await requireAdmin();
  const id = s(fd, "id", 80);
  if (!ctx) return;
  // Only for lessons that exist in code: removes the admin edit so the original shows again.
  if (!LEARN_BASE.some((c) => c.modules.some((m) => m.lessons.some((l) => l.id === id)))) return;
  await ctx.db.from("learn_lessons").delete().eq("id", id);
  await audit(ctx, "content.lesson_restore", "lesson", id);
  done();
}
