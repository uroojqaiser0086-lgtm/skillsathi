"use server";
// Admin batch A actions: lesson prerequisites and rubric versions. Each re-checks admin rights,
// validates input and is audited.
import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/server/adminGuard";
import { clearSettingsCache } from "@/lib/server/settings";

const UUID = /^[0-9a-f-]{36}$/i;
const SLUG = /^[a-z0-9-]{1,60}$/;
const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);
const done = () => revalidatePath("/admin", "layout");

export async function setLessonPrereqs(fd: FormData) {
  const ctx = await requireAdmin();
  const lesson = str(fd, "lesson");
  if (!ctx || !UUID.test(lesson)) return;
  const custom = str(fd, "mode") === "custom";
  const picked = fd.getAll("prereq").map(String).filter((x) => UUID.test(x) && x !== lesson).slice(0, 20);
  // Prerequisites must be lessons of the same course.
  const { data: l } = await ctx.db.from("lessons").select("id, module:modules(course_id)").eq("id", lesson).maybeSingle();
  const course = (l?.module as unknown as { course_id: string } | null)?.course_id;
  if (!course) return;
  const { data: same } = await ctx.db.from("lessons").select("id, module:modules!inner(course_id)").eq("module.course_id", course);
  const ok = new Set((same ?? []).map((x) => x.id as string));
  const { data: cur } = await ctx.db.from("app_settings").select("value").eq("key", "lesson_prereqs").maybeSingle();
  const map = { ...((cur?.value as Record<string, string[]>) ?? {}) };
  if (custom) map[lesson] = picked.filter((x) => ok.has(x));
  else delete map[lesson];
  // No cycles: a lesson can't (indirectly) require itself.
  const reaches = (from: string, target: string, seen = new Set<string>()): boolean => (map[from] ?? []).some((p) => p === target || (!seen.has(p) && (seen.add(p), reaches(p, target, seen))));
  if (custom && reaches(lesson, lesson)) return;
  await ctx.db.from("app_settings").upsert({ key: "lesson_prereqs", value: map, updated_at: new Date().toISOString(), updated_by: ctx.adminId });
  await audit(ctx, "access.prereqs", "lesson", lesson, { prereqs: custom ? map[lesson] : "default" });
  clearSettingsCache();
  done();
}

type Bi = { en: string; ur: string };

export async function saveRubric(fd: FormData) {
  const ctx = await requireAdmin();
  const slug = str(fd, "slug");
  if (!ctx || !SLUG.test(slug)) return;
  const { data: ex } = await ctx.db.from("exercises").select("id, check_type, evaluation_criteria").eq("slug", slug).maybeSingle();
  if (!ex || ex.check_type !== "rubric") return;
  const count = Math.min(12, Number(str(fd, "count")) || 0);
  const points: { any: string[]; label: Bi; fix: Bi }[] = [];
  for (let i = 0; i < count; i++) {
    const any = str(fd, `any${i}`, 600).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean).slice(0, 30);
    if (!any.length) continue;
    const labelEn = str(fd, `label_en${i}`, 80) || any[0];
    points.push({ any, label: { en: labelEn, ur: str(fd, `label_ur${i}`, 80) || labelEn }, fix: { en: str(fd, `fix_en${i}`, 200) || `Add ${labelEn}.`, ur: str(fd, `fix_ur${i}`, 200) || `${labelEn} shamil karein.` } });
  }
  if (!points.length) return;
  const old = (ex.evaluation_criteria ?? {}) as { followUp?: Bi };
  const minWords = Math.max(0, Math.min(300, Number(str(fd, "minWords")) || 0));
  const criteria = { ...(minWords ? { minWords } : {}), points, ...(old.followUp ? { followUp: old.followUp } : {}) };
  const note = str(fd, "note", 300);
  if (note.length < 3) return;
  await ctx.db.rpc("admin_save_rubric", { p_exercise_id: ex.id, p_criteria: criteria, p_note: note, p_admin_id: ctx.adminId });
  done();
}

export async function restoreRubric(fd: FormData) {
  const ctx = await requireAdmin();
  const slug = str(fd, "slug");
  const version = Number(str(fd, "version"));
  if (!ctx || !SLUG.test(slug) || !Number.isInteger(version)) return;
  const { data: ex } = await ctx.db.from("exercises").select("id").eq("slug", slug).maybeSingle();
  if (!ex) return;
  const { data: v } = await ctx.db.from("rubric_versions").select("criteria").eq("exercise_id", ex.id).eq("version", version).maybeSingle();
  if (!v) return;
  const { version: _drop, ...criteria } = v.criteria as Record<string, unknown>;
  void _drop;
  await ctx.db.rpc("admin_save_rubric", { p_exercise_id: ex.id, p_criteria: criteria, p_note: `Restored v${version}`, p_admin_id: ctx.adminId });
  done();
}
