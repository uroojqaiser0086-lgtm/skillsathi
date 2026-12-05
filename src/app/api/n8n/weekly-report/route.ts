// The n8n "SkillSathi - Weekly report" workflow posts its AI-written summary here.
import { NextResponse } from "next/server";
import { isFromN8n } from "@/lib/server/n8nAuth";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (!isFromN8n(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = createAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });
  let body: { summary?: unknown; stats?: { period?: { start?: string; end?: string } } & Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send JSON" }, { status: 400 });
  }
  const summary = typeof body.summary === "string" ? body.summary.trim().slice(0, 4000) : "";
  const stats = body.stats && typeof body.stats === "object" ? body.stats : null;
  if (!summary || !stats?.period?.start || !stats.period.end) {
    return NextResponse.json({ error: "Need summary (text) and stats with period.start and period.end" }, { status: 400 });
  }
  const { data, error } = await sb
    .from("admin_reports")
    .insert({ summary, stats, period_start: stats.period.start, period_end: stats.period.end, source: "n8n" })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}
