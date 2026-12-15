"use client";
// freelanceService: the Freelancing Lab's data in the browser.
// Supabase mode: writes go through /api/freelance/* (the server cleans, scores and awards XP);
// reads use the learner's own rows (RLS). Demo mode: the server only checks and scores; the
// results and XP are kept in this browser.
import { myUserId } from "@/lib/myUserId";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { nextStreak, pkDate } from "@/lib/dates";
import type { Bi } from "@content/freelance";
import type { FlProfile, FlGigRecord } from "@/lib/freelance/model";
import type { FlMentorRequest, FlMentorResponse, FlProposalRecord, GigRequest, GigResponse, ProfileSaveResponse, ProposalResponse, SavedJobResponse } from "@/lib/freelance/api";
import { gigFromRow, proposalFromRow } from "@/lib/freelance/records";
import { FL_XP } from "@/lib/freelance/xp";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { withDemoUser, type DemoFreelance } from "./demo/store";

export type FlXpRow = { kind: string; ref: string; xp: number; createdAt: string };
export type FlState = {
  profile: FlProfile | null;
  completeness: number;
  gigs: FlGigRecord[];
  saved: { jobSlug: string; createdAt: string }[];
  proposals: FlProposalRecord[];
  xp: FlXpRow[];
};

export const NETWORK: Bi = { en: "Could not reach SkillSathi. Check your internet and try again.", ur: "SkillSathi tak rabta nahi hua. Internet check karke dobara koshish karein." };

async function send<T>(url: string, method: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function demo<T>(fn: (f: DemoFreelance) => T): T {
  return withDemoUser((u) => {
    u.freelance ??= { profile: null, gigs: [], saved: [], proposals: [], xp: [] };
    return fn(u.freelance);
  });
}

/** Demo mode: record a milestone once and add its XP to the learner's stats. */
function demoXp(kind: string, ref: string, xp: number): number {
  if (xp <= 0) return 0;
  return withDemoUser((u) => {
    u.freelance ??= { profile: null, gigs: [], saved: [], proposals: [], xp: [] };
    const f = u.freelance;
    if (f.xp.some((x) => x.kind === kind && x.ref === ref)) return 0;
    if (kind === "gig_published" && f.xp.filter((x) => x.kind === kind).length >= FL_XP.gigsWithXp) return 0;
    f.xp.push({ kind, ref, xp, createdAt: new Date().toISOString() });
    const today = pkDate();
    u.stats.currentStreak = nextStreak(u.stats.currentStreak, u.stats.lastActiveDate, today);
    u.stats.longestStreak = Math.max(u.stats.longestStreak, u.stats.currentStreak);
    u.stats.lastActiveDate = today;
    u.stats.totalXp += xp;
    return xp;
  });
}

// ---------------------------------------------------------------- read

export async function loadState(): Promise<FlState> {
  if (!isSupabaseMode) {
    return demo((f) => ({
      profile: (f.profile as FlProfile | null) ?? null,
      completeness: f.profile ? checkProfile(f.profile as FlProfile).completeness : 0,
      gigs: f.gigs as FlGigRecord[],
      saved: f.saved,
      proposals: f.proposals as FlProposalRecord[],
      xp: f.xp,
    }));
  }
  const sb = browserSupabase();
  const [p, g, s, pr, m, x] = await Promise.all([
    sb.from("freelance_profiles").select("profile, completeness").eq("user_id", await myUserId()).maybeSingle(),
    sb.from("freelance_gigs").select("*").eq("user_id", await myUserId()).order("updated_at", { ascending: false }),
    sb.from("freelance_saved_jobs").select("job_slug, created_at").eq("user_id", await myUserId()).order("created_at", { ascending: false }),
    sb.from("freelance_proposals").select("*").eq("user_id", await myUserId()).order("created_at", { ascending: false }).limit(100),
    sb.from("freelance_messages").select("proposal_id, body, sender, visible_at").eq("user_id", await myUserId()).eq("sender", "client"),
    sb.from("freelance_xp").select("kind, ref, xp, created_at").order("created_at", { ascending: false }).eq("user_id", await myUserId()),
  ]);
  const err = p.error ?? g.error ?? s.error ?? pr.error ?? m.error ?? x.error;
  if (err) throw new Error(err.message);
  const msgs = new Map<string, string>();
  for (const row of m.data ?? []) if (row.proposal_id) msgs.set(row.proposal_id as string, row.body as string);
  return {
    profile: (p.data?.profile as FlProfile | undefined) ?? null,
    completeness: Number(p.data?.completeness ?? 0),
    gigs: (g.data ?? []).map((r) => gigFromRow(r as Record<string, unknown>)),
    saved: (s.data ?? []).map((r) => ({ jobSlug: r.job_slug as string, createdAt: r.created_at as string })),
    proposals: (pr.data ?? []).map((r) => proposalFromRow(r as Record<string, unknown>, msgs.get(r.id as string) ?? "")),
    xp: (x.data ?? []).map((r) => ({ kind: r.kind as string, ref: r.ref as string, xp: Number(r.xp), createdAt: r.created_at as string })),
  };
}

// ---------------------------------------------------------------- write

export async function saveProfile(profile: FlProfile): Promise<ProfileSaveResponse> {
  const r = await send<ProfileSaveResponse>("/api/freelance/profile", "PUT", { profile });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    demo((f) => (f.profile = r.profile));
    r.xpAwarded = demoXp("profile_complete", "profile", r.xpAwarded);
  }
  return r;
}

