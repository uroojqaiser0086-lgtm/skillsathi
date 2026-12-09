// Freelancing Lab on the local stack: profile, gigs, saved jobs, proposals and Sathi.
// Checks persistence, server-side scoring, XP rules (each milestone once), data isolation,
// one live proposal per job, and that Sathi receives the learner's own work as context.
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startMockN8n } from "../../scripts/mock-n8n";
import { createUser, db } from "../stack/stack";
import { goodGig, goodProfile, strongProposal, thinProfile, weakProposal } from "../helpers/flFixtures";
import { MOCK_N8N_KEY, MOCK_N8N_PORT } from "./env";
import { PUT as profilePUT } from "@/app/api/freelance/profile/route";
import { POST as gigPOST } from "@/app/api/freelance/gigs/route";
import { POST as savedPOST } from "@/app/api/freelance/saved/route";
import { POST as proposalPOST } from "@/app/api/freelance/proposals/route";
import { POST as mentorPOST } from "@/app/api/freelance/mentor/route";
import { FL_XP } from "@/lib/freelance/xp";

vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

let mock: Server;
beforeAll(async () => {
  mock = await startMockN8n({ port: MOCK_N8N_PORT, key: MOCK_N8N_KEY, timeoutWaitMs: 4000, slowMs: 700 });
});
afterAll(async () => {
  await new Promise((ok) => mock.close(ok));
});

