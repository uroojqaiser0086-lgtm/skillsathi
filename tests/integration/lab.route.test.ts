// Marketing Lab on the local stack: POST /api/lab/runs and POST /api/lab/mentor, the
// record_lab_run() function, XP rules, data isolation and the AI guard for the Mentor.
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getChallenge } from "@content/lab";
import { startMockN8n } from "../../scripts/mock-n8n";
import { createUser, db } from "../stack/stack";
import { bad, good } from "../helpers/labConfigs";
import { MOCK_N8N_KEY, MOCK_N8N_PORT } from "./env";
import { POST as runPOST } from "@/app/api/lab/runs/route";
import { POST as mentorPOST } from "@/app/api/lab/mentor/route";

vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

let mock: Server;
beforeAll(async () => {
  mock = await startMockN8n({ port: MOCK_N8N_PORT, key: MOCK_N8N_KEY, timeoutWaitMs: 4000, slowMs: 700 });
});
afterAll(async () => {
  await new Promise((ok) => mock.close(ok));
});

type Body = Record<string, any>;
async function call(handler: (r: Request) => Promise<Response>, path: string, token: string | null, body: unknown): Promise<{ status: number; body: Body }> {
  const req = new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const res = await handler(req);
  return { status: res.status, body: await res.json() };
}
const run = (token: string | null, challengeSlug: string, config: unknown, requestId: string = randomUUID(), businessSlug = "") =>
  call(runPOST, "/api/lab/runs", token, { requestId, challengeSlug, businessSlug, config });
const ask = (token: string | null, question: string, extra: Record<string, unknown> = {}) =>
  call(mentorPOST, "/api/lab/mentor", token, {
    requestId: randomUUID(),
    question,
    lang: "en",
    step: "adset",
    challengeSlug: "fb-bakery-first",
    businessSlug: "",
    config: good("khoya-bakers", 7000),
    launched: false,
    ...extra,
  });

let n = 0;
const newUser = (opts?: Parameters<typeof createUser>[1]) => createUser(`lab${++n}-${Date.now()}@test.local`, opts);
const num = async (sql: string, params: unknown[]) => Number((await db().query(sql, params)).rows[0].n);
const xp = (uid: string) => num("select total_xp as n from public.user_statistics where user_id = $1", [uid]);
const runs = (uid: string) => num("select count(*) as n from public.lab_runs where user_id = $1", [uid]);
const tutorUsed = (uid: string) => num("select coalesce(sum(tutor_count),0) as n from public.usage_counters where user_id = $1", [uid]);

describe("launching a simulation", () => {
  it("needs a login", async () => {
    expect((await run(null, "fb-bakery-first", good("khoya-bakers", 7000))).status).toBe(401);
  });

  it("refuses an incomplete campaign with Ads Manager style errors and saves nothing", async () => {
    const u = await newUser();
    const c = good("khoya-bakers", 7000);
    c.campaign.objective = null;
    c.ad.headline = "";
    const r = await run(u.token, "fb-bakery-first", c);
    expect(r.status).toBe(400);
    expect(r.body.code).toBe("invalid_campaign");
    expect(r.body.issues.map((i: Body) => i.field)).toEqual(expect.arrayContaining(["objective", "headline"]));
    expect(await runs(u.id)).toBe(0);
  });

  it("saves the run, recomputes results on the server and awards the challenge XP once", async () => {
    const u = await newUser();
    const ch = getChallenge("fb-bakery-first")!;
    const before = await xp(u.id);
    const first = await run(u.token, ch.slug, { ...good("khoya-bakers", 7000), result: { quality: 100 } });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ ok: true, goalMet: true, xpAwarded: ch.xp, duplicate: false });
    expect(first.body.result.quality).toBeGreaterThanOrEqual(75);
    const again = await run(u.token, ch.slug, good("khoya-bakers", 7000));
    expect(again.body.xpAwarded).toBe(0); // already earned
    expect(await xp(u.id)).toBe(before + ch.xp);
    expect(await runs(u.id)).toBe(2);
    const saved = (await db().query("select quality, goal_met, sim_version from public.lab_runs where id = $1", [first.body.runId])).rows[0];
    expect(saved).toMatchObject({ quality: first.body.result.quality, goal_met: true, sim_version: "fb-sim-1" });
  });

  it("gives 5 XP for trying, then the rest when the goal is met (never more than the challenge XP)", async () => {
    const u = await newUser();
    const ch = getChallenge("fb-bakery-first")!;
    const miss = await run(u.token, ch.slug, bad("khoya-bakers", 7000));
    expect(miss.body).toMatchObject({ ok: true, goalMet: false, xpAwarded: 5 });
    const hit = await run(u.token, ch.slug, good("khoya-bakers", 7000));
    expect(hit.body.xpAwarded).toBe(ch.xp - 5);
    const total = await num("select sum(xp_awarded) as n from public.lab_runs where user_id = $1", [u.id]);
    expect(total).toBe(ch.xp);
  });

  it("a repeated request is saved once", async () => {
    const u = await newUser();
    const id = randomUUID();
    const a = await run(u.token, "fb-bakery-first", good("khoya-bakers", 7000), id);
    const b = await run(u.token, "fb-bakery-first", good("khoya-bakers", 7000), id);
    expect(a.body.duplicate).toBe(false);
    expect(b.body).toMatchObject({ ok: true, duplicate: true, xpAwarded: a.body.xpAwarded });
    expect(await runs(u.id)).toBe(1);
  });

  it("five launches at the same moment still give the challenge XP only once", async () => {
    const u = await newUser();
    const ch = getChallenge("fb-bakery-first")!;
    const all = await Promise.all(Array.from({ length: 5 }, () => run(u.token, ch.slug, good("khoya-bakers", 7000))));
    expect(all.every((r) => r.status === 200)).toBe(true);
    expect(all.reduce((s, r) => s + r.body.xpAwarded, 0)).toBe(ch.xp);
  });

  it("enforces the challenge budget limit on the server", async () => {
    const u = await newUser();
    const r = await run(u.token, "fb-hackathon-leads", good("campus-coders", 50_000));
    expect(r.status).toBe(400);
    expect(r.body.issues.some((i: Body) => i.field === "budget")).toBe(true);
  });

  it("free practice takes the business from the request and gives XP once per business", async () => {
    const u = await newUser();
    const a = await run(u.token, "fb-free-practice", good("noor-skin"), randomUUID(), "noor-skin");
    const b = await run(u.token, "fb-free-practice", good("noor-skin"), randomUUID(), "noor-skin");
    const c = await run(u.token, "fb-free-practice", good("stepup-shoes"), randomUUID(), "stepup-shoes");
    expect([a.body.xpAwarded, b.body.xpAwarded, c.body.xpAwarded]).toEqual([10, 0, 10]);
  });

  it("Lab XP counts in the weekly league", async () => {
    const u = await newUser();
    await run(u.token, "fb-bakery-first", good("khoya-bakers", 7000));
    const { createClient } = await import("@supabase/supabase-js");
    const asU = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: `Bearer ${u.token}` } },
      auth: { persistSession: false },
    });
    const { data, error } = await asU.rpc("weekly_leaderboard");
    expect(error).toBeNull();
    expect((data as Body[]).find((r) => r.is_me)?.xp).toBe(getChallenge("fb-bakery-first")!.xp);
  });
});

