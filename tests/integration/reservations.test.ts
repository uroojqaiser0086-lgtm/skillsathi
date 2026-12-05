// Database-level tests for AI reservations, quotas, idempotency, recovery and privileges.
// Runs against the local stack (real migrations on a throwaway Postgres), never production.
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { createUser, db, DB_URL } from "../stack/stack";

type R = { ok: boolean; code: string; used?: number; inflight?: number; limit?: number; retry_after_s?: number; submission_id?: string };
const NO_LIMIT = null;

async function reserve(id: string, user: string | null, o: { limit?: number | null; burst?: number | null; cap?: number | null; ttl?: number; feature?: string } = {}, client?: pg.ClientBase | pg.Pool): Promise<R> {
  const q = await (client ?? db()).query("select public.reserve_ai_call($1, $2, $3, $4, $5, $6, $7) as r", [
    id,
    user,
    o.feature ?? "marking",
    o.limit === undefined ? 20 : o.limit,
    o.burst === undefined ? 100 : o.burst,
    o.cap === undefined ? 1_000_000 : o.cap,
    o.ttl ?? 120,
  ]);
  return q.rows[0].r;
}
const commit = async (id: string, sub: string | null = null): Promise<R> => (await db().query("select public.commit_ai_call($1, $2) as r", [id, sub])).rows[0].r;
const release = async (id: string, why = "test"): Promise<R> => (await db().query("select public.release_ai_call($1, $2) as r", [id, why])).rows[0].r;
const used = async (user: string, col = "ai_marked_count") =>
  Number((await db().query(`select coalesce(sum(${col}), 0) as n from public.usage_counters where user_id = $1`, [user])).rows[0].n);
const status = async (id: string) => (await db().query("select status from public.ai_reservations where id = $1", [id])).rows[0]?.status;
const setUsed = (user: string, n: number) =>
  db().query(
    `insert into public.usage_counters (user_id, month, ai_marked_count) values ($1, date_trunc('month', now() at time zone 'Asia/Karachi')::date, $2)
     on conflict (user_id, month) do update set ai_marked_count = excluded.ai_marked_count`,
    [user, n],
  );

let n = 0;
const newUser = (opts?: Parameters<typeof createUser>[1]) => createUser(`res${++n}-${Date.now()}@test.local`, opts);

describe("privileges", () => {
  it("learners and anonymous visitors cannot call the AI guard or record_submission", async () => {
    for (const role of ["anon", "authenticated"]) {
      for (const fn of [
        "reserve_ai_call(uuid,uuid,text,int,int,int,int)",
        "commit_ai_call(uuid,uuid)",
        "release_ai_call(uuid,text)",
        "expire_ai_reservations()",
        "ai_usage_count(uuid,text,date)",
        "record_submission(uuid,uuid,text,text,int,int,jsonb,jsonb,numeric,text,boolean,text,int,numeric,int,uuid,text,jsonb,text,int,int,boolean,numeric,numeric)",
      ]) {
        const { rows } = await db().query("select has_function_privilege($1, $2, 'execute') as ok", [role, `public.${fn}`]);
        expect(rows[0].ok, `${role} -> ${fn}`).toBe(false);
      }
    }
    const { rows } = await db().query("select has_function_privilege('service_role', 'public.reserve_ai_call(uuid,uuid,text,int,int,int,int)', 'execute') as ok");
    expect(rows[0].ok).toBe(true);
  });

  it("a learner sees no reservations; an admin can read them", async () => {
    const learner = await newUser();
    const admin = await newUser({ admin: true });
    await reserve(randomUUID(), learner.id);
    const c = await db().connect();
    try {
      const as = async (uid: string) => {
        await c.query("begin");
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
        await c.query("set local role authenticated");
        const { rows } = await c.query("select count(*)::int as n from public.ai_reservations");
        await c.query("rollback");
        return rows[0].n as number;
      };
      expect(await as(learner.id)).toBe(0);
      expect(await as(admin.id)).toBeGreaterThan(0);
    } finally {
      c.release();
    }
  });

  it("the anon role cannot read reservations at all", async () => {
    const { rows } = await db().query("select has_table_privilege('anon', 'public.ai_reservations', 'select') as ok");
    expect(rows[0].ok).toBe(false);
  });
});

