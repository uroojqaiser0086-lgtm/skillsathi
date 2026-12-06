// End-to-end tests of POST /api/grade on the local stack with a mock n8n.
// Includes T22 (n8n failure handling), run here instead of switching off the live
// workflow, so real learners are never affected (correction I7).
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startMockN8n } from "../../scripts/mock-n8n";
import { createUser, db } from "../stack/stack";
import { MOCK_N8N_KEY, MOCK_N8N_PORT } from "./env";
import { POST } from "@/app/api/grade/route";

// Outside a real Next.js request there is no cookie store; behave like a visitor with no cookies.
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

let mock: Server;
const MOCK_URL = process.env.N8N_GRADE_URL!;

beforeAll(async () => {
  mock = await startMockN8n({ port: MOCK_N8N_PORT, key: MOCK_N8N_KEY, timeoutWaitMs: 4000, slowMs: 700 });
});
afterAll(async () => {
  await new Promise((ok) => mock.close(ok));
});

type Body = Record<string, any>;
async function grade(token: string | null, exerciseSlug: string, answer: string, requestId?: string): Promise<{ status: number; body: Body }> {
  const req = new Request("http://localhost/api/grade", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ exerciseSlug, answer, ...(requestId ? { requestId } : {}) }),
  });
  const res = await POST(req);
  return { status: res.status, body: await res.json() };
}

let n = 0;
const newUser = (opts?: Parameters<typeof createUser>[1]) => createUser(`route${++n}-${Date.now()}@test.local`, opts);
const q = async (sql: string, params: unknown[]) => (await db().query(sql, params)).rows;
const count = async (sql: string, params: unknown[]) => Number((await q(sql, params))[0].n);
const used = (uid: string) => count("select coalesce(sum(ai_marked_count),0) as n from public.usage_counters where user_id = $1", [uid]);
const xp = (uid: string) => count("select total_xp as n from public.user_statistics where user_id = $1", [uid]);
const subs = (uid: string) => count("select count(*) as n from public.exercise_submissions where user_id = $1", [uid]);
const setUsed = (uid: string, v: number) =>
  db().query(
    `insert into public.usage_counters (user_id, month, ai_marked_count) values ($1, date_trunc('month', now() at time zone 'Asia/Karachi')::date, $2)
     on conflict (user_id, month) do update set ai_marked_count = excluded.ai_marked_count`,
    [uid, v],
  );

describe("authentication", () => {
  it("refuses requests without a valid login", async () => {
    expect((await grade(null, "x1", "=SUM(C2:C9)")).status).toBe(401);
    expect((await grade("not.a.jwt", "x1", "=SUM(C2:C9)")).status).toBe(401);
  });

  it("refuses a malformed request id", async () => {
    const u = await newUser();
    const r = await grade(u.token, "x1", "=SUM(C2:C9)", "123");
    expect(r.status).toBe(400);
  });
});

describe("code-marked questions are unaffected", () => {
  it("marks a multiple choice answer without touching AI quota", async () => {
    const u = await newUser();
    const ex = (await q("select slug, correct_answer from public.exercises where check_type = 'choice' order by slug limit 1", []))[0];
    const r = await grade(u.token, ex.slug, String(ex.correct_answer).replace(/^"|"$/g, ""));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ ok: true, source: "demo", verdict: "correct" });
    expect(await count("select count(*) as n from public.ai_reservations where user_id = $1", [u.id])).toBe(0);
    expect(await used(u.id)).toBe(0);
  });
});

