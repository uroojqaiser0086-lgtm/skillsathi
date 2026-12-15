// POST /api/learn/complete
// Marks a Learn lesson complete once every knowledge check is answered correctly. The answers are
// re-checked here against the lesson in code, so the browser can't mark a lesson done on its own.
// XP is paid once per lesson (record_practice_attempt, lab "learn"). Admin Preview records nothing.
import { findLesson } from "@content/learn";
import { getLearnCatalog } from "@/lib/server/learnCatalog";
import { isAdminPreview } from "@/lib/server/preview";
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LESSON_XP = 5;

export async function POST(req: Request) {
  const b = await readBody(req, 5_000);
  if (!b.ok) return b.res;
  const id = typeof b.body.lessonId === "string" ? b.body.lessonId : "";
  const found = findLesson(id, await getLearnCatalog(false));
  const answers = Array.isArray(b.body.answers) ? b.body.answers : [];
  if (!found || answers.length !== found.lesson.checks.length) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const allRight = found.lesson.checks.every((c, i) => answers[i] === c.correct);
  if (!allRight) return json({ ok: false, code: "not_passed", message: { en: "Answer every check correctly to finish the lesson.", ur: "Lesson khatam karne ke liye har sawal ka sahi jawab dein." } }, 400);
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo) return json({ ok: true, xpAwarded: 0 });
  if (await isAdminPreview(req, ctx.admin, ctx.userId)) return json({ ok: true, xpAwarded: 0, preview: true });
  const { data, error } = await ctx.admin.rpc("record_practice_attempt", { p_user_id: ctx.userId, p_lab: "learn", p_exercise_id: id, p_variant: 0, p_percent: 100, p_passed: true, p_result: { course: found.course }, p_work: answers, p_insight: null, p_xp: LESSON_XP });
  if (error) {
    console.error("[learn] record failed", error.message);
    await ctx.admin.from("error_log").insert({ source: "learn", message: error.message.slice(0, 500), user_id: ctx.userId, details: { lesson: id } });
    return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  const row = (Array.isArray(data) ? data[0] : data) as { xp_awarded: number } | null;
  return json({ ok: true, xpAwarded: row?.xp_awarded ?? 0 });
}
