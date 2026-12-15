import "server-only";
// The Learn catalogue as learners (or admins) see it: code lessons + admin edits from the database.
// Rows are cached for 30 seconds per server instance and cleared when an admin saves.
import { mergeLearn, type LearnCourse, type LessonRow, type ModuleRow } from "@content/learn";
import { LEARN_BASE } from "@content/learn";
import { createAdminSupabase } from "@/lib/supabase/server";

let cache: { at: number; modules: ModuleRow[]; lessons: LessonRow[] } | null = null;

export async function learnRows(): Promise<{ modules: ModuleRow[]; lessons: LessonRow[] }> {
  if (cache && Date.now() - cache.at < 30_000) return cache;
  const db = createAdminSupabase();
  if (!db) return { modules: [], lessons: [] };
  const [m, l] = await Promise.all([
    db.from("learn_modules").select("id, course_slug, title, blurb, sort, status"),
    db.from("learn_lessons").select("id, course_slug, module_id, sort, status, data"),
  ]);
  if (m.error || l.error) return { modules: [], lessons: [] };
  cache = { at: Date.now(), modules: (m.data ?? []) as ModuleRow[], lessons: (l.data ?? []) as LessonRow[] };
  return cache;
}

export function clearLearnCache() {
  cache = null;
}

/** Published catalogue (learners), or with drafts (admins). Falls back to the code catalogue. */
export async function getLearnCatalog(includeDrafts = false): Promise<LearnCourse[]> {
  try {
    const { modules, lessons } = await learnRows();
    if (!modules.length && !lessons.length) return LEARN_BASE;
    return mergeLearn(modules, lessons, includeDrafts);
  } catch {
    return LEARN_BASE;
  }
}
