// POST /api/plan { plan: "free" | "premium" }
// TEST MODE ONLY: switches the signed-in user's plan without payment.
// Users cannot change their plan directly in the database; only this server route can.
import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/server/auth";
import { createAdminSupabase } from "@/lib/supabase/server";
import { isSupabaseMode } from "@/lib/mode";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSupabaseMode) return NextResponse.json({ error: "Not available in demo mode" }, { status: 400 });
  if (process.env.NEXT_PUBLIC_ALLOW_TEST_UPGRADE === "false") return NextResponse.json({ error: "Test-mode upgrades are switched off" }, { status: 403 });
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const plan = body?.plan;
  if (plan !== "free" && plan !== "premium") return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
  const admin = createAdminSupabase();
  if (!admin) return NextResponse.json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });
  const { error } = await admin.from("profiles").update({ plan }).eq("id", user.id);
  if (error) {
    await admin.from("error_log").insert({ source: "plan", message: error.message, user_id: user.id });
    return NextResponse.json({ error: "Could not change plan" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, plan });
}
