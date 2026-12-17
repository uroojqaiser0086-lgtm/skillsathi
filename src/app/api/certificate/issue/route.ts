// POST /api/certificate/issue { courseId } → { id }
// Course certificate rule (lib/certRule): every Learn lesson done AND every graded practice lesson
// passed. The Learn lessons live in code, so this route checks them here, then asks the database
// (issue_certificate_for, service role only, which checks the graded practice) to issue it.
import { NextResponse } from "next/server";
import { learnFor } from "@content/learn";
import { getRequestUser } from "@/lib/server/auth";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { courseId } = (await req.json().catch(() => ({}))) as { courseId?: string };
  if (!courseId || !/^[0-9a-f-]{36}$/i.test(courseId)) return NextResponse.json({ error: "Missing course" }, { status: 400 });

  const sb = user.client;
  const { data: course } = await sb.from("courses").select("slug").eq("id", courseId).maybeSingle();
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const ids = (learnFor(course.slug as string)?.modules ?? []).flatMap((m) => m.lessons.map((l) => l.id));
  if (ids.length) {
    const { data: done } = await sb.from("practice_attempts").select("exercise_id").eq("user_id", user.id).eq("lab", "learn").eq("passed", true).in("exercise_id", ids).limit(2000);
    const have = new Set((done ?? []).map((r) => r.exercise_id as string));
    const left = ids.filter((id) => !have.has(id)).length;
    if (left) return NextResponse.json({ error: `Finish every lesson in this course first (${ids.length - left} of ${ids.length} done).` }, { status: 409 });
  }
  // issue_certificate_for (service role only) checks the graded practice and records rule = 'full'.
  // Learners cannot call it, so the Learn-lesson check above cannot be skipped.
  const admin = createAdminSupabase();
  if (admin) {
    const r = await admin.rpc("issue_certificate_for", { p_user: user.id, p_course_id: courseId });
    if (!r.error) return NextResponse.json({ id: r.data as string });
    // before the certificate migration runs, the function does not exist yet: use the old path
    if (r.error.code !== "PGRST202" && !/issue_certificate_for/.test(r.error.message)) return NextResponse.json({ error: r.error.message }, { status: 409 });
  }
  const { data, error } = await sb.rpc("issue_certificate", { p_course_id: courseId });
  if (error) return NextResponse.json({ error: error.message }, { status: 409 });
  return NextResponse.json({ id: data as string });
}