type Body = Record<string, any>;
async function call(handler: (r: Request) => Promise<Response>, method: string, token: string | null, body: unknown): Promise<{ status: number; body: Body }> {
  const req = new Request("http://localhost/api/freelance", {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const res = await handler(req);
  return { status: res.status, body: await res.json() };
}
const saveProfile = (t: string | null, profile: unknown) => call(profilePUT, "PUT", t, { profile });
const gig = (t: string | null, body: Record<string, unknown>) => call(gigPOST, "POST", t, body);
const submit = (t: string | null, proposal: unknown, requestId = randomUUID()) => call(proposalPOST, "POST", t, { action: "submit", requestId, proposal });
const ask = (t: string | null, body: Record<string, unknown>) => call(mentorPOST, "POST", t, { requestId: randomUUID(), lang: "en", ...body });

let n = 0;
const newUser = (opts?: Parameters<typeof createUser>[1]) => createUser(`fl${++n}-${Date.now()}@test.local`, opts);
const num = async (sql: string, params: unknown[]) => Number((await db().query(sql, params)).rows[0].n);
const xp = (uid: string) => num("select total_xp as n from public.user_statistics where user_id = $1", [uid]);

describe("freelancer profile", () => {
  it("needs a login", async () => {
    expect((await saveProfile(null, goodProfile())).status).toBe(401);
  });

  it("saves a cleaned profile, reports completeness and pays the 80% milestone once", async () => {
    const u = await newUser();
    const before = await xp(u.id);
    const dirty = { ...goodProfile(), skills: [...goodProfile().skills, ...Array.from({ length: 30 }, (_, i) => `skill ${i}`)], city: "Atlantis", hourlyRate: 99999, extra: "x" };
    const r = await saveProfile(u.token, dirty);
    expect(r.status).toBe(200);
    expect(r.body.completeness).toBeGreaterThanOrEqual(80);
    expect(r.body.xpAwarded).toBe(FL_XP.profileComplete);
    expect(r.body.profile.skills.length).toBeLessThanOrEqual(15);
    expect(r.body.profile.city).toBe("");
    expect(r.body.profile.hourlyRate).toBe(200);
    expect(r.body.profile.extra).toBeUndefined();
    const again = await saveProfile(u.token, goodProfile());
    expect(again.body.xpAwarded).toBe(0);
    expect(await xp(u.id)).toBe(before + FL_XP.profileComplete);
    const row = (await db().query("select profile, completeness from public.freelance_profiles where user_id = $1", [u.id])).rows[0];
    expect(row.profile.title).toBe(goodProfile().title);
  });

  it("a thin profile saves but earns no XP", async () => {
    const u = await newUser();
    const r = await saveProfile(u.token, thinProfile());
    expect(r.status).toBe(200);
    expect(r.body.completeness).toBeLessThan(80);
    expect(r.body.xpAwarded).toBe(0);
  });

  it("learners can read only their own profile, and can't write directly", async () => {
    const a = await newUser();
    const b = await newUser();
    await saveProfile(a.token, goodProfile());
    const priv = await db().query("select has_table_privilege('authenticated', 'public.freelance_profiles', 'insert') as ins, has_table_privilege('authenticated', 'public.freelance_profiles', 'update') as upd");
    expect(priv.rows[0]).toMatchObject({ ins: false, upd: false });
    const res = await fetchAs(b.token, "freelance_profiles?select=user_id");
    expect(res.every((r: Body) => r.user_id === b.id)).toBe(true);
    const own = await fetchAs(a.token, "freelance_profiles?select=user_id");
    expect(own.map((r: Body) => r.user_id)).toEqual([a.id]);
  });
});

describe("gigs", () => {
  it("saves a draft, refuses to publish an incomplete gig, publishes a good one and pays XP once", async () => {
    const u = await newUser();
    const before = await xp(u.id);
    const draft = await gig(u.token, { action: "save", gig: { title: "I will design posts" } });
    expect(draft.status).toBe(200);
    expect(draft.body.record.status).toBe("draft");
    const id = draft.body.record.id;
    const bad = await gig(u.token, { action: "publish", id });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("invalid_gig");
    expect(bad.body.issues.map((i: Body) => i.step)).toEqual(expect.arrayContaining(["overview", "pricing", "gallery", "extras"]));
    const saved = await gig(u.token, { action: "save", id, gig: goodGig() });
    expect(saved.body.record.score).toBeGreaterThan(80);
    const pub = await gig(u.token, { action: "publish", id });
    expect(pub.status).toBe(200);
    expect(pub.body.record.status).toBe("published");
    expect(pub.body.xpAwarded).toBe(FL_XP.gigPublished);
    await gig(u.token, { action: "unpublish", id });
    const again = await gig(u.token, { action: "publish", id });
    expect(again.body.xpAwarded).toBe(0);
    expect(await xp(u.id)).toBe(before + FL_XP.gigPublished);
  });

  it("a live gig can't be saved with blocking errors", async () => {
    const u = await newUser();
    const created = await gig(u.token, { action: "save", gig: goodGig() });
    await gig(u.token, { action: "publish", id: created.body.record.id });
    const broken = await gig(u.token, { action: "save", id: created.body.record.id, gig: { ...goodGig(), gallery: [] } });
    expect(broken.status).toBe(400);
  });

  it("blocks contact details in the description", async () => {
    const u = await newUser();
    const r = await gig(u.token, { action: "save", gig: { ...goodGig(), description: goodGig().description + "\nWhatsApp me on 0300 1234567" } });
    const pub = await gig(u.token, { action: "publish", id: r.body.record.id });
    expect(pub.status).toBe(400);
    expect(pub.body.issues.some((i: Body) => i.field === "description")).toBe(true);
  });

  it("XP is paid for at most 3 gigs", async () => {
    const u = await newUser();
    let total = 0;
    for (let i = 0; i < 4; i++) {
      const c = await gig(u.token, { action: "save", gig: goodGig() });
      total += (await gig(u.token, { action: "publish", id: c.body.record.id })).body.xpAwarded;
    }
    expect(total).toBe(FL_XP.gigPublished * 3);
  });

  it("can't touch someone else's gig, even by guessing its id", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await gig(a.token, { action: "save", gig: goodGig() });
    const id = c.body.record.id;
    expect((await gig(b.token, { action: "save", id, gig: { ...goodGig(), title: "I will steal this gig and its title" } })).status).toBe(404);
    expect((await gig(b.token, { action: "publish", id })).status).toBe(404);
    expect((await gig(b.token, { action: "delete", id })).status).toBe(404);
    const row = (await db().query("select user_id, gig from public.freelance_gigs where id = $1", [id])).rows[0];
    expect(row.user_id).toBe(a.id);
    expect(row.gig.title).toBe(goodGig().title);
  });

  it("deletes a gig", async () => {
    const u = await newUser();
    const c = await gig(u.token, { action: "save", gig: goodGig() });
    expect((await gig(u.token, { action: "delete", id: c.body.record.id })).status).toBe(200);
    expect(await num("select count(*) as n from public.freelance_gigs where user_id = $1", [u.id])).toBe(0);
  });
});

describe("saved jobs", () => {
  it("saves and unsaves; unknown jobs are refused", async () => {
    const u = await newUser();
    expect((await call(savedPOST, "POST", u.token, { jobSlug: "canva-templates-cafe", saved: true })).status).toBe(200);
    expect((await call(savedPOST, "POST", u.token, { jobSlug: "canva-templates-cafe", saved: true })).status).toBe(200);
    expect(await num("select count(*) as n from public.freelance_saved_jobs where user_id = $1", [u.id])).toBe(1);
    await call(savedPOST, "POST", u.token, { jobSlug: "canva-templates-cafe", saved: false });
    expect(await num("select count(*) as n from public.freelance_saved_jobs where user_id = $1", [u.id])).toBe(0);
    expect((await call(savedPOST, "POST", u.token, { jobSlug: "not-a-job", saved: true })).status).toBe(400);
  });
});

describe("proposals", () => {
  it("needs a completed profile first", async () => {
    const u = await newUser();
    const r = await submit(u.token, strongProposal());
    expect(r.status).toBe(400);
    expect(r.body.code).toBe("profile_needed");
  });

  it("refuses an incomplete proposal with clear errors", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    const r = await submit(u.token, { ...strongProposal(), coverLetter: "Too short", answers: ["", ""] });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe("invalid_proposal");
    expect(r.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  it("scores on the server, saves the hidden client reply, and pays XP once per job", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    const before = await xp(u.id);
    const id = randomUUID();
    const r = await submit(u.token, { ...strongProposal(), score: 100, outcome: "interested" }, id);
    expect(r.status).toBe(200);
    expect(r.body.record.score).toBeGreaterThanOrEqual(85);
    expect(["interested", "more_info", "shortlisted", "rejected"]).toContain(r.body.record.outcome);
    expect(new Date(r.body.record.revealAt).getTime()).toBeGreaterThan(Date.now() + 10_000);
    expect(r.body.record.xpAwarded).toBe(FL_XP.proposal + FL_XP.proposalStrong);
    // the same request again is a safe repeat
    const rep = await submit(u.token, strongProposal(), id);
    expect(rep.body.duplicate).toBe(true);
    // a second proposal to the same job is refused while the first is live
    const second = await submit(u.token, strongProposal());
    expect(second.status).toBe(409);
    expect(second.body.code).toBe("already_applied");
    // the client message exists but stays hidden until reveal time
    const m = (await db().query("select sender, visible_at > now() as hidden from public.freelance_messages where proposal_id = $1", [id])).rows;
    expect(m).toEqual([{ sender: "client", hidden: true }]);
    // withdraw, then applying again is allowed but pays no new XP
    expect((await call(proposalPOST, "POST", u.token, { action: "withdraw", id })).status).toBe(200);
    const third = await submit(u.token, strongProposal());
    expect(third.status).toBe(200);
    expect(third.body.record.xpAwarded).toBe(0);
    expect(await xp(u.id)).toBe(before + FL_XP.proposal + FL_XP.proposalStrong);
  });

  it("a weak proposal scores low and earns only the base XP", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    const r = await submit(u.token, { ...weakProposal(), answers: ["I have posted on Instagram for my friends.", "I will post a lot of stories."] });
    expect(r.status).toBe(200);
    expect(r.body.record.score).toBeLessThan(40);
    expect(r.body.record.xpAwarded).toBe(FL_XP.proposal);
  });

  it("only the owner can withdraw", async () => {
    const a = await newUser();
    const b = await newUser();
    await saveProfile(a.token, goodProfile());
    const r = await submit(a.token, strongProposal());
    expect((await call(proposalPOST, "POST", b.token, { action: "withdraw", id: r.body.record.id })).status).toBe(404);
  });

  it("counts towards the weekly league", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    await submit(u.token, strongProposal());
    const rows = await fetchAs(u.token, "rpc/weekly_leaderboard", "POST");
    const me = rows.find((r: Body) => r.is_me);
    expect(me?.xp).toBeGreaterThanOrEqual(FL_XP.profileComplete + FL_XP.proposal);
  });
});