describe("AI marking with evidence", () => {
  it("marks, commits the reservation and stores grade-v3.1 evidence and both costs", async () => {
    const u = await newUser();
    const answer = "SUM(C2:C9)";
    const r = await grade(u.token, "x1", answer);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ ok: true, source: "n8n", verdict: "partly", usage: { used: 1, limit: 20, plan: "free" } });
    const res = (await q("select * from public.ai_reservations where user_id = $1", [u.id]))[0];
    expect(res.status).toBe("committed");
    expect(res.submission_id).toBeTruthy();
    const log = (await q("select * from public.ai_evaluation_logs where user_id = $1", [u.id]))[0];
    expect(log).toMatchObject({
      status: "success",
      feature: "marking",
      reservation_id: res.id,
      prompt_version: "mock-v3.1",
      verdict: "partly",
      tokens_estimated: true,
      input_tokens: Math.ceil((2000 + answer.length) / 4),
      output_tokens: 75,
      model: "mock-rule-based",
    });
    expect(log.rules).toMatchObject({ fired: ["mock_rule"], capped: true, forced: false, ai_verdict: "partly" });
    expect(log.n8n_execution_id).toMatch(/^\d+$/);
    expect(Number(log.actual_cost)).toBe(0);
    expect(Number(log.commercial_cost_est)).toBeGreaterThan(0);
    expect(Number(log.estimated_cost)).toBeCloseTo(Number(log.commercial_cost_est), 6);
  });

  it("still works with the old n8n response shape (no evidence)", async () => {
    const u = await newUser();
    const r = await grade(u.token, "x1", "=SUM(C2:C9) __legacy__");
    expect(r.body.ok).toBe(true);
    const log = (await q("select prompt_version, rules, tokens_estimated, input_tokens from public.ai_evaluation_logs where user_id = $1", [u.id]))[0];
    expect(log).toMatchObject({ prompt_version: null, rules: null, tokens_estimated: true });
    expect(log.input_tokens).toBeGreaterThan(500);
  });

  it("ignores malformed evidence without failing the marking", async () => {
    const u = await newUser();
    const r = await grade(u.token, "x1", "=SUM(C2:C9) __badmeta__");
    expect(r.body.ok).toBe(true);
    const log = (await q("select prompt_version, n8n_execution_id from public.ai_evaluation_logs where user_id = $1", [u.id]))[0];
    expect(log).toMatchObject({ prompt_version: "42", n8n_execution_id: null });
  });
});

describe("T22: n8n failures (controlled, local mock)", () => {
  const failures: [string, string, string][] = [
    ["HTTP 500 from n8n", "__500__", "error"],
    ["n8n replies with text, not JSON", "__notjson__", "invalid_response"],
    ["n8n replies with the wrong shape", "__badshape__", "invalid_response"],
    ["n8n takes longer than the timeout", "__timeout__", "timeout"],
  ];

  it.each(failures)("%s: friendly message, no quota, no XP, no submission, logged", async (_name, marker, logStatus) => {
    const u = await newUser();
    await grade(u.token, "x1", "=SUM(C2:C9)"); // one successful answer first
    const before = { used: await used(u.id), xp: await xp(u.id), subs: await subs(u.id) };
    const id = randomUUID();
    const r = await grade(u.token, "x1", `=SUM(C2:C9) ${marker}`, id);
    expect(r.status).toBe(502);
    expect(r.body.code).toBe("grading_failed");
    expect(r.body.message.en).toMatch(/could not mark/i);
    expect(r.body.message.ur).toMatch(/mark nahi/i);
    expect({ used: await used(u.id), xp: await xp(u.id), subs: await subs(u.id) }).toEqual(before);
    const res = (await q("select status, release_reason from public.ai_reservations where id = $1", [id]))[0];
    expect(res.status).toBe("released");
    expect(res.release_reason).toMatch(/^n8n_/);
    expect(await count("select count(*) as n from public.ai_evaluation_logs where reservation_id = $1 and status = $2", [id, logStatus])).toBe(1);
    expect(await count("select count(*) as n from public.error_log where user_id = $1 and source = 'n8n'", [u.id])).toBe(1);
  });

  it("failure logs do not keep keys, tokens, emails or the learner's answer", async () => {
    const u = await newUser();
    const answer = "=SUM(C2:C9) my-private-answer-text __leaky__";
    const r = await grade(u.token, "x1", answer);
    expect(r.status).toBe(502);
    const rows = await q("select message, details::text as d from public.error_log where user_id = $1", [u.id]);
    const logs = await q("select error, rules::text as r from public.ai_evaluation_logs where user_id = $1", [u.id]);
    const all = JSON.stringify([rows, logs]);
    expect(all).not.toContain(process.env.N8N_API_KEY!);
    expect(all).not.toContain(process.env.SUPABASE_SERVICE_ROLE_KEY!);
    expect(all).not.toContain("ali.khan@example.com");
    expect(all).not.toMatch(/eyJhbGciOiJIUzI1NiJ9\.eyJ/);
    expect(all).not.toContain("sb_secret_");
    expect(all).not.toContain("my-private-answer-text");
    expect(all).toContain("[redacted-secret]");
  });

  it("n8n completely unreachable: same safe behaviour", async () => {
    const u = await newUser();
    process.env.N8N_GRADE_URL = "http://127.0.0.1:9/webhook/grade"; // nothing listens there
    try {
      const r = await grade(u.token, "x1", "=SUM(C2:C9)");
      expect(r.status).toBe(502);
      expect(r.body.code).toBe("grading_failed");
      expect(await used(u.id)).toBe(0);
      expect(await subs(u.id)).toBe(0);
    } finally {
      process.env.N8N_GRADE_URL = MOCK_URL;
    }
  });

  it("after a failure the learner can try again and is charged once", async () => {
    const u = await newUser();
    await grade(u.token, "x1", "=SUM(C2:C9) __500__");
    const ok = await grade(u.token, "x1", "=SUM(C2:C9)");
    expect(ok.body.ok).toBe(true);
    expect(await used(u.id)).toBe(1);
  });
});

