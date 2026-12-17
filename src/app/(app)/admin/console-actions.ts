"use server";
// Admin console actions. Each one re-checks admin rights on the server, validates input,
// writes with the service role and records an audit log entry.
import { xpFor, type XpValues } from "@/lib/adminConfig";
import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/server/adminGuard";
import { clearSettingsCache } from "@/lib/server/settings";
import { SCORE_BY_VERDICT, XP_BY_VERDICT, type Verdict } from "@/config/scoring";

const UUID = /^[0-9a-f-]{36}$/i;
const SLUG = /^[a-z0-9-]{1,60}$/;
const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);
const done = () => revalidatePath("/admin", "layout");

export async function setUserSuspended(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  const on = str(fd, "on") === "1";
  if (!ctx || !UUID.test(id) || id === ctx.adminId) return;
  const reason = str(fd, "reason", 300) || null;
  await ctx.db.from("profiles").update({ suspended: on, suspended_reason: on ? reason : null }).eq("id", id);
  await audit(ctx, on ? "user.suspend" : "user.unsuspend", "user", id, { reason });
  done();
}

export async function setUserPlan(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  const plan = str(fd, "plan");
  if (!ctx || !UUID.test(id) || !["free", "premium"].includes(plan)) return;
  await ctx.db.from("profiles").update({ plan }).eq("id", id);
  await audit(ctx, "user.plan", "user", id, { plan });
  done();
}

export async function setUserAdmin(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  const on = str(fd, "on") === "1";
  if (!ctx || !UUID.test(id) || id === ctx.adminId) return; // admins can't change their own role
  await ctx.db.from("profiles").update({ is_admin: on }).eq("id", id);
  await audit(ctx, on ? "user.grant_admin" : "user.revoke_admin", "user", id);
  done();
}

export async function setCourseStatus(fd: FormData) {
  const ctx = await requireAdmin();
  const slug = str(fd, "slug");
  const status = str(fd, "status");
  if (!ctx || !SLUG.test(slug) || !["published", "draft", "archived"].includes(status)) return;
  await ctx.db.from("courses").update({ status }).eq("slug", slug);
  await audit(ctx, "course.status", "course", slug, { status });
  done();
}

export async function setCourseDifficulty(fd: FormData) {
  const ctx = await requireAdmin();
  const slug = str(fd, "slug");
  const difficulty = str(fd, "difficulty");
  if (!ctx || !SLUG.test(slug) || !["beginner", "intermediate", "advanced"].includes(difficulty)) return;
  await ctx.db.from("courses").update({ difficulty }).eq("slug", slug);
  await audit(ctx, "course.difficulty", "course", slug, { difficulty });
  done();
}

async function putSetting(key: string, value: unknown, ctxArg?: Awaited<ReturnType<typeof requireAdmin>>) {
  const ctx = ctxArg ?? (await requireAdmin());
  if (!ctx) return;
  await ctx.db.from("app_settings").upsert({ key, value, updated_at: new Date().toISOString(), updated_by: ctx.adminId });
  await audit(ctx, "setting.update", "setting", key, { value });
  clearSettingsCache();
  done();
}

export async function setSequential(fd: FormData) {
  const ctx = await requireAdmin();
  const slug = str(fd, "slug");
  if (!ctx || !SLUG.test(slug)) return;
  const { data } = await ctx.db.from("app_settings").select("value").eq("key", "sequential_lessons").maybeSingle();
  const cur = (data?.value as Record<string, boolean>) ?? {};
  await putSetting("sequential_lessons", { ...cur, [slug]: str(fd, "on") === "1" }, ctx);
}

export async function setSwitch(fd: FormData) {
  const key = str(fd, "key");
  if (!["ai_enabled", "ask_sathi_enabled"].includes(key)) return;
  await putSetting(key, str(fd, "on") === "1");
}

