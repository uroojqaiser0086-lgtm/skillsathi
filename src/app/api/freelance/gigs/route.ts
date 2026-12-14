// POST /api/freelance/gigs  { action: "save" | "publish" | "unpublish" | "delete", id?, gig? }
// Simulated Fiverr gigs. "Publish" only makes the gig live inside SkillSathi; nothing is posted
// to any real platform. Publishing needs a gig with no blocking errors and pays XP once per gig
// (for up to 3 gigs).
import { randomUUID } from "node:crypto";
import { isAdminPreview } from "@/lib/server/preview";
import { context, json, logError, MSG, readBody } from "@/lib/server/freelance";
import { isUuid } from "@/lib/server/aiGuard";
import { LIMITS, sanitizeGig, type FlGig, type FlGigRecord, type FlGigStatus } from "@/lib/freelance/model";
import { checkGig } from "@/lib/freelance/gigCheck";
import { FL_XP } from "@/lib/freelance/xp";
import type { GigResponse } from "@/lib/freelance/api";
import { gigFromRow } from "@/lib/freelance/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Row = { id: string; status: FlGigStatus; gig: FlGig; score: number; published_at: string | null; created_at: string; updated_at: string };
const toRecord = (r: Row): FlGigRecord => gigFromRow(r);
const NOT_FOUND = { en: "That gig doesn't exist.", ur: "Yeh gig maujood nahi." };

export async function POST(req: Request) {
  const b = await readBody(req, 40_000);
  if (!b.ok) return b.res;
  const action = String(b.body.action);
  if (!["save", "publish", "unpublish", "delete"].includes(action)) return json<GigResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  if (b.body.id !== undefined && !isUuid(b.body.id)) return json<GigResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const id = isUuid(b.body.id) ? b.body.id.toLowerCase() : null;
  if (action !== "save" && !id) return json<GigResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);

  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  const now = new Date().toISOString();

  // Demo mode: validate and return; the browser keeps the gig.
  if (ctx.demo) {
    if (action === "delete" || action === "unpublish") return json<GigResponse>({ ok: true, record: null, xpAwarded: 0 });
    const gig = sanitizeGig(b.body.gig);
    const report = checkGig(gig);
    if (action === "publish" && report.errors.length) return json<GigResponse>({ ok: false, code: "invalid_gig", message: { en: "Fix the highlighted items before publishing.", ur: "Publish se pehle nishan zada cheezein theek karein." }, issues: report.errors }, 400);
    const record: FlGigRecord = { id: id ?? randomUUID(), status: action === "publish" ? "published" : "draft", gig, score: report.score, publishedAt: action === "publish" ? now : null, createdAt: now, updatedAt: now };
    return json<GigResponse>({ ok: true, record, xpAwarded: action === "publish" ? FL_XP.gigPublished : 0 });
  }

  const { admin, userId } = ctx;
  let existing: Row | null = null;
  if (id) {
    const { data } = await admin.from("freelance_gigs").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
    existing = (data as Row | null) ?? null;
    // An id that isn't this learner's (or doesn't exist) is never created or overwritten.
    if (!existing) return json<GigResponse>({ ok: false, code: "not_found", message: NOT_FOUND }, 404);
  }

  if (action === "delete") {
    const { error } = await admin.from("freelance_gigs").delete().eq("id", id!).eq("user_id", userId);
    if (error) return json<GigResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
    return json<GigResponse>({ ok: true, record: null, xpAwarded: 0 });
  }
  if (action === "unpublish") {
    const { data, error } = await admin.from("freelance_gigs").update({ status: "paused", updated_at: now }).eq("id", id!).eq("user_id", userId).select("*").single();
    if (error) return json<GigResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
    return json<GigResponse>({ ok: true, record: toRecord(data as Row), xpAwarded: 0 });
  }

  const gig = b.body.gig === undefined && existing ? existing.gig : sanitizeGig(b.body.gig);
  const report = checkGig(gig);
  const goingLive = action === "publish" || existing?.status === "published";
  if (goingLive && report.errors.length) {
    return json<GigResponse>(
      { ok: false, code: "invalid_gig", message: { en: "Fix the highlighted items before publishing.", ur: "Publish se pehle nishan zada cheezein theek karein." }, issues: report.errors },
      400,
    );
  }

  if (!existing) {
    const { count } = await admin.from("freelance_gigs").select("id", { count: "exact", head: true }).eq("user_id", userId);
    if ((count ?? 0) >= LIMITS.gigsPerUser)
      return json<GigResponse>({ ok: false, code: "limit_reached", message: { en: `You can keep up to ${LIMITS.gigsPerUser} gigs. Delete one to add another.`, ur: `Aap ${LIMITS.gigsPerUser} gigs tak rakh sakte hain. Nayi ke liye ek delete karein.` } }, 400);
  }
  const status: FlGigStatus = action === "publish" ? "published" : (existing?.status ?? "draft");
  const row = {
    id: id ?? randomUUID(),
    user_id: userId,
    status,
    gig,
    score: report.score,
    published_at: action === "publish" ? (existing?.published_at ?? now) : (existing?.published_at ?? null),
    updated_at: now,
  };
  const { data, error } = existing
    ? await admin.from("freelance_gigs").update(row).eq("id", row.id).eq("user_id", userId).select("*").single()
    : await admin.from("freelance_gigs").insert(row).select("*").single();
  if (error) {
    await logError(ctx, "gig save failed: " + error.message);
    return json<GigResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  let xp = 0;
  if (action === "publish" && !(await isAdminPreview(req, admin, userId))) {
    const { data: x, error: xpErr } = await admin.rpc("award_freelance_xp", { p_user_id: userId, p_kind: "gig_published", p_ref: row.id, p_xp: FL_XP.gigPublished });
    if (xpErr) await logError(ctx, "gig xp failed: " + xpErr.message);
    else xp = Number(x ?? 0);
  }
  return json<GigResponse>({ ok: true, record: toRecord(data as Row), xpAwarded: xp });
}
