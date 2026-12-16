// POST /api/freelance/mentor
// Sathi in the Freelancing Lab: one AI answer about the learner's OWN profile, gig, job and
// proposal. With { proposalId } it reviews a submitted proposal and saves the feedback on it.
// Guarded like every AI feature (feature "tutor", shared with the Marketing Mentor): monthly
// allowance per plan, the per-minute limit, the app-wide daily cap, and a request id.
import { randomUUID } from "node:crypto";
import { getJob } from "@content/freelance";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { callFreelanceMentor, freelanceMentorConfigured } from "@/lib/server/mentor";
import { context, json, loadProfile, MSG, readBody } from "@/lib/server/freelance";
import { FL_MENTOR_MAX_QUESTION, FL_MENTOR_PAGES, type FlMentorPage, type FlMentorResponse } from "@/lib/freelance/api";
import { sanitizeGig, sanitizeProfile, sanitizeProposal, type FlProposalInput, type OutcomeKind } from "@/lib/freelance/model";
import { freelanceMentorContext } from "@/lib/freelance/mentorContext";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OFFLINE = {
  en: "Sathi is offline right now. You can keep working; the instant checks on each page still work.",
  ur: "Sathi abhi offline hai. Aap kaam jari rakhein; har page ke instant checks ab bhi chal rahe hain.",
};
const FAILED = { en: "Sathi couldn't answer. Please try again.", ur: "Sathi jawab nahi de saka. Dobara koshish karein." };
const REVIEW_Q = "Review my proposal for this job. What works, what's missing for this client, and the one change that would help most?";

export async function POST(req: Request) {
  const b = await readBody(req, 50_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const review = isUuid(body.proposalId);
  const question = review ? REVIEW_Q : typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return json<FlMentorResponse>({ ok: false, code: "bad_request", message: { en: "Type a question first.", ur: "Pehle sawal likhein." } }, 400);
  if (question.length > FL_MENTOR_MAX_QUESTION)
    return json<FlMentorResponse>({ ok: false, code: "bad_request", message: { en: `Keep questions under ${FL_MENTOR_MAX_QUESTION} characters.`, ur: `Sawal ${FL_MENTOR_MAX_QUESTION} characters se chhota rakhein.` } }, 400);
  if (body.requestId !== undefined && !isUuid(body.requestId)) return json<FlMentorResponse>({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";
  const page: FlMentorPage = review ? "proposal" : FL_MENTOR_PAGES.includes(body.page as FlMentorPage) ? (body.page as FlMentorPage) : "dashboard";

  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo || !freelanceMentorConfigured()) return json<FlMentorResponse>({ ok: false, code: "mentor_offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;

  // What Sathi sees: the saved profile (or unsaved edits on the profile page), the gig being
  // edited, the job, and the proposal draft, or a submitted proposal from the database.
  const saved = await loadProfile(ctx);
  const profile = page === "profile" && body.profile ? sanitizeProfile(body.profile) : saved;
  let job = typeof body.jobSlug === "string" ? getJob(body.jobSlug) ?? null : null;
  let proposal: FlProposalInput | null = null;
  let submitted: { outcome: OutcomeKind | null; revealed: boolean } | undefined;
  if (review) {
    const { data: row } = await admin.from("freelance_proposals").select("job_slug, proposal, outcome, reveal_at").eq("id", body.proposalId as string).eq("user_id", userId).maybeSingle();
    if (!row) return json<FlMentorResponse>({ ok: false, code: "not_found", message: { en: "Proposal not found.", ur: "Proposal nahi mila." } }, 404);
    job = getJob(row.job_slug) ?? null;
    proposal = row.proposal as FlProposalInput;
    const revealed = new Date(row.reveal_at).getTime() <= Date.now();
    submitted = { outcome: revealed ? (row.outcome as OutcomeKind) : null, revealed };
  } else if (job && body.proposal) {
    proposal = sanitizeProposal(body.proposal, job.screening.length, profile?.portfolio.map((p) => p.id) ?? []);
  }
  const gig = page === "gig" && body.gig ? sanitizeGig(body.gig) : null;

  const { data: prof } = await admin.from("profiles").select("plan, is_admin").eq("id", userId).single();
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) {
    const message =
      res.code === "limit_reached"
        ? {
            en: `You have used all ${limit} Sathi questions for this month. They reset on the 1st. The instant checks still work.`,
            ur: `Aap is mahine ke saare ${limit} Sathi sawal use kar chuke hain. Yeh 1 tareekh ko reset honge. Instant checks ab bhi chalte hain.`,
          }
        : res.message;
    const code = res.code === "bad_request" ? "bad_request" : res.code;
    return json<FlMentorResponse>({ ok: false, code, message, retryAfterS: res.retryAfterS, usage: res.used !== undefined ? { used: res.used, limit } : undefined }, res.status);
  }
  if (res.repeated) return json<FlMentorResponse>({ ok: false, code: "duplicate", message: { en: "This question is already being answered.", ur: "Is sawal ka jawab pehle se aa raha hai." } }, 409);

  const contextText = freelanceMentorContext({ page, profile, gig, job, proposal, submitted });
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is { role: string; text: string } => !!h && typeof h === "object" && typeof (h as Record<string, unknown>).text === "string")
    .filter((h) => h.role === "you" || h.role === "mentor")
    .slice(-6)
    .map((h) => `${h.role === "you" ? "Learner" : "Sathi"}: ${h.text.slice(0, 600)}`)
    .join("\n");
  const call = await callFreelanceMentor({ question, lang, page, mode: review ? "review" : "chat", context: contextText, history: review ? "" : history });

  if (!call.ok) {
    await releaseAi(admin, requestId, `mentor_${call.kind}`);
    await admin.from("error_log").insert({ source: "freelance-mentor", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, raw: call.raw ?? null, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({
      user_id: userId,
      feature: "tutor",
      reservation_id: requestId,
      status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error",
      error: call.error,
      latency_ms: call.latencyMs,
    });
    return json<FlMentorResponse>({ ok: false, code: "mentor_failed", message: FAILED, usage: { used: res.used, limit } }, 502);
  }

  const { data: committed, error: commitErr } = await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  if (commitErr) console.error("[freelance-mentor] commit failed (reservation will expire)", commitErr.message);
  const used = (committed as { used?: number } | null)?.used ?? res.used + 1;

  if (review) {
    const { error: upErr } = await admin.from("freelance_proposals").update({ ai_feedback: call.reply.slice(0, 6000), updated_at: new Date().toISOString() }).eq("id", body.proposalId as string).eq("user_id", userId);
    if (upErr) console.error("[freelance-mentor] could not save review", upErr.message);
  }

  const inputTokens = Math.round((call.meta.inputChars ?? contextText.length + question.length + 2500) / 4);
  const outputTokens = Math.round((call.meta.outputChars ?? call.reply.length) / 4);
  const cost = costOf(inputTokens, outputTokens);
  const { error: logErr } = await admin.from("ai_evaluation_logs").insert({
    user_id: userId,
    feature: "tutor",
    reservation_id: requestId,
    status: "success",
    model: AI_MODEL_NAME,
    tokens: inputTokens + outputTokens,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    tokens_estimated: true,
    estimated_cost: cost.commercialCost,
    actual_cost: cost.actualCost,
    commercial_cost_est: cost.commercialCost,
    latency_ms: call.latencyMs,
    prompt_version: call.meta.promptVersion,
    n8n_execution_id: call.meta.executionId,
  });
  if (logErr) console.error("[freelance-mentor] could not write ai log", logErr.message);

  return json<FlMentorResponse>({ ok: true, reply: call.reply, usage: { used, limit } });
}
