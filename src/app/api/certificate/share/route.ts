// After a learner claims a certificate, ask the n8n "SkillSathi - Certificate post" workflow
// to write a LinkedIn post and a Roman Urdu WhatsApp message, and store them on the certificate.
// If n8n is not set up or fails, a simple template is stored instead.
import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/server/auth";
import { n8nUrl } from "@/lib/server/n8nAuth";
import { createAdminSupabase } from "@/lib/supabase/server";
import { certKind, certShareText } from "@/lib/certRule";

type Share = { linkedin: string; whatsapp: string; source: "n8n" | "template" };

// Worded by the certificate rule (lib/certRule) so it never claims more than the certificate does.
function template(name: string, course: string, lessons: number, score: number | null, issuedAt: string): Share {
  return { ...certShareText(certKind(issuedAt), name.split(" ")[0], course, lessons, score), source: "template" };
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const admin = createAdminSupabase();
  if (!admin) return NextResponse.json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id) return NextResponse.json({ error: "Missing certificate id" }, { status: 400 });

  const { data: cert } = await admin.from("certificates").select("id, user_id, full_name, score, share_text, course_id, issued_at").eq("id", id).maybeSingle();
  if (!cert || cert.user_id !== user.id) return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  if (cert.share_text) return NextResponse.json({ ok: true, share: cert.share_text });

  const { data: course } = await admin.from("courses").select("name").eq("id", cert.course_id).single();
  const courseName = (course?.name as { en: string } | undefined)?.en ?? "a SkillSathi course";
  const { count: lessons } = await admin.from("lessons").select("id, modules!inner(course_id)", { count: "exact", head: true }).eq("modules.course_id", cert.course_id);

  let share: Share = template(cert.full_name, courseName, lessons ?? 0, cert.score, cert.issued_at);
  const url = n8nUrl("N8N_SHARE_URL", "skillsathi-share");
  const key = process.env.N8N_API_KEY;
  if (url && key) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": key },
        body: JSON.stringify({ name: cert.full_name, course: courseName, score: cert.score, lessons: lessons ?? 0, achievement: certKind(cert.issued_at) === "full" ? "completed every lesson and passed the graded practice" : "passed the graded practice lessons only (do not say they finished or completed the course)" }),
        signal: AbortSignal.timeout(25_000),
      });
      const j = (await r.json().catch(() => null)) as { linkedin?: unknown; whatsapp?: unknown } | null;
      if (r.ok && typeof j?.linkedin === "string" && typeof j?.whatsapp === "string" && j.linkedin.trim()) {
        share = { linkedin: j.linkedin.trim().slice(0, 1500), whatsapp: j.whatsapp.trim().slice(0, 600), source: "n8n" };
      } else {
        await admin.from("error_log").insert({ user_id: user.id, source: "n8n-share", message: `Bad reply from share workflow (HTTP ${r.status})` });
      }
    } catch (e) {
      await admin.from("error_log").insert({ user_id: user.id, source: "n8n-share", message: e instanceof Error ? e.message : String(e) });
    }
  }
  await admin.from("certificates").update({ share_text: share }).eq("id", cert.id);
  return NextResponse.json({ ok: true, share });
}