/** A datetime-local value typed by the admin is Pakistan time. */
const pkTime = (v: string) => {
  if (!v) return null;
  const withZone = /T\d\d:\d\d$/.test(v) ? `${v}:00+05:00` : /T\d\d:\d\d:\d\d$/.test(v) ? `${v}+05:00` : v;
  const t = Date.parse(withZone);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};

/** Fields shared by create and edit. Untranslated Roman Urdu falls back to the English text. */
function announcementFields(fd: FormData) {
  const titleEn = str(fd, "title_en", 120), bodyEn = str(fd, "body_en", 400);
  if (!titleEn || !bodyEn) return null;
  return {
    title: { en: titleEn, ur: str(fd, "title_ur", 120) || titleEn },
    body: { en: bodyEn, ur: str(fd, "body_ur", 400) || bodyEn },
    tone: ["info", "success", "warning"].includes(str(fd, "tone")) ? str(fd, "tone") : "info",
    priority: str(fd, "priority") === "important" ? "important" : "normal",
    audience: SLUG.test(str(fd, "audience")) ? str(fd, "audience") : "all",
    starts_at: pkTime(str(fd, "starts_at")) ?? new Date().toISOString(),
    ends_at: pkTime(str(fd, "ends_at")),
    updated_at: new Date().toISOString(),
  };
}

export async function createAnnouncement(fd: FormData) {
  const ctx = await requireAdmin();
  if (!ctx) return;
  const f = announcementFields(fd);
  if (!f) return;
  const status = str(fd, "status") === "draft" ? "draft" : "published";
  const { data } = await ctx.db
    .from("announcements")
    .insert({ ...f, status, active: true, created_by: ctx.adminId })
    .select("id")
    .single();
  await audit(ctx, "announcement.create", "announcement", data?.id ?? null, { title: f.title.en, status, priority: f.priority, audience: f.audience, startsAt: f.starts_at, endsAt: f.ends_at });
  done();
}

export async function updateAnnouncement(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  if (!ctx || !UUID.test(id)) return;
  const f = announcementFields(fd);
  if (!f) return;
  await ctx.db.from("announcements").update(f).eq("id", id);
  await audit(ctx, "announcement.edit", "announcement", id, { title: f.title.en, priority: f.priority, audience: f.audience });
  done();
}

/** Publish a draft, archive, or restore an archived announcement. */
export async function setAnnouncementStatus(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!ctx || !UUID.test(id) || !["draft", "published", "archived"].includes(status)) return;
  await ctx.db.from("announcements").update({ status, active: status === "published", updated_at: new Date().toISOString() }).eq("id", id);
  await audit(ctx, `announcement.${status === "published" ? "publish" : status === "archived" ? "archive" : "draft"}`, "announcement", id);
  done();
}

export async function setAnnouncementActive(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  if (!ctx || !UUID.test(id)) return;
  const on = str(fd, "on") === "1";
  await ctx.db.from("announcements").update({ active: on }).eq("id", id);
  await audit(ctx, on ? "announcement.activate" : "announcement.deactivate", "announcement", id);
  done();
}

export async function deleteAnnouncement(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  if (!ctx || !UUID.test(id)) return;
  await ctx.db.from("announcements").delete().eq("id", id);
  await audit(ctx, "announcement.delete", "announcement", id);
  done();
}

// ---------------------------------------------------------------- grade overrides

export async function overrideGrade(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id");
  const verdict = str(fd, "verdict");
  const reason = str(fd, "reason", 1000);
  if (!ctx || !UUID.test(id) || !(verdict in XP_BY_VERDICT) || reason.length < 3) return;
  // The database function keeps the original verdict, pays XP once and writes the audit entry.
  await ctx.db.rpc("admin_override_grade", { p_submission_id: id, p_verdict: verdict, p_score: SCORE_BY_VERDICT[verdict as Verdict], p_verdict_xp: xpFor(verdict as Verdict, ((await ctx.db.from("app_settings").select("value").eq("key", "xp_values").maybeSingle()).data?.value as XpValues) ?? {}, XP_BY_VERDICT), p_reason: reason, p_admin_id: ctx.adminId });
  done();
}