describe("limits under real concurrency", () => {
  it("5 answers at once with 1 AI answer left: exactly 1 is marked", async () => {
    const u = await newUser();
    await setUsed(u.id, 19);
    const results = await Promise.all(Array.from({ length: 5 }, () => grade(u.token, "x1", "=SUM(C2:C9) __slow__")));
    expect(results.filter((r) => r.status === 200).length).toBe(1);
    const refused = results.filter((r) => r.status === 429);
    expect(refused.length).toBe(4);
    for (const r of refused) expect(r.body.code).toBe("limit_reached");
    expect(await used(u.id)).toBe(20);
  });

  it("the 7th AI request within a minute is refused with a wait time", async () => {
    const u = await newUser({ plan: "premium" });
    for (let i = 0; i < 6; i++) expect((await grade(u.token, "x1", "=SUM(C2:C9)")).status).toBe(200);
    const r = await grade(u.token, "x1", "=SUM(C2:C9)");
    expect(r.status).toBe(429);
    expect(r.body.code).toBe("rate_limited");
    expect(r.body.retryAfterS).toBeGreaterThan(0);
    expect(r.body.message.ur).toMatch(/second ruk kar/);
    expect(await used(u.id)).toBe(6);
  });

  it("a double submit with the same request id is marked once", async () => {
    const u = await newUser();
    const id = randomUUID();
    const [a, b] = await Promise.all([grade(u.token, "x1", "=SUM(C2:C9) __slow__", id), grade(u.token, "x1", "=SUM(C2:C9) __slow__", id)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const again = await grade(u.token, "x1", "=SUM(C2:C9)", id);
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("duplicate");
    expect(await used(u.id)).toBe(1);
    expect(await subs(u.id)).toBe(1);
  });

  it("when the app-wide daily cap is reached, AI questions pause and code-marked ones still work", async () => {
    const u = await newUser();
    const { rows } = await db().query(
      "insert into public.ai_reservations (id, user_id, feature, month, status, created_at, expires_at) select gen_random_uuid(), null, 'report', date_trunc('month', now() at time zone 'Asia/Karachi')::date, 'committed', now(), now() from generate_series(1, 2000) returning id",
    );
    try {
      const r = await grade(u.token, "x1", "=SUM(C2:C9)");
      expect(r.status).toBe(503);
      expect(r.body.code).toBe("ai_unavailable");
      const ex = (await q("select slug, correct_answer from public.exercises where check_type = 'choice' order by slug limit 1", []))[0];
      expect((await grade(u.token, ex.slug, String(ex.correct_answer).replace(/^"|"$/g, ""))).status).toBe(200);
    } finally {
      await db().query("delete from public.ai_reservations where id = any($1)", [rows.map((r) => r.id)]);
    }
  });
});

describe("learner data isolation (regression)", () => {
  it("a learner sees only their own submissions, usage and AI logs through the API", async () => {
    const a = await newUser();
    const b = await newUser();
    await grade(a.token, "x1", "=SUM(C2:C9)");
    await grade(b.token, "x1", "=SUM(C2:C9)");
    const { createClient } = await import("@supabase/supabase-js");
    const asB = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: `Bearer ${b.token}` } },
      auth: { persistSession: false },
    });
    for (const t of ["exercise_submissions", "usage_counters", "ai_evaluation_logs"]) {
      const { data, error } = await asB.from(t).select("user_id");
      expect(error, t).toBeNull();
      expect(data!.every((r) => r.user_id === b.id), t).toBe(true);
      expect(data!.length, t).toBeGreaterThan(0);
    }
    const { data: res } = await asB.from("ai_reservations").select("id");
    expect(res ?? []).toEqual([]);
  });
});
