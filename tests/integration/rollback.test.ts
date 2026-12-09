// The Phase 1A rollback script removes the schema cleanly, the pre-1A record_submission
// works again, and the migration can be re-applied afterwards (leaving the stack as it was).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createUser, db } from "../stack/stack";

const root = join(__dirname, "../..");
const up = readFileSync(join(root, "supabase/migrations/20261206000001_phase1a_reliability.sql"), "utf8");
const down = readFileSync(join(root, "supabase/rollback/20261206000001_phase1a_reliability.down.sql"), "utf8");
const exists = async (sql: string) => (await db().query(sql)).rows[0].x as boolean;

describe("Phase 1A rollback", () => {
  it("down script removes Phase 1A, keeps learner data, restores the old function; up re-applies", async () => {
    const u = await createUser(`rollback-${Date.now()}@test.local`);
    const ex = (await db().query("select id from public.exercises where slug = 'x1'")).rows[0].id;
    const call = `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => '=SUM(C2:C9)', p_verdict => 'correct',
      p_score => 100, p_verdict_xp => 10, p_feedback => '{}'::jsonb, p_mistakes => '[]'::jsonb, p_confidence => 0.9, p_source => 'n8n',
      p_ai_marked => true, p_model => 'm', p_tokens => 1, p_cost => 0, p_latency_ms => 1) as r`;
    await db().query(call, [u.id, ex]);

    await db().query(down);
    expect(await exists("select to_regclass('public.ai_reservations') is null as x")).toBe(true);
    expect(await exists("select not exists (select 1 from pg_proc where proname in ('reserve_ai_call','commit_ai_call','release_ai_call')) as x")).toBe(true);
    expect(await exists("select not exists (select 1 from cron.job where jobname = 'expire-ai-reservations') as x")).toBe(true);
    expect(await exists("select count(*) = 1 as x from pg_proc where proname = 'record_submission'")).toBe(true);
    expect(await exists("select has_function_privilege('authenticated', 'public.record_submission(uuid,uuid,text,text,int,int,jsonb,jsonb,numeric,text,boolean,text,int,numeric,int)', 'execute') = false as x")).toBe(true);
    // Learner data survives.
    expect(Number((await db().query("select count(*) as n from public.exercise_submissions where user_id = $1", [u.id])).rows[0].n)).toBe(1);
    // The pre-1A app's call works on the rolled-back schema.
    const r = (await db().query(call, [u.id, ex])).rows[0].r;
    expect(r.used).toBe(2);

    await db().query(up);
    expect(await exists("select to_regclass('public.ai_reservations') is not null as x")).toBe(true);
    expect(await exists("select exists (select 1 from cron.job where jobname = 'expire-ai-reservations') as x")).toBe(true);
    expect((await db().query(call, [u.id, ex])).rows[0].r.used).toBe(3);
  });

  it("the migration is safe to run twice", async () => {
    await db().query(up);
    expect(await exists("select count(*) = 1 as x from pg_proc where proname = 'reserve_ai_call'")).toBe(true);
  });
});

describe("Marketing Lab rollback", () => {
  const labUp = readFileSync(join(root, "supabase/migrations/20261209000001_marketing_lab.sql"), "utf8");
  const labDown = readFileSync(join(root, "supabase/rollback/20261209000001_marketing_lab.down.sql"), "utf8");
  it("down removes the Lab and leaves the league working; up re-applies and is safe to run twice", async () => {
    await db().query(labDown);
    expect(await exists("select to_regclass('public.lab_runs') is null as x")).toBe(true);
    expect(await exists("select not exists (select 1 from pg_proc where proname = 'record_lab_run') as x")).toBe(true);
    expect(await exists("select exists (select 1 from pg_proc where proname = 'weekly_leaderboard') as x")).toBe(true);
    await db().query("select * from public.weekly_leaderboard()");
    await db().query(labUp);
    await db().query(labUp);
    expect(await exists("select to_regclass('public.lab_runs') is not null as x")).toBe(true);
    expect(await exists("select has_function_privilege('authenticated', 'public.record_lab_run(uuid,uuid,text,text,text,jsonb,jsonb,int,boolean,int,text)', 'execute') = false as x")).toBe(true);
    await db().query("select * from public.weekly_leaderboard()");
  });
});

describe("Freelancing Lab rollback", () => {
  const flUp = readFileSync(join(root, "supabase/migrations/20261210000001_freelancing_lab.sql"), "utf8");
  const flDown = readFileSync(join(root, "supabase/rollback/20261210000001_freelancing_lab.down.sql"), "utf8");
  it("down removes the Freelancing Lab and leaves the league working; up re-applies and is safe to run twice", async () => {
    await db().query(flDown);
    for (const t of ["freelance_profiles", "freelance_gigs", "freelance_saved_jobs", "freelance_proposals", "freelance_messages", "freelance_xp"]) {
      expect(await exists(`select to_regclass('public.${t}') is null as x`)).toBe(true);
    }
    expect(await exists("select not exists (select 1 from pg_proc where proname in ('record_freelance_proposal', 'award_freelance_xp', 'freelance_add_xp')) as x")).toBe(true);
    await db().query("select * from public.weekly_leaderboard()");
    await db().query(flUp);
    await db().query(flUp);
    expect(await exists("select to_regclass('public.freelance_proposals') is not null as x")).toBe(true);
    expect(await exists("select has_function_privilege('authenticated', 'public.record_freelance_proposal(uuid,uuid,text,jsonb,jsonb,int,text,jsonb,int,text,int,int)', 'execute') = false as x")).toBe(true);
    expect(await exists("select has_function_privilege('authenticated', 'public.award_freelance_xp(uuid,text,text,int)', 'execute') = false as x")).toBe(true);
    expect(await exists("select has_table_privilege('authenticated', 'public.freelance_profiles', 'insert') = false as x")).toBe(true);
    await db().query("select * from public.weekly_leaderboard()");
  });
});
