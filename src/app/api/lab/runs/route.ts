// POST /api/lab/runs  { requestId, challengeSlug, businessSlug, config }
// Launches a SIMULATED Facebook Ads campaign. Nothing is published and no money is spent:
// the server cleans and checks the campaign, recomputes the results with the same engine
// the browser uses, saves the run and awards XP through record_lab_run().
import { isAdminPreview } from "@/lib/server/preview";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { pkDate } from "@/lib/dates";
import { isSupabaseMode } from "@/lib/mode";
import { isUuid } from "@/lib/server/aiGuard";
import { getRequestUser } from "@/lib/server/auth";
import { createAdminSupabase } from "@/lib/supabase/server";
import { prepareRun } from "@/lib/lab/runLab";
import type { LabRunResponse } from "@/lib/lab/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: LabRunResponse, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: { requestId?: unknown; challengeSlug?: unknown; businessSlug?: unknown; config?: unknown };
  try {
    const text = await req.text();
    if (text.length > 40_000) return json({ ok: false, code: "bad_request", message: { en: "Request too large.", ur: "Request bohat bari hai." } }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  }
  if (body.requestId !== undefined && !isUuid(body.requestId)) return json({ ok: false, code: "bad_request", message: { en: "Invalid request.", ur: "Ghalat request." } }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();

  const prep = prepareRun(body.challengeSlug, body.businessSlug, body.config, pkDate());
  if (!prep.ok) return json({ ok: false, code: prep.code, message: prep.message, issues: prep.issues }, 400);

  const base = { runId: requestId, config: prep.config, result: prep.result, analysis: prep.analysis, goals: prep.goals, goalMet: prep.goalMet };

  // Demo mode: no database; the browser keeps the run and the XP.
  if (!isSupabaseMode) return json({ ok: true, ...base, xpAwarded: prep.xp, duplicate: false });

  const user = await getRequestUser(req);
  if (!user) return json({ ok: false, code: "unauthorized", message: { en: "Please log in again.", ur: "Dobara log in karein." } }, 401);
  const admin = createAdminSupabase();
  if (!admin) {
    console.error("[lab] SUPABASE_SERVICE_ROLE_KEY is not set");
    return json({ ok: false, code: "save_failed", message: { en: "We could not save this run. Please try again.", ur: "Yeh run save nahi ho saka. Dobara koshish karein." } }, 500);
  }

  // Admin Preview: show the result but save nothing (no run, XP or streak).
  if (await isAdminPreview(req, admin, user.id)) return json({ ok: true, ...base, xpAwarded: 0, duplicate: false, preview: true });

  const { data, error } = await admin.rpc("record_lab_run", {
    p_request_id: requestId,
    p_user_id: user.id,
    p_platform: prep.challenge.platform,
    p_challenge_slug: prep.challenge.slug,
    p_business_slug: prep.business.slug,
    p_config: prep.config,
    p_metrics: prep.result,
    p_quality: prep.result.quality,
    p_goal_met: prep.goalMet,
    p_xp: prep.xp,
    p_sim_version: prep.result.version,
  });
  if (error) {
    await admin.from("error_log").insert({ source: "lab", message: "record_lab_run failed: " + error.message, user_id: user.id, details: { request_id: requestId } });
    return json({ ok: false, code: "save_failed", message: { en: "We could not save this run. Please try again.", ur: "Yeh run save nahi ho saka. Dobara koshish karein." } }, 500);
  }
  const saved = data as { run_id: string; xp_awarded: number; duplicate: boolean };
  return json({ ok: true, ...base, runId: saved.run_id, xpAwarded: saved.xp_awarded, duplicate: saved.duplicate });
}