describe("idempotent reserve / commit / release", () => {
  it("reserving twice with one id gives one reservation; committing twice counts once", async () => {
    const u = await newUser();
    const id = randomUUID();
    expect(await reserve(id, u.id)).toMatchObject({ ok: true, code: "reserved" });
    expect(await reserve(id, u.id)).toMatchObject({ ok: true, code: "already_reserved" });
    expect(await commit(id)).toMatchObject({ ok: true, code: "committed", used: 1 });
    expect(await commit(id)).toMatchObject({ ok: true, code: "already_committed", used: 1 });
    expect(await used(u.id)).toBe(1);
    expect(await release(id)).toMatchObject({ ok: false, code: "already_committed" });
    expect(await used(u.id)).toBe(1);
    expect(await reserve(id, u.id)).toMatchObject({ ok: false, code: "already_committed" });
  });

  it("releasing twice is harmless, uses no quota, and the id can't be reused", async () => {
    const u = await newUser();
    const id = randomUUID();
    await reserve(id, u.id);
    expect(await release(id)).toMatchObject({ ok: true, code: "released" });
    expect(await release(id)).toMatchObject({ ok: true, code: "already_released" });
    expect(await commit(id)).toMatchObject({ ok: false, code: "already_released" });
    expect(await used(u.id)).toBe(0);
    expect(await reserve(id, u.id)).toMatchObject({ ok: false, code: "already_released" });
  });

  it("an id belonging to another user or feature is refused", async () => {
    const a = await newUser();
    const b = await newUser();
    const id = randomUUID();
    await reserve(id, a.id);
    expect(await reserve(id, b.id)).toMatchObject({ ok: false, code: "key_conflict" });
    expect(await reserve(id, a.id, { feature: "tutor" })).toMatchObject({ ok: false, code: "key_conflict" });
  });

  it("unknown ids are reported, not crashed on", async () => {
    expect(await commit(randomUUID())).toMatchObject({ ok: false, code: "not_found" });
    expect(await release(randomUUID())).toMatchObject({ ok: false, code: "not_found" });
  });

  it("commits go to the counter for their own feature", async () => {
    const u = await newUser();
    const id = randomUUID();
    await reserve(id, u.id, { feature: "tutor", limit: 30 });
    await commit(id);
    expect(await used(u.id, "tutor_count")).toBe(1);
    expect(await used(u.id, "ai_marked_count")).toBe(0);
  });
});

