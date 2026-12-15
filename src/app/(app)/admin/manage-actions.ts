"use server";
// Admin batch B actions: lab exercise settings, learning-tool switches, course resources, XP values,
// avatar items and achievement wording. Each re-checks admin rights, validates input and is audited.
import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/server/adminGuard";
import { clearSettingsCache } from "@/lib/server/settings";
import { FEATURES, XP_KEYS, type AchievementText, type CourseResources, type XpValues } from "@/lib/adminConfig";
import { AVATAR_ITEMS } from "@/lib/avatar";
import { ACHIEVEMENTS } from "@/lib/achievements";
import type { LabOverrides } from "@/lib/labOverrides";
import { labCatalog } from "@/lib/labCatalog";

const SLUG = /^[a-z0-9-]{1,60}$/;
const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);

type Ctx = NonNullable<Awaited<ReturnType<typeof requireAdmin>>>;
async function read<T>(ctx: Ctx, key: string, fallback: T): Promise<T> {
  const { data } = await ctx.db.from("app_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}
async function write(ctx: Ctx, key: string, value: unknown, action: string, target: string, details: Record<string, unknown>) {
  await ctx.db.from("app_settings").upsert({ key, value, updated_at: new Date().toISOString(), updated_by: ctx.adminId });
  await audit(ctx, action, "setting", target, details);
  clearSettingsCache();
  revalidatePath("/admin", "layout");
}

export async function saveLabOverride(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id", 80);
  const row = labCatalog().find((r) => r.id === id);
  if (!ctx || !row) return;
  const level = str(fd, "level");
  const pass = Math.round(Number(str(fd, "passMark")));
  const hidden = str(fd, "status") === "archived";
  const map = { ...(await read<LabOverrides>(ctx, "lab_overrides", {})) };
  const next = {
    ...(hidden ? { hidden: true } : {}),
    ...(["beginner", "intermediate", "advanced"].includes(level) && level !== row.level ? { level: level as "beginner" } : {}),
    ...(Number.isFinite(pass) && pass >= 1 && pass <= 100 && pass !== row.passMark ? { passMark: pass } : {}),
  };
  if (Object.keys(next).length) map[id] = next;
  else delete map[id];
  await write(ctx, "lab_overrides", map, hidden ? "lab.archive" : "lab.update", id, next);
}

export async function setFeature(fd: FormData) {
  const ctx = await requireAdmin();
  const key = str(fd, "key");
  if (!ctx || !FEATURES.some((f) => f.key === key)) return;
  const map = { ...(await read<Record<string, boolean>>(ctx, "features", {})), [key]: str(fd, "on") === "1" };
  await write(ctx, "features", map, "tools.feature", key, { on: map[key] });
}

export async function saveCourseResources(fd: FormData) {
  const ctx = await requireAdmin();
  const course = str(fd, "course");
  if (!ctx || !SLUG.test(course)) return;
  const links = str(fd, "lines", 2000)
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter(([t, u]) => t && u && /^https:\/\/[^\s<>"']+$/.test(u))
    .slice(0, 8)
    .map(([t, u]) => ({ title: t.slice(0, 80), url: u.slice(0, 300) }));
  const map = { ...(await read<CourseResources>(ctx, "course_resources", {})), [course]: links };
  await write(ctx, "course_resources", map, "tools.resources", course, { count: links.length });
}

export async function saveXpValues(fd: FormData) {
  const ctx = await requireAdmin();
  if (!ctx) return;
  const v: XpValues = {};
  for (const k of XP_KEYS) {
    const n = Math.round(Number(str(fd, k)));
    if (!Number.isFinite(n) || n < 0 || n > 100) return;
    v[k] = n;
  }
  if ((v.correct ?? 0) < (v.partly ?? 0) || (v.partly ?? 0) < (v.incorrect ?? 0)) return;
  await write(ctx, "xp_values", v, "custom.xp", "xp_values", v);
}

export async function setAvatarItem(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id", 80);
  if (!ctx || !AVATAR_ITEMS.some((i) => i.id === id)) return;
  const on = str(fd, "on") === "1";
  const cur = new Set(await read<string[]>(ctx, "avatar_disabled", []));
  if (on) cur.delete(id);
  else cur.add(id);
  await write(ctx, "avatar_disabled", [...cur], on ? "custom.avatar_on" : "custom.avatar_off", id, {});
}

export async function saveAchievementText(fd: FormData) {
  const ctx = await requireAdmin();
  const id = str(fd, "id", 60);
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!ctx || !def) return;
  const t = { title: { en: str(fd, "title_en", 60) || def.title.en, ur: str(fd, "title_ur", 60) || def.title.ur }, desc: { en: str(fd, "desc_en", 140) || def.desc.en, ur: str(fd, "desc_ur", 140) || def.desc.ur } };
  const map = { ...(await read<AchievementText>(ctx, "achievement_text", {})), [id]: t };
  await write(ctx, "achievement_text", map, "custom.achievement", id, t);
}