export async function gigAction(req: GigRequest, demoExisting?: FlGigRecord): Promise<GigResponse> {
  // Demo mode has no server copy, so publishing sends the stored gig to be checked.
  if (!isSupabaseMode && req.action === "publish" && req.gig === undefined) req = { ...req, gig: demoExisting?.gig };
  const r = await send<GigResponse>("/api/freelance/gigs", "POST", req);
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    demo((f) => {
      const list = f.gigs as FlGigRecord[];
      const i = list.findIndex((x) => x.id === (r.record?.id ?? req.id));
      if (req.action === "delete") {
        if (i >= 0) list.splice(i, 1);
      } else if (req.action === "unpublish") {
        if (i >= 0) list[i] = { ...list[i], status: "paused", updatedAt: new Date().toISOString() };
      } else if (r.record) {
        const prev = i >= 0 ? list[i] : demoExisting;
        const rec: FlGigRecord = {
          ...r.record,
          status: req.action === "publish" ? "published" : (prev?.status ?? "draft"),
          createdAt: prev?.createdAt ?? r.record.createdAt,
          publishedAt: req.action === "publish" ? (prev?.publishedAt ?? r.record.publishedAt) : (prev?.publishedAt ?? null),
        };
        if (i >= 0) list[i] = rec;
        else list.unshift(rec);
        r.record = rec;
      }
    });
    if (req.action === "publish" && r.record) r.xpAwarded = demoXp("gig_published", r.record.id, r.xpAwarded);
  }
  return r;
}

export async function setSaved(jobSlug: string, saved: boolean): Promise<SavedJobResponse> {
  const r = await send<SavedJobResponse>("/api/freelance/saved", "POST", { jobSlug, saved });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    demo((f) => {
      f.saved = f.saved.filter((x) => x.jobSlug !== jobSlug);
      if (saved) f.saved.unshift({ jobSlug, createdAt: new Date().toISOString() });
    });
  }
  return r;
}

export async function submitProposal(requestId: string, proposal: unknown, profile: FlProfile | null): Promise<ProposalResponse> {
  if (!isSupabaseMode) {
    const live = demo((f) => (f.proposals as FlProposalRecord[]).some((p) => p.status === "submitted" && p.jobSlug === (proposal as { jobSlug: string }).jobSlug));
    if (live) return { ok: false, code: "already_applied", message: { en: "You've already applied to this job. Withdraw that proposal first if you want to send a new one.", ur: "Aap is job par pehle apply kar chuke hain. Naya bhejna ho to pehle purana withdraw karein." } };
  }
  const r = await send<ProposalResponse>("/api/freelance/proposals", "POST", { action: "submit", requestId, proposal, profile: isSupabaseMode ? undefined : profile });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && "record" in r && !isSupabaseMode) {
    const rec = r.record;
    const base = demoXp("proposal_submitted", rec.jobSlug, FL_XP.proposal);
    const bonus = demoXp("proposal_quality", rec.jobSlug, rec.xpAwarded - FL_XP.proposal);
    rec.xpAwarded = base + bonus;
    demo((f) => void f.proposals.unshift(rec));
  }
  return r;
}

export async function withdrawProposal(id: string): Promise<ProposalResponse> {
  const r = await send<ProposalResponse>("/api/freelance/proposals", "POST", { action: "withdraw", id });
  if (!r) return { ok: false, code: "network", message: NETWORK };
  if (r.ok && !isSupabaseMode) {
    demo((f) => {
      for (const p of f.proposals as FlProposalRecord[]) if (p.id === id) p.status = "withdrawn";
    });
  }
  return r;
}

export async function askSathi(req: FlMentorRequest): Promise<FlMentorResponse> {
  const r = await send<FlMentorResponse>("/api/freelance/mentor", "POST", req);
  return r ?? { ok: false, code: "mentor_failed", message: NETWORK };
}

export function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Just the XP rows (for the daily goal on the SkillSathi home). */
export async function listXp(): Promise<FlXpRow[]> {
  if (!isSupabaseMode) return demo((f) => f.xp);
  const { data, error } = await browserSupabase().from("freelance_xp").select("kind, ref, xp, created_at").order("created_at", { ascending: false }).limit(200).eq("user_id", await myUserId());
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ kind: r.kind as string, ref: r.ref as string, xp: Number(r.xp), createdAt: r.created_at as string }));
}
