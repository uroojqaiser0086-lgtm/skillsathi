// GET /api/admin/export?type=learners|questions|labs|courses&course=slug&days=30
// CSV downloads for the admin console. Admins only (checked on the server); every export is audited.
// Contains no passwords, tokens or private notes.
import { audit, requireAdmin } from "@/lib/server/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Bi = { en: string; ur: string };
const en = (v: unknown) => (v && typeof v === "object" ? ((v as Bi).en ?? "") : String(v ?? ""));
const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // quote, and stop spreadsheet formulas from user text
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (head: string[], rows: unknown[][]) => [head, ...rows].map((r) => r.map(cell).join(",")).join("\n") + "\n";

export async function GET(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return new Response("Admins only", { status: 403 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "";
  const days = Math.min(3650, Math.max(1, Number(url.searchParams.get("days")) || 30));
  const course = (url.searchParams.get("course") ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 60);
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { db } = ctx;
  let body = "";
  if (type === "learners") {
    const [profiles, stats, picks] = await Promise.all([
      db.from("profiles").select("id, full_name, email, plan, is_admin, suspended, created_at").limit(50000),
      db.from("user_statistics").select("user_id, total_xp, lessons_completed, current_streak, longest_streak, last_active_date").limit(50000),
      db.from("user_courses").select("user_id, course_slug, confidence, active").limit(50000),
    ]);
    const st = new Map((stats.data ?? []).map((s) => [s.user_id, s]));
    const rows = (profiles.data ?? [])
      .filter((p) => !course || (picks.data ?? []).some((c) => c.user_id === p.id && c.course_slug === course && c.active))
      .map((p) => {
        const s = st.get(p.id);
        const cs = (picks.data ?? []).filter((c) => c.user_id === p.id && c.active).map((c) => `${c.course_slug}(${c.confidence})`).join(" ");
        return [p.full_name, p.email, p.plan, p.is_admin ? "yes" : "", p.suspended ? "yes" : "", p.created_at.slice(0, 10), s?.total_xp ?? 0, s?.lessons_completed ?? 0, s?.current_streak ?? 0, s?.longest_streak ?? 0, s?.last_active_date ?? "", cs];
      });
    body = csv(["name", "email", "plan", "admin", "suspended", "joined", "xp", "lessons_completed", "current_streak", "longest_streak", "last_active", "courses"], rows);
  } else if (type === "questions" || type === "courses") {
    const [courses, modules, lessons, exercises] = await Promise.all([
      db.from("courses").select("id, slug, name"),
      db.from("modules").select("id, course_id"),
      db.from("lessons").select("id, module_id, title"),
      db.from("exercises").select("id, lesson_id, slug, check_type, question"),
    ]);
    const cBy = new Map((courses.data ?? []).map((c) => [c.id, c]));
    const mBy = new Map((modules.data ?? []).map((m) => [m.id, m]));
    const lBy = new Map((lessons.data ?? []).map((l) => [l.id, l]));
    const courseOf = (lessonId: string) => cBy.get(mBy.get(lBy.get(lessonId)?.module_id)?.course_id);
    const ex = (exercises.data ?? []).filter((e) => !course || courseOf(e.lesson_id)?.slug === course);
    const { data: subs } = ex.length ? await db.from("exercise_submissions").select("exercise_id, user_id, verdict, score").in("exercise_id", ex.map((e) => e.id)).gte("created_at", since).limit(100000) : { data: [] };
    if (type === "questions") {
      body = csv(["course", "lesson", "question_slug", "type", "question", "answers", "learners", "correct", "partly", "incorrect", "unsure", "average_score"], ex.map((e) => {
        const s = (subs ?? []).filter((x) => x.exercise_id === e.id);
        const sc = s.filter((x) => x.score !== null);
        return [courseOf(e.lesson_id)?.slug, en(lBy.get(e.lesson_id)?.title), e.slug, e.check_type, en(e.question), s.length, new Set(s.map((x) => x.user_id)).size, ...["correct", "partly", "incorrect", "unsure"].map((v) => s.filter((x) => x.verdict === v).length), sc.length ? Math.round(sc.reduce((a, x) => a + Number(x.score), 0) / sc.length) : ""];
      }));
    } else {
      const [picks, certs] = await Promise.all([db.from("user_courses").select("course_slug, active").limit(50000), db.from("certificates").select("course_id, issued_at").limit(50000)]);
      body = csv(["course", "enrolled", "answers_in_period", "learners_in_period", "certificates_total", "certificates_in_period"], (courses.data ?? []).filter((c) => !course || c.slug === course).map((c) => {
        const ids = new Set(ex.filter((e) => courseOf(e.lesson_id)?.id === c.id).map((e) => e.id));
        const s = (subs ?? []).filter((x) => ids.has(x.exercise_id));
        const cc = (certs.data ?? []).filter((x) => x.course_id === c.id);
        return [c.slug, (picks.data ?? []).filter((p) => p.course_slug === c.slug && p.active).length, s.length, new Set(s.map((x) => x.user_id)).size, cc.length, cc.filter((x) => x.issued_at >= since).length];
      }));
    }
  } else if (type === "labs") {
    const { data } = await db.from("practice_attempts").select("lab, exercise_id, user_id, percent, passed").gte("created_at", since).limit(100000);
    const by = new Map<string, { lab: string; id: string; n: number; users: Set<string>; pass: number; sum: number }>();
    for (const a of data ?? []) {
      const k = `${a.lab}:${a.exercise_id}`;
      const r = by.get(k) ?? { lab: a.lab, id: a.exercise_id, n: 0, users: new Set<string>(), pass: 0, sum: 0 };
      r.n++;
      r.users.add(a.user_id);
      if (a.passed) r.pass++;
      r.sum += Number(a.percent ?? 0);
      by.set(k, r);
    }
    body = csv(["lab", "exercise", "attempts", "learners", "passed", "pass_rate_percent", "average_percent"], [...by.values()].sort((a, b) => b.n - a.n).map((r) => [r.lab, r.id, r.n, r.users.size, r.pass, Math.round((r.pass / r.n) * 100), Math.round(r.sum / r.n)]));
  } else {
    return new Response("Unknown export", { status: 400 });
  }
  await audit(ctx, "analytics.export", "export", type, { course: course || "all", days });
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="skillsathi-${type}-${course || "all"}-${days}d.csv"`, "Cache-Control": "no-store" } });
}
