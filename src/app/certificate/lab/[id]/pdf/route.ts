// GET /certificate/lab/<id>/pdf: a lab capstone certificate as a PDF (same visibility as the page).
import { certificatePdf, pdfResponse } from "@/lib/server/certPdf";
import { isSupabaseMode } from "@/lib/mode";
import { createAdminSupabase } from "@/lib/supabase/server";
import { LAB_META, type Lab } from "@/lib/portfolio/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseMode || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const admin = createAdminSupabase();
  if (!admin) return new Response("Not found", { status: 404 });
  const { data: c } = await admin.from("lab_certificates").select("id, full_name, lab, score, issued_at").eq("id", id).maybeSingle();
  if (!c) return new Response("Not found", { status: 404 });
  const origin = new URL(req.url).origin;
  const bytes = await certificatePdf({
    id: c.id,
    name: c.full_name,
    title: `${LAB_META[c.lab as Lab]?.label.en ?? c.lab} capstone`,
    line: "has passed the practical capstone of",
    details: [`Score ${c.score}%`],
    issuedAt: c.issued_at,
    verifyUrl: `${origin}/certificate/lab/${c.id}`,
  });
  return pdfResponse(bytes, `SkillSathi-capstone-${String(c.id).slice(0, 8)}.pdf`);
}
