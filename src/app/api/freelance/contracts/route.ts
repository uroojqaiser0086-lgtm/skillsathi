// POST /api/freelance/contracts
// The Freelancing Lab's contract flow after a client replies: start, interview, negotiate,
// deliver, handle a revision; payment, rating and review are calculated on the server.
// Supabase mode: state lives in freelance_contracts (the browser can't change it directly).
// Demo mode: the browser sends its stored state, the server computes the next step.
import { getArt, getJob, isScam } from "@content/freelance";
import { isAdminPreview } from "@/lib/server/preview";
import { isUuid } from "@/lib/server/aiGuard";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { CONTRACT_XP, complete, deliver, negotiate, respondRevision, scoreDelivery, startState, submitInterview, type ContractState, type NegAction, type Note, type RevisionChoice, type WorkRef } from "@/lib/freelance/contract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Row = { id: string; proposal_id: string; job_slug: string; stage: string; state: ContractState; rating: number | null; earnings_usd: number; created_at: string; updated_at: string };
const toRecord = (r: Row) => ({ id: r.id, proposalId: r.proposal_id, jobSlug: r.job_slug, stage: r.stage, state: r.state, rating: r.rating, earnings: Number(r.earnings_usd), createdAt: r.created_at, updatedAt: r.updated_at });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const b = await readBody(req, 120_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  const action = str(body.action, 20);

  // ------------------------------------------------------------ start
  if (action === "start") {
    if (!isUuid(body.proposalId)) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    let jobSlug: string;
    let outcome: string;
    let bid = 0;
    if (ctx.demo) {
      const p = body.demoProposal as { jobSlug?: string; outcome?: string; revealAt?: string; proposal?: { bid?: number } } | undefined;
      if (!p?.jobSlug) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
      jobSlug = p.jobSlug;
      outcome = String(p.outcome ?? "");
      bid = Number(p.proposal?.bid) || 0;
      if (p.revealAt && new Date(p.revealAt).getTime() > Date.now()) return json({ ok: false, code: "not_yet", message: { en: "The client hasn't replied yet.", ur: "Client ne abhi jawab nahi diya." } }, 400);
    } else {
      const { data: existing } = await ctx.admin.from("freelance_contracts").select("*").eq("user_id", ctx.userId).eq("proposal_id", body.proposalId as string).maybeSingle();
      if (existing) return json({ ok: true, contract: toRecord(existing as Row) });
      const { data: p } = await ctx.admin.from("freelance_proposals").select("job_slug, outcome, reveal_at, status, proposal").eq("id", body.proposalId as string).eq("user_id", ctx.userId).maybeSingle();
      if (!p || p.status !== "submitted") return json({ ok: false, code: "not_found", message: { en: "Proposal not found.", ur: "Proposal nahi mila." } }, 404);
      if (new Date(p.reveal_at).getTime() > Date.now()) return json({ ok: false, code: "not_yet", message: { en: "The client hasn't replied yet.", ur: "Client ne abhi jawab nahi diya." } }, 400);
      jobSlug = p.job_slug;
      outcome = p.outcome;
      bid = Number((p.proposal as { bid?: number })?.bid) || 0;
    }
    const job = getJob(jobSlug);
    if (!job || isScam(job)) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    if (outcome === "rejected") return json({ ok: false, code: "rejected", message: { en: "This client hired someone else. Try other jobs: rejection is normal, even for experts.", ur: "Is client ne kisi aur ko hire kiya. Doosri jobs try karein: inkaar aam hai, maahirin ke saath bhi." } }, 400);
    const st = startState(job, outcome === "more_info" ? job.followUp : job.interested);
    (st as ContractState & { bid?: number }).bid = bid;
    if (ctx.demo) return json({ ok: true, contract: { id: body.proposalId, proposalId: body.proposalId, jobSlug, stage: st.stage, state: st, rating: null, earnings: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } });
    const { data: row, error } = await ctx.admin.from("freelance_contracts").insert({ user_id: ctx.userId, proposal_id: body.proposalId, job_slug: jobSlug, stage: st.stage, state: st }).select("*").single();
    if (error || !row) return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
    return json({ ok: true, contract: toRecord(row as Row) });
  }

  // ------------------------------------------------------------ load the contract
  let row: Row | null = null;
  if (ctx.demo) {
    const d = body.demoContract as { id?: string; proposalId?: string; jobSlug?: string; state?: ContractState } | undefined;
    if (!d?.state || !d.jobSlug) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    row = { id: String(d.id), proposal_id: String(d.proposalId), job_slug: d.jobSlug, stage: d.state.stage, state: d.state, rating: null, earnings_usd: 0, created_at: "", updated_at: "" };
  } else {
    if (!isUuid(body.contractId)) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    const { data } = await ctx.admin.from("freelance_contracts").select("*").eq("id", body.contractId as string).eq("user_id", ctx.userId).maybeSingle();
    row = (data as Row) ?? null;
  }
  if (!row) return json({ ok: false, code: "not_found", message: { en: "Contract not found.", ur: "Contract nahi mila." } }, 404);
  const job = getJob(row.job_slug);
  if (!job) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  let st = row.state;
  let notes: Note[] = [];
  const xp: { kind: string; ref: string; xp: number }[] = [];
  const wrongStage = () => json({ ok: false, code: "wrong_stage", message: { en: "That step isn't available now.", ur: "Yeh qadam abhi dastiyab nahi." } }, 409);

  if (action === "interview") {
    if (st.stage !== "interview") return wrongStage();
    const raw = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Record<string, unknown>;
    const answers = Object.fromEntries(st.questions.map((q) => [q.id, str(raw[q.id], 1500)]));
    st = submitInterview(st, job, (st as ContractState & { bid?: number }).bid ?? 0, answers, row.id);
    if (st.stage === "negotiation") xp.push({ kind: "interview", ref: row.job_slug, xp: CONTRACT_XP.interview });
  } else if (action === "negotiate") {
    if (st.stage !== "negotiation") return wrongStage();
    const k = str(body.kind, 10);
    const a: NegAction | null = k === "accept" ? { kind: "accept" } : k === "counter" ? { kind: "counter", amount: Math.max(1, Math.min(100000, Number(body.amount) || 0)), reason: str(body.reason, 800) } : k === "scope" ? { kind: "scope", drop: str(body.drop, 200) } : null;
    if (!a) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    const res = negotiate(st, job, a);
    st = res.st;
    notes = res.notes;
  } else if (action === "deliver") {
    if (st.stage !== "active" && !(st.stage === "revision" && st.revision?.response)) return wrongStage();
    const art = str(body.artId, 40);
    const done = Array.isArray(body.done) ? body.done.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 200)).slice(0, 20) : [];
    // Real work from the learner's own labs: verified against their saved attempts (Supabase).
    let work: WorkRef | null = null;
    const w = body.work as { lab?: unknown; id?: unknown; percent?: unknown } | undefined;
    if (w && typeof w.id === "string" && /^[a-z0-9-]{1,60}$/.test(w.id) && ["excel", "canva", "marketing", "cross"].includes(String(w.lab))) {
      if (ctx.demo) work = { lab: w.lab as WorkRef["lab"], id: w.id, percent: Math.max(0, Math.min(100, Number(w.percent) || 0)) };
      else {
        const { data: best } = await ctx.admin.from("practice_attempts").select("percent").eq("user_id", ctx.userId).eq("lab", String(w.lab)).eq("exercise_id", w.id).order("percent", { ascending: false }).limit(1).maybeSingle();
        if (best) work = { lab: w.lab as WorkRef["lab"], id: w.id, percent: best.percent };
      }
    }
    const d = scoreDelivery(st, job, str(body.note, 2000), done, art && getArt(art) ? art : null, work);
    notes = d.notes;
    st = deliver(st, job, d, row.id);
    if (st.stage === "completed") st = complete(st);
  } else if (action === "revision") {
    if (st.stage !== "revision" || !st.revision || st.revision.response) return wrongStage();
    const choice = str(body.choice, 20) as RevisionChoice;
    if (!["do_it", "paid_addon", "free_extra", "refuse"].includes(choice)) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    const res = respondRevision(st, choice, str(body.text, 1200));
    st = res.st;
    notes = res.notes;
  } else return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);

  if (st.stage === "completed" && row.stage !== "completed") {
    xp.push({ kind: "contract_complete", ref: row.job_slug, xp: CONTRACT_XP.complete });
    if ((st.review?.rating ?? 0) >= 5) xp.push({ kind: "five_star", ref: row.job_slug, xp: CONTRACT_XP.fiveStar });
  }
  if (ctx.demo) return json({ ok: true, notes, xp, contract: { id: row.id, proposalId: row.proposal_id, jobSlug: row.job_slug, stage: st.stage, state: st, rating: st.review?.rating ?? null, earnings: st.earnings?.gross ?? 0 } });
  const { data: saved, error } = await ctx.admin.from("freelance_contracts").update({ stage: st.stage, state: st, rating: st.review?.rating ?? null, earnings_usd: st.earnings?.gross ?? 0, updated_at: new Date().toISOString() }).eq("id", row.id).eq("user_id", ctx.userId).select("*").single();
  if (error || !saved) return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
  let awarded = 0;
  const preview = await isAdminPreview(req, ctx.admin, ctx.userId);
  for (const x of preview ? [] : xp) {
    const { data: got } = await ctx.admin.rpc("award_freelance_xp", { p_user_id: ctx.userId, p_kind: x.kind, p_ref: x.ref, p_xp: x.xp });
    awarded += Number(got) || 0;
  }
  return json({ ok: true, notes, xpAwarded: awarded, contract: toRecord(saved as Row) });
}
