// POST /api/freelance/proposals
//   { action: "submit", requestId, proposal }   submit a proposal to a simulated job
//   { action: "withdraw", id }                  withdraw it (lets the learner apply again)
// The server scores the proposal against the job and the learner's SAVED profile, decides the
// simulated client reply, and saves everything with XP in one transaction. Nothing is sent to
// any real client or platform.
import { isAdminPreview } from "@/lib/server/preview";
import { getJob, isScam } from "@content/freelance";
import { context, json, loadProfile, logError, MSG, readBody } from "@/lib/server/freelance";
import { isUuid } from "@/lib/server/aiGuard";
import { sanitizeProposal } from "@/lib/freelance/model";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { checkProposal } from "@/lib/freelance/proposalCheck";
import { decideOutcome } from "@/lib/freelance/outcome";
import { proposalXp } from "@/lib/freelance/xp";
import type { FlProposalRecord, ProposalResponse } from "@/lib/freelance/api";
import { proposalFromRow } from "@/lib/freelance/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROFILE_FIRST = {
  en: "Complete your freelancer profile first: a title, an overview and at least 3 skills. Clients look at it before they read your proposal.",
  ur: "Pehle apni freelancer profile mukammal karein: title, overview aur kam az kam 3 skills. Clients proposal parhne se pehle profile dekhte hain.",
};

export async function POST(req: Request) {
  const b = await readBody(req, 50_000);
  if (!b.ok) return b.res;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;

  if (b.body.action === "withdraw") {
    if (!isUuid(b.body.id)) return json<ProposalResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    if (ctx.demo) return json<ProposalResponse>({ ok: true, withdrawn: b.body.id });
    const { data, error } = await ctx.admin
      .from("freelance_proposals")
      .update({ status: "withdrawn", updated_at: new Date().toISOString() })
      .eq("id", b.body.id)
      .eq("user_id", ctx.userId)
      .select("id");
    if (error) return json<ProposalResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
    if (!data?.length) return json<ProposalResponse>({ ok: false, code: "not_found", message: { en: "Proposal not found.", ur: "Proposal nahi mila." } }, 404);
    return json<ProposalResponse>({ ok: true, withdrawn: b.body.id });
  }

  if (b.body.action !== "submit" || !isUuid(b.body.requestId)) return json<ProposalResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const requestId = b.body.requestId.toLowerCase();
  const rawJob = (b.body.proposal as { jobSlug?: unknown } | undefined)?.jobSlug;
  const job = typeof rawJob === "string" ? getJob(rawJob) : undefined;
  if (!job) return json<ProposalResponse>({ ok: false, code: "bad_request", message: { en: "Unknown job.", ur: "Na-maloom job." } }, 400);
  if (isScam(job)) {
    // A practice scam listing: applying is the lesson. Record it (once) and explain.
    if (!ctx.demo) await ctx.admin.from("freelance_safety").upsert({ user_id: ctx.userId, job_slug: job.slug, action: "applied", correct: false }, { onConflict: "user_id,job_slug", ignoreDuplicates: true });
    return json<ProposalResponse>({ ok: false, code: "scam", message: { en: `Careful! This was a scam listing. ${job.scam.lesson.en} Warning signs: ${job.scam.signs.map((x) => x.en).join("; ")}.`, ur: `Khabardar! Yeh scam listing thi. ${job.scam.lesson.ur} Nishaniyan: ${job.scam.signs.map((x) => x.ur).join("; ")}.` } }, 400);
  }

  const profile = await loadProfile(ctx, b.body.profile);
  if (!profile || !profile.title || profile.overview.length < 50 || profile.skills.length < 3) return json<ProposalResponse>({ ok: false, code: "profile_needed", message: PROFILE_FIRST }, 400);

  const proposal = sanitizeProposal(b.body.proposal, job.screening.length, profile.portfolio.map((p) => p.id));
  const report = checkProposal(proposal, job, profile);
  if (report.errors.length) return json<ProposalResponse>({ ok: false, code: "invalid_proposal", message: report.errors[0], errors: report.errors }, 400);

  const pReport = checkProfile(profile);
  const outcome = decideOutcome(`${requestId}:${job.slug}`, job, report, profile, pReport.quality);
  const xp = proposalXp(report.total);
  const detail = { reasons: outcome.reasons, chance: outcome.chance, competitors: outcome.competitors, version: outcome.version };
  const now = Date.now();

  // Admin Preview: show the outcome like demo mode, but save nothing (no proposal, XP or streak).
  const preview = !ctx.demo && (await isAdminPreview(req, ctx.admin, ctx.userId));
  if (ctx.demo || preview) {
    const record: FlProposalRecord = {
      id: requestId,
      jobSlug: job.slug,
      status: "submitted",
      proposal,
      report,
      score: report.total,
      outcome: outcome.kind,
      outcomeDetail: detail,
      clientMessage: outcome.message,
      revealAt: new Date(now + outcome.revealSeconds * 1000).toISOString(),
      aiFeedback: null,
      xpAwarded: preview ? 0 : xp.base + xp.bonus,
      createdAt: new Date(now).toISOString(),
    };
    return json<ProposalResponse>({ ok: true, record, duplicate: false });
  }

  const { data, error } = await ctx.admin.rpc("record_freelance_proposal", {
    p_request_id: requestId,
    p_user_id: ctx.userId,
    p_job_slug: job.slug,
    p_proposal: proposal,
    p_report: report,
    p_score: report.total,
    p_outcome: outcome.kind,
    p_outcome_detail: detail,
    p_reveal_seconds: outcome.revealSeconds,
    p_client_message: outcome.message,
    p_xp_base: xp.base,
    p_xp_bonus: xp.bonus,
  });
  if (error) {
    await logError(ctx, "record_freelance_proposal failed: " + error.message, { request_id: requestId });
    return json<ProposalResponse>({ ok: false, code: "save_failed", message: MSG.save }, 500);
  }
  const saved = data as { proposal_id: string | null; xp_awarded: number; duplicate: boolean; already_applied: boolean };
  if (saved.already_applied)
    return json<ProposalResponse>({ ok: false, code: "already_applied", message: { en: "You've already applied to this job. Withdraw that proposal first if you want to send a new one.", ur: "Aap is job par pehle apply kar chuke hain. Naya bhejna ho to pehle purana withdraw karein." } }, 409);

  const { data: row } = await ctx.admin.from("freelance_proposals").select("*").eq("id", saved.proposal_id!).single();
  const record = proposalFromRow(row as Record<string, unknown>, outcome.message);
  return json<ProposalResponse>({ ok: true, record, duplicate: saved.duplicate });
}