describe("Sathi (Freelancing Lab mentor)", () => {
  it("sends the learner's own profile, job and proposal draft as context", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    const r = await ask(u.token, { question: "Is my proposal specific enough?", page: "proposal", jobSlug: "social-media-manager-lawn-brand", proposal: strongProposal() });
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("page=proposal");
    expect(r.body.reply).toContain("mode=chat");
    expect(r.body.reply).toContain(`title=${goodProfile().title}`);
    expect(r.body.reply).toContain("job=Social Media Manager for Eid Lawn Collection");
    expect(r.body.reply).toContain("PROPOSAL DRAFT");
    expect(r.body.usage).toEqual({ used: 1, limit: 30 });
  });

  it("uses unsaved edits on the profile page and the gig being edited on the gig page", async () => {
    const u = await newUser();
    const edited = { ...goodProfile(), title: "Unsaved Title for Café Canva Design" };
    const p = await ask(u.token, { question: "How is my title?", page: "profile", profile: edited });
    expect(p.body.reply).toContain("title=Unsaved Title for Café Canva Design");
    const g = await ask(u.token, { question: "Are my prices right?", page: "gig", gig: goodGig() });
    expect(g.body.reply).toContain("GIG BEING EDITED");
  });

  it("reviews a submitted proposal and saves the feedback on it", async () => {
    const u = await newUser();
    await saveProfile(u.token, goodProfile());
    const s = await submit(u.token, strongProposal());
    const r = await ask(u.token, { proposalId: s.body.record.id });
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("mode=review");
    expect(r.body.reply).toContain("SUBMITTED PROPOSAL");
    const row = (await db().query("select ai_feedback from public.freelance_proposals where id = $1", [s.body.record.id])).rows[0];
    expect(row.ai_feedback).toContain("[mock sathi]");
  });

  it("can't review someone else's proposal", async () => {
    const a = await newUser();
    const b = await newUser();
    await saveProfile(a.token, goodProfile());
    const s = await submit(a.token, strongProposal());
    expect((await ask(b.token, { proposalId: s.body.record.id })).status).toBe(404);
  });

  it("gives the question back (no quota used) when the AI fails", async () => {
    const u = await newUser();
    const r = await ask(u.token, { question: "__500__", page: "dashboard" });
    expect(r.status).toBe(502);
    expect(r.body.code).toBe("mentor_failed");
    expect(await num("select coalesce(sum(tutor_count),0) as n from public.usage_counters where user_id = $1", [u.id])).toBe(0);
  });

  it("refuses an empty question and needs a login", async () => {
    const u = await newUser();
    expect((await ask(u.token, { question: "  ", page: "jobs" })).status).toBe(400);
    expect((await ask(null, { question: "hi", page: "jobs" })).status).toBe(401);
  });
});

// PostgREST as a learner (RLS applies).
async function fetchAs(token: string, path: string, method = "GET"): Promise<Body[]> {
  const { SUPABASE_URL, ANON_KEY } = await import("../stack/stack");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { method, headers: { apikey: ANON_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: method === "POST" ? "{}" : undefined });
  return (await res.json()) as Body[];
}
