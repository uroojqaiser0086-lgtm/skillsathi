"use client";
// Freelancing Lab contracts (after a client replies): interview, negotiation, delivery,
// revision, payment and review. The server decides every result; demo mode keeps the
// returned contract in this browser.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import type { Bi } from "@content/freelance";
import type { ContractState, Note } from "@/lib/freelance/contract";
import type { FlProposalRecord } from "@/lib/freelance/api";
import { withDemoUser } from "./demo/store";
import { NETWORK } from "./freelanceService";

export type Contract = { id: string; proposalId: string; jobSlug: string; stage: string; state: ContractState; rating: number | null; earnings: number; createdAt?: string; updatedAt?: string };
export type ContractRes = { ok: true; contract: Contract; notes?: Note[]; xpAwarded?: number; xp?: { kind: string; ref: string; xp: number }[] } | { ok: false; code: string; message: Bi };
export type SafetyRow = { jobSlug: string; action: string; correct: boolean; createdAt: string };

async function post<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

function demoFl<T>(fn: (f: { contracts: Contract[]; safety: SafetyRow[]; proposals: FlProposalRecord[]; xp: { kind: string; ref: string; xp: number; createdAt: string }[] }) => T): T {
  return withDemoUser((u) => {
    u.freelance ??= { profile: null, gigs: [], saved: [], proposals: [], xp: [] };
    u.freelance.contracts ??= [];
    u.freelance.safety ??= [];
    return fn(u.freelance as never);
  });
}

function demoAward(rows: { kind: string; ref: string; xp: number }[]): number {
  return withDemoUser((u) => {
    const f = u.freelance!;
    let got = 0;
    for (const x of rows) {
      if (f.xp.some((y) => y.kind === x.kind && y.ref === x.ref)) continue;
      f.xp.push({ ...x, createdAt: new Date().toISOString() });
      got += x.xp;
    }
    if (got) {
      const today = pkDate();
      u.stats.currentStreak = nextStreak(u.stats.currentStreak, u.stats.lastActiveDate, today);
      u.stats.longestStreak = Math.max(u.stats.longestStreak, u.stats.currentStreak);
      u.stats.lastActiveDate = today;
      u.stats.totalXp += got;
    }
    return got;
  });
}

export async function listContracts(): Promise<Contract[]> {
  if (!isSupabaseMode) return demoFl((f) => f.contracts);
  const { data, error } = await browserSupabase().from("freelance_contracts").select("*").eq("user_id", await myUserId()).order("updated_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ id: r.id, proposalId: r.proposal_id, jobSlug: r.job_slug, stage: r.stage, state: r.state, rating: r.rating, earnings: Number(r.earnings_usd), createdAt: r.created_at, updatedAt: r.updated_at }));
}

export async function listSafety(): Promise<SafetyRow[]> {
  if (!isSupabaseMode) return demoFl((f) => f.safety);
  const { data, error } = await browserSupabase().from("freelance_safety").select("job_slug, action, correct, created_at").eq("user_id", await myUserId()).limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ jobSlug: r.job_slug, action: r.action, correct: r.correct, createdAt: r.created_at }));
}

export async function startContract(proposal: FlProposalRecord): Promise<ContractRes> {
  if (!isSupabaseMode) {
    const have = demoFl((f) => f.contracts.find((c) => c.proposalId === proposal.id));
    if (have) return { ok: true, contract: have };
  }
  const r = await post<ContractRes>("/api/freelance/contracts", { action: "start", proposalId: proposal.id, demoProposal: isSupabaseMode ? undefined : proposal });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) demoFl((f) => void f.contracts.unshift(r.contract));
  return r;
}

export async function contractAction(c: Contract, action: string, body: Record<string, unknown>): Promise<ContractRes> {
  const r = await post<ContractRes>("/api/freelance/contracts", { action, contractId: c.id, ...body, demoContract: isSupabaseMode ? undefined : c });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    r.xpAwarded = demoAward(r.xp ?? []);
    demoFl((f) => {
      const i = f.contracts.findIndex((x) => x.id === c.id);
      if (i >= 0) f.contracts[i] = r.contract;
    });
  }
  return r;
}

export type SafetyRes = { ok: true; correct: boolean; message: Bi; signs: Bi[]; xpAwarded: number } | { ok: false; code: string; message: Bi };
export async function reportJob(jobSlug: string): Promise<SafetyRes> {
  if (!isSupabaseMode) {
    const done = demoFl((f) => f.safety.find((s) => s.jobSlug === jobSlug));
    if (done) {
      const r = await post<SafetyRes>("/api/freelance/safety", { jobSlug });
      return r && r.ok ? { ...r, xpAwarded: 0 } : r ?? { ok: false, code: "network", message: NETWORK };
    }
  }
  const r = await post<SafetyRes>("/api/freelance/safety", { jobSlug });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    demoFl((f) => void f.safety.push({ jobSlug, action: "reported", correct: r.correct, createdAt: new Date().toISOString() }));
    r.xpAwarded = r.correct ? demoAward([{ kind: "safety_spot", ref: jobSlug, xp: 10 }]) : 0;
  }
  return r;
}

/** Demo mode: remember that the learner applied to a scam listing (the server refuses the proposal). */
export function noteScamApplied(jobSlug: string) {
  if (isSupabaseMode) return;
  demoFl((f) => {
    if (!f.safety.some((s) => s.jobSlug === jobSlug)) f.safety.push({ jobSlug, action: "applied", correct: false, createdAt: new Date().toISOString() });
  });
}

export type ClientChatRes = { ok: true; reply: string; chat: ContractState["chat"] } | { ok: false; code: string; message: Bi };
export async function chatWithClient(c: Contract, message: string, lang: "en" | "ur", requestId: string): Promise<ClientChatRes> {
  if (!isSupabaseMode) return { ok: false, code: "offline", message: { en: "Free chat with the AI client needs a signed-in account. In demo mode use the interview, offer and delivery steps.", ur: "AI client se azad chat ke liye sign in zaroori hai. Demo mein interview, offer aur delivery ke qadam use karein." } };
  const r = await post<ClientChatRes>("/api/freelance/client-chat", { contractId: c.id, message, lang, requestId });
  return r ?? { ok: false, code: "network", message: NETWORK };
}
