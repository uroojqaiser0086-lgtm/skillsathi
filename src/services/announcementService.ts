"use client";
// Announcements written by admins (admin console), read by learners.
// The database only returns published, switched-on announcements inside their date window
// (row-level security); course announcements go only to learners who chose that course.
// Read and dismissed state is saved per learner (announcement_reads), so it follows them across
// devices. Before the announcements_v2 migration runs, read state falls back to this browser.
import { isSupabaseMode } from "@/lib/mode";
import { myUserId } from "@/lib/myUserId";
import { browserSupabase } from "@/lib/supabase/client";
import type { Bi } from "@/lib/types";
import { listCourseChoices } from "./courseChoiceService";

export type Announcement = {
  id: string;
  title: Bi;
  body: Bi;
  tone: "info" | "success" | "warning";
  priority: "normal" | "important";
  audience: string;
  startsAt: string;
  read: boolean;
  dismissed: boolean;
};

const LOCAL = "ss-announcement-state";
type LocalState = Record<string, { r?: 1; d?: 1 }>;
const readLocal = (): LocalState => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL) ?? "{}") as LocalState;
  } catch {
    return {};
  }
};
const writeLocal = (s: LocalState) => {
  try {
    localStorage.setItem(LOCAL, JSON.stringify(s));
  } catch {}
};

/** Live announcements for the signed-in learner, newest first, important ones first. */
export async function listAnnouncements(): Promise<Announcement[]> {
  if (!isSupabaseMode) return [];
  const sb = browserSupabase();
  const { data, error } = await sb.from("announcements").select("*").order("starts_at", { ascending: false }).limit(30);
  if (error) throw new Error(error.message);
  const now = Date.now();
  // RLS already hides drafts, archived, switched-off and out-of-window rows for learners; this
  // repeats the rule so an admin (who can read everything) sees only what learners see.
  const live = (data ?? []).filter(
    (a) => (a.status ?? "published") === "published" && a.active && Date.parse(a.starts_at) <= now && (!a.ends_at || Date.parse(a.ends_at) > now),
  );
  const mine = new Set((await listCourseChoices().catch(() => [])).filter((c) => c.active).map((c) => c.courseSlug));
  const forMe = live.filter((a) => a.audience === "all" || mine.has(a.audience));

  let state: LocalState = readLocal();
  const reads = await sb.from("announcement_reads").select("announcement_id, dismissed_at");
  if (!reads.error) {
    state = Object.fromEntries((reads.data ?? []).map((r) => [r.announcement_id as string, { r: 1 as const, ...(r.dismissed_at ? { d: 1 as const } : {}) }]));
  }
  return forMe
    .map((a) => ({
      id: a.id as string,
      title: a.title as Bi,
      body: a.body as Bi,
      tone: (a.tone ?? "info") as Announcement["tone"],
      priority: (a.priority === "important" ? "important" : "normal") as Announcement["priority"],
      audience: a.audience as string,
      startsAt: a.starts_at as string,
      read: Boolean(state[a.id]?.r),
      dismissed: Boolean(state[a.id]?.d),
    }))
    .sort((x, y) => (x.priority === y.priority ? y.startsAt.localeCompare(x.startsAt) : x.priority === "important" ? -1 : 1));
}

async function save(ids: string[], dismissed: boolean) {
  if (!ids.length) return;
  const local = readLocal();
  for (const id of ids) local[id] = { ...local[id], r: 1, ...(dismissed ? { d: 1 } : {}) };
  writeLocal(local);
  if (!isSupabaseMode) return;
  const uid = await myUserId();
  const now = new Date().toISOString();
  await browserSupabase()
    .from("announcement_reads")
    .upsert(ids.map((id) => ({ user_id: uid, announcement_id: id, read_at: now, ...(dismissed ? { dismissed_at: now } : {}) })), { onConflict: "user_id,announcement_id" });
}

export const markRead = (ids: string[]) => save(ids, false);
/** Ordinary announcements can be dismissed; important ones stay in the announcement centre. */
export const dismiss = (id: string) => save([id], true);