describe("Lab data protection", () => {
  it("learners read only their own runs and can't write runs or call record_lab_run", async () => {
    const a = await newUser();
    const b = await newUser();
    await run(a.token, "fb-bakery-first", good("khoya-bakers", 7000));
    await run(b.token, "fb-bakery-first", good("khoya-bakers", 7000));
    const { createClient } = await import("@supabase/supabase-js");
    const asB = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: `Bearer ${b.token}` } },
      auth: { persistSession: false },
    });
    const { data } = await asB.from("lab_runs").select("user_id");
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((r) => r.user_id === b.id)).toBe(true);
    const ins = await asB.from("lab_runs").insert({ id: randomUUID(), user_id: b.id, platform: "facebook-ads", challenge_slug: "x", business_slug: "y", config: {}, metrics: {}, quality: 100, xp_awarded: 100, sim_version: "x" });
    expect(ins.error).not.toBeNull();
    const rpc = await asB.rpc("record_lab_run", { p_request_id: randomUUID(), p_user_id: b.id, p_platform: "facebook-ads", p_challenge_slug: "x", p_business_slug: "y", p_config: {}, p_metrics: {}, p_quality: 100, p_goal_met: true, p_xp: 100, p_sim_version: "x" });
    expect(rpc.error).not.toBeNull();
  });
});

describe("Sathi Marketing Mentor", () => {
  it("needs a login and a question", async () => {
    expect((await ask(null, "Is my budget enough?")).status).toBe(401);
    const u = await newUser();
    expect((await ask(u.token, "   ")).status).toBe(400);
    expect((await ask(u.token, "x".repeat(1300))).status).toBe(400);
  });

  it("answers with the learner's context, uses one tutor question and logs it as 'tutor'", async () => {
    const u = await newUser();
    const r = await ask(u.token, "Is this audience too broad?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("step=adset");
    expect(r.body.reply).toContain("Khoya Bakers");
    expect(r.body.usage).toEqual({ used: 1, limit: 30 });
    expect(await tutorUsed(u.id)).toBe(1);
    const log = (await db().query("select feature, status, prompt_version, commercial_cost_est from public.ai_evaluation_logs where user_id = $1", [u.id])).rows;
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ feature: "tutor", status: "success", prompt_version: "mentor-mock" });
    expect(Number(log[0].commercial_cost_est)).toBeGreaterThan(0);
  });

  it("does not use the allowance when the Mentor fails", async () => {
    const u = await newUser();
    for (const q of ["__500__", "__badshape__"]) {
      const r = await ask(u.token, q);
      expect(r.status).toBe(502);
    }
    expect(await tutorUsed(u.id)).toBe(0);
    expect(await num("select count(*) as n from public.ai_evaluation_logs where user_id = $1 and status <> 'success'", [u.id])).toBe(2);
  });

  it("stops at the monthly allowance (Free 30, Premium 300) without touching marking quota", async () => {
    const u = await newUser();
    await db().query(
      `insert into public.usage_counters (user_id, month, tutor_count) values ($1, date_trunc('month', now() at time zone 'Asia/Karachi')::date, 30)
       on conflict (user_id, month) do update set tutor_count = 30`,
      [u.id],
    );
    const r = await ask(u.token, "What does ROAS mean?");
    expect(r.status).toBe(429);
    expect(r.body.code).toBe("limit_reached");
    expect(r.body.message.en).toMatch(/Mentor questions/);
    const p = await newUser({ plan: "premium" });
    const rp = await ask(p.token, "What does ROAS mean?");
    expect(rp.body.usage).toEqual({ used: 1, limit: 300 });
  });

  it("sees recomputed results when the learner is on the results screen", async () => {
    const u = await newUser();
    const r = await ask(u.token, "Why few clicks?", { step: "results", launched: true });
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("step=results");
  });
});
