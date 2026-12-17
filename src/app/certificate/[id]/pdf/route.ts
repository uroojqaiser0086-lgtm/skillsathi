// GET /certificate/<id>/pdf: the course certificate as a PDF (same visibility as the page).
import { certificatePdf, pdfResponse } from "@/lib/server/certPdf";
import { certKind, certWording } from "@/lib/certRule";
import { learnFor } from "@content/learn";
import { isSupabaseMode } from "@/lib/mode";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseMode || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const sb = await createServerSupabase();
  const { data } = await sb.rpc("get_certificate", { p_id: id });
  const c = (Array.isArray(data) ? data[0] : data) as { id: string; full_name: string; course_name: { en: string }; course_slug: string; score: number | null; lessons: number; issued_at: string; rule?: string | null } | null;
  if (!c) return new Response("Not found", { status: 404 });
  const origin = new URL(req.url).origin;
  const bytes = await certificatePdf({
    id: c.id,
    name: c.full_name,
    title: c.course_name.en,
    ...(() => {
      const w = certWording(certKind(c.issued_at, c.rule), c.lessons, learnFor(c.course_slug)?.modules.reduce((a, m) => a + m.lessons.length, 0) ?? 0);
      return { line: w.line, details: [...w.facts, ...(c.score != null ? [`Average score ${c.score}%`] : [])] };
    })(),
    issuedAt: c.issued_at,
    verifyUrl: `${origin}/certificate/${c.id}`,
  });
  return pdfResponse(bytes, `SkillSathi-certificate-${c.id.slice(0, 8)}.pdf`);
}