describe("monthly limit counts requests still in progress", () => {
  it("two in-flight requests fill a limit of 2", async () => {
    const u = await newUser();
    expect((await reserve(randomUUID(), u.id, { limit: 2 })).ok).toBe(true);
    expect((await reserve(randomUUID(), u.id, { limit: 2 })).ok).toBe(true);
    expect(await reserve(randomUUID(), u.id, { limit: 2 })).toMatchObject({ ok: false, code: "limit_reached", used: 0, inflight: 2, limit: 2 });
  });

  it("10 simultaneous requests with 1 answer left: exactly 1 is reserved", async () => {
    const u = await newUser();
    await setUsed(u.id, 19);
    const clients = await Promise.all(Array.from({ length: 10 }, async () => {
      const c = new pg.Client({ connectionString: DB_URL });
      await c.connect();
      return c;
    }));
    try {
      const results = await Promise.all(clients.map((c) => reserve(randomUUID(), u.id, { limit: 20 }, c)));
      const ok = results.filter((r) => r.ok);
      expect(ok.length).toBe(1);
      expect(results.filter((r) => r.code === "limit_reached").length).toBe(9);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });

  it("a released request frees its place", async () => {
    const u = await newUser();
    const id = randomUUID();
    await reserve(id, u.id, { limit: 1 });
    expect((await reserve(randomUUID(), u.id, { limit: 1 })).code).toBe("limit_reached");
    await release(id);
    expect((await reserve(randomUUID(), u.id, { limit: 1 })).ok).toBe(true);
  });
});

describe("burst limit", () => {
  it("allows 6 requests a minute (any outcome) and refuses the 7th with a wait time", async () => {
    const u = await newUser({ plan: "premium" });
    for (let i = 0; i < 6; i++) {
      const id = randomUUID();
      expect((await reserve(id, u.id, { limit: 300, burst: 6 })).ok).toBe(true);
      if (i % 2) await release(id); // failed requests still count towards the burst limit
    }
    const r = await reserve(randomUUID(), u.id, { limit: 300, burst: 6 });
    expect(r).toMatchObject({ ok: false, code: "rate_limited" });
    expect(r.retry_after_s).toBeGreaterThanOrEqual(1);
    expect(r.retry_after_s).toBeLessThanOrEqual(60);
  });

  it("counts simultaneous requests: 10 at once with a burst of 6 lets 6 through", async () => {
    const u = await newUser({ plan: "premium" });
    const clients = await Promise.all(Array.from({ length: 10 }, async () => {
      const c = new pg.Client({ connectionString: DB_URL });
      await c.connect();
      return c;
    }));
    try {
      const results = await Promise.all(clients.map((c) => reserve(randomUUID(), u.id, { limit: 300, burst: 6 }, c)));
      expect(results.filter((r) => r.ok).length).toBe(6);
      expect(results.filter((r) => r.code === "rate_limited").length).toBe(4);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });

  it("requests older than a minute no longer count", async () => {
    const u = await newUser({ plan: "premium" });
    for (let i = 0; i < 6; i++) await reserve(randomUUID(), u.id, { limit: 300, burst: 6 });
    await db().query("update public.ai_reservations set created_at = created_at - interval '61 seconds' where user_id = $1", [u.id]);
    expect((await reserve(randomUUID(), u.id, { limit: 300, burst: 6 })).ok).toBe(true);
  });
});

describe("global daily cap", () => {
  it("counts every user's requests, in flight or not, and holds under concurrency", async () => {
    const today = Number((await db().query("select count(*) as n from public.ai_reservations where created_at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'")).rows[0].n);
    const users = await Promise.all(Array.from({ length: 8 }, () => newUser()));
    const clients = await Promise.all(users.map(async () => {
      const c = new pg.Client({ connectionString: DB_URL });
      await c.connect();
      return c;
    }));
    try {
      const results = await Promise.all(users.map((u, i) => reserve(randomUUID(), u.id, { cap: today + 3 }, clients[i])));
      expect(results.filter((r) => r.ok).length).toBe(3);
      expect(results.filter((r) => r.code === "global_cap").length).toBe(5);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });

  it("system jobs (no user) count towards the cap and skip per-user limits", async () => {
    const r = await reserve(randomUUID(), null, { feature: "report", limit: NO_LIMIT, burst: NO_LIMIT });
    expect(r.ok).toBe(true);
  });
});

describe("recovery from crashed, abandoned and timed-out requests", () => {
  it("an unsettled reservation stops counting after its TTL, without using quota", async () => {
    const u = await newUser();
    const stuck = randomUUID();
    await reserve(stuck, u.id, { limit: 1, ttl: 10 });
    expect((await reserve(randomUUID(), u.id, { limit: 1 })).code).toBe("limit_reached");
    // Simulate the server dying: the TTL passes with no commit or release.
    await db().query("update public.ai_reservations set expires_at = now() - interval '1 second' where id = $1", [stuck]);
    const fresh = randomUUID();
    expect((await reserve(fresh, u.id, { limit: 1 })).ok).toBe(true);
    expect(await used(u.id)).toBe(0);
    await release(fresh);

    const swept = (await db().query("select public.expire_ai_reservations() as n")).rows[0].n;
    expect(swept).toBeGreaterThanOrEqual(1);
    expect(await status(stuck)).toBe("expired");
    expect(await reserve(stuck, u.id, { limit: 1 })).toMatchObject({ ok: false, code: "already_expired" });
  });

  it("a late answer for an expired reservation is still counted exactly once", async () => {
    const u = await newUser();
    const id = randomUUID();
    await reserve(id, u.id, { ttl: 10 });
    await db().query("update public.ai_reservations set expires_at = now() - interval '1 second' where id = $1", [id]);
    await db().query("select public.expire_ai_reservations()");
    expect(await commit(id)).toMatchObject({ ok: true, code: "committed", used: 1 });
    expect(await commit(id)).toMatchObject({ code: "already_committed", used: 1 });
    expect(await used(u.id)).toBe(1);
  });

  it("the hourly clean-up job is scheduled", async () => {
    const { rows } = await db().query("select schedule from cron.job where jobname = 'expire-ai-reservations'");
    expect(rows[0]?.schedule).toBe("23 * * * *");
  });

  it("rejects silly TTLs and unknown features", async () => {
    const u = await newUser();
    await expect(reserve(randomUUID(), u.id, { ttl: 1 })).rejects.toThrow(/ttl/);
    await expect(reserve(randomUUID(), u.id, { feature: "poetry" })).rejects.toThrow(/unknown AI feature/);
  });
});

describe("record_submission", () => {
  const exerciseId = async (slug: string) => (await db().query("select id from public.exercises where slug = $1", [slug])).rows[0].id as string;
  const base = (user: string, ex: string) => [user, ex, "=SUM(C2:C9)", "correct", 100, 10, {}, [], 0.9, "n8n", true];

  it("the old 15-argument call used by the current production app still works", async () => {
    const u = await newUser();
    const ex = await exerciseId("x1");
    const { rows } = await db().query(
      `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => $3, p_verdict => $4, p_score => $5, p_verdict_xp => $6,
        p_feedback => $7, p_mistakes => $8, p_confidence => $9, p_source => $10, p_ai_marked => $11,
        p_model => 'old', p_tokens => 700, p_cost => 0.0004, p_latency_ms => 900) as r`,
      base(u.id, ex),
    );
    expect(rows[0].r.used).toBe(1);
    expect(await used(u.id)).toBe(1);
    const log = (await db().query("select feature, estimated_cost, commercial_cost_est, reservation_id from public.ai_evaluation_logs where user_id = $1", [u.id])).rows[0];
    expect(log).toMatchObject({ feature: "marking", reservation_id: null });
    expect(Number(log.estimated_cost)).toBeCloseTo(0.0004, 6);
  });

  it("with a reservation: commits it, stores the evidence, and a retry does not double count", async () => {
    const u = await newUser();
    const ex = await exerciseId("x1");
    const id = randomUUID();
    await reserve(id, u.id);
    const call = () =>
      db().query(
        `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => $3, p_verdict => $4, p_score => $5, p_verdict_xp => $6,
          p_feedback => $7, p_mistakes => $8, p_confidence => $9, p_source => $10, p_ai_marked => $11,
          p_model => 'qwen36-35b-a3b', p_tokens => 650, p_cost => 0.0006, p_latency_ms => 1200,
          p_reservation_id => $12, p_prompt_version => 'grade-v3.1', p_rules => '{"fired":["eq"],"capped":true}'::jsonb,
          p_n8n_execution_id => '4242', p_input_tokens => 560, p_output_tokens => 90, p_tokens_estimated => true,
          p_actual_cost => 0, p_commercial_cost => 0.0006) as r`,
        [...base(u.id, ex), id],
      );
    const first = (await call()).rows[0].r;
    expect(first).toMatchObject({ xp_awarded: 10, used: 1 });
    expect(await status(id)).toBe("committed");

    const again = (await call()).rows[0].r;
    expect(again).toMatchObject({ duplicate: true, xp_awarded: 0, used: 1, submission_id: first.submission_id });
    expect(await used(u.id)).toBe(1);
    expect(Number((await db().query("select count(*) as n from public.exercise_submissions where user_id = $1", [u.id])).rows[0].n)).toBe(1);
    expect(Number((await db().query("select total_xp from public.user_statistics where user_id = $1", [u.id])).rows[0].total_xp)).toBe(10);

    const log = (await db().query("select * from public.ai_evaluation_logs where user_id = $1", [u.id])).rows;
    expect(log.length).toBe(1);
    expect(log[0]).toMatchObject({
      feature: "marking",
      reservation_id: id,
      prompt_version: "grade-v3.1",
      verdict: "correct",
      n8n_execution_id: "4242",
      input_tokens: 560,
      output_tokens: 90,
      tokens_estimated: true,
      rules: { fired: ["eq"], capped: true },
    });
    expect(Number(log[0].actual_cost)).toBe(0);
    expect(Number(log[0].commercial_cost_est)).toBeCloseTo(0.0006, 6);
  });

  it("refuses a released reservation or someone else's", async () => {
    const a = await newUser();
    const b = await newUser();
    const ex = await exerciseId("x1");
    const rel = randomUUID();
    await reserve(rel, a.id);
    await release(rel);
    const q = (user: string, res: string) =>
      db().query(
        `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => $3, p_verdict => $4, p_score => $5, p_verdict_xp => $6,
          p_feedback => $7, p_mistakes => $8, p_confidence => $9, p_source => $10, p_ai_marked => $11, p_reservation_id => $12)`,
        [...base(user, ex), res],
      );
    await expect(q(a.id, rel)).rejects.toThrow(/released/);
    const other = randomUUID();
    await reserve(other, a.id);
    await expect(q(b.id, other)).rejects.toThrow(/another user/);
    expect(await used(a.id)).toBe(0);
  });
});

describe("housekeeping from the advisor report", () => {
  it("the six flagged foreign keys now have indexes", async () => {
    const want = ["ai_logs_submission_idx", "certificates_course_idx", "error_log_user_idx", "submissions_exercise_idx", "review_queue_resolved_by_idx", "user_progress_lesson_idx"];
    const { rows } = await db().query("select indexname from pg_indexes where schemaname = 'public' and indexname = any($1)", [want]);
    expect(rows.map((r) => r.indexname).sort()).toEqual([...want].sort());
  });

  it("admins can record their own verdict on a review; learners cannot touch the queue", async () => {
    const { rows } = await db().query("select has_column_privilege('authenticated', 'public.review_queue', 'admin_verdict', 'update') as ok");
    expect(rows[0].ok).toBe(true); // RLS then limits it to admins
    const learner = await newUser();
    const c = await db().connect();
    try {
      await c.query("begin");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: learner.id, role: "authenticated" })]);
      await c.query("set local role authenticated");
      const r = await c.query("update public.review_queue set admin_verdict = 'correct' returning id");
      expect(r.rowCount).toBe(0);
      await c.query("rollback");
    } finally {
      c.release();
    }
    // Put one item in the queue (an "unsure" marking), then try an invalid verdict.
    const ex = (await db().query("select id from public.exercises where slug = 's1'")).rows[0].id;
    await db().query(
      `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => 'hmm', p_verdict => 'unsure', p_score => null,
        p_verdict_xp => 0, p_feedback => '{}'::jsonb, p_mistakes => '[]'::jsonb, p_confidence => 0.3, p_source => 'n8n', p_ai_marked => false)`,
      [learner.id, ex],
    );
    expect(Number((await db().query("select count(*) as n from public.review_queue")).rows[0].n)).toBeGreaterThan(0);
    await expect(db().query("update public.review_queue set admin_verdict = 'great'")).rejects.toThrow(/review_admin_verdict_chk/);
  });
});

beforeAll(async () => {
  // Sanity: the stack has the Phase 1A migration.
  const { rows } = await db().query("select to_regclass('public.ai_reservations') as t");
  expect(rows[0].t).toBe("ai_reservations");
});
