/**
 * Phase 3 behaviour tests for /api/grade with n8n marking.
 * Run the app with N8N_GRADE_URL pointing at scripts/mock-n8n.ts (or a real n8n
 * test workflow that supports the same special answers), then:
 *
 *   BASE_URL=http://localhost:3000 MOCK_URL=http://localhost:5679 npx tsx scripts/test-n8n-route.ts
 *
 * Includes one 45-second timeout test.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local"))
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MOCK = process.env.MOCK_URL ?? "http://localhost:5679";

const results: { name: string; ok: boolean }[] = [];
async function check(name: string, fn: () => Promise<string | void>) {
  try {
    const d = await fn();
    results.push({ name, ok: true });
    console.log("PASS", name, d ? `(${d})` : "");
  } catch (e) {
    results.push({ name, ok: false });
    console.log("FAIL", name, "->", (e as Error).message);
  }
}
function assert(c: unknown, msg: string): asserts c {
  if (!c) throw new Error(msg);
}

async function main() {
  const email = `n8n.route.${Date.now()}@example.com`;
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data, error } = await c.auth.signUp({ email, password: "Password123!", options: { data: { full_name: "Route Test" } } });
  if (error || !data.session) throw new Error("sign up failed: " + error?.message);
  const uid = data.user!.id;
  const token = data.session.access_token;

  const grade = async (exerciseSlug: string, answer: string) => {
    const t = Date.now();
    const res = await fetch(BASE + "/api/grade", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ exerciseSlug, answer }) });
    return { status: res.status, body: (await res.json()) as Record<string, any>, ms: Date.now() - t };
  };
  const usage = async () => {
    const { data } = await admin.from("usage_counters").select("ai_marked_count").eq("user_id", uid);
    return data?.[0]?.ai_marked_count ?? 0;
  };
  const hits = async () => ((await (await fetch(MOCK + "/__hits")).json()) as { hits: number }).hits;
  const count = async (table: string, extra: Record<string, string> = {}) => {
    let q = admin.from(table).select("*", { count: "exact", head: true }).eq("user_id", uid);
    for (const [k, v] of Object.entries(extra)) q = q.eq(k, v);
    return (await q).count ?? 0;
  };

  await check("AI exercise (s1) is sent to n8n and saved with evaluation_source = n8n", async () => {
    const h0 = await hits();
    const r = await grade("s1", "Grow our Instagram followers from 1,200 to 2,000 by 30 June by posting 3 reels a week about new arrivals.");
    assert(r.status === 200 && r.body.ok && r.body.source === "n8n", JSON.stringify(r.body));
    assert((await hits()) === h0 + 1, "n8n not called");
    const { data: sub } = await admin.from("exercise_submissions").select("evaluation_source, verdict, xp_awarded").eq("user_id", uid).single();
    assert(sub?.evaluation_source === "n8n", "saved source " + sub?.evaluation_source);
    assert((await usage()) === 1, "usage not 1");
    assert((await count("ai_evaluation_logs", { status: "success" })) === 1, "no ai log");
    return `verdict ${r.body.verdict}, +${r.body.xpAwarded} XP, usage 1/${r.body.usage.limit}`;
  });

  await check("Unsure verdict: 0 XP, follow-up returned, review_queue row added", async () => {
    const r = await grade("s2", "pillars __unsure__");
    assert(r.body.ok && r.body.verdict === "unsure" && r.body.xpAwarded === 0 && r.body.follow, JSON.stringify(r.body));
    const { data: subs } = await admin.from("exercise_submissions").select("id").eq("user_id", uid).eq("verdict", "unsure");
    const { count: n } = await admin.from("review_queue").select("id", { count: "exact", head: true }).in("submission_id", subs!.map((s) => s.id));
    assert(n === 1, "review rows " + n);
  });

  await check("Non-AI exercise uses the demo evaluator, does not call n8n or count usage", async () => {
    const h0 = await hits();
    const u0 = await usage();
    const r = await grade("smm-1-1-q1", "b");
    assert(r.body.ok && r.body.source === "demo", JSON.stringify(r.body));
    assert((await hits()) === h0 && (await usage()) === u0, "n8n called or usage changed");
  });

  for (const [label, marker] of [["HTTP 500", "__500__"], ["wrong JSON shape", "__badshape__"], ["non-JSON body", "__notjson__"]] as const) {
    await check(`n8n ${label}: polite error, attempt not counted, error_log written`, async () => {
      const u0 = await usage();
      const s0 = await count("exercise_submissions");
      const { count: e0 } = await admin.from("error_log").select("id", { count: "exact", head: true }).eq("user_id", uid);
      const r = await grade("x1", `=SUM(C2:C9) ${marker}`);
      assert(r.status === 502 && r.body.ok === false && r.body.code === "grading_failed", JSON.stringify(r.body));
      assert(r.body.message.en === "We could not mark this, please try again.", r.body.message.en);
      assert((await usage()) === u0 && (await count("exercise_submissions")) === s0, "attempt was counted or saved");
      const { count: e1 } = await admin.from("error_log").select("id", { count: "exact", head: true }).eq("user_id", uid);
      assert(e1 === (e0 ?? 0) + 1, "no error_log row");
    });
  }

  await check("n8n timeout after 45 seconds: polite error, not counted", async () => {
    const u0 = await usage();
    const r = await grade("x2", "__timeout__");
    assert(r.body.code === "grading_failed" && r.ms >= 44_000 && r.ms < 55_000, `code ${r.body.code} after ${r.ms} ms`);
    assert((await usage()) === u0, "counted");
    const { data } = await admin.from("error_log").select("message").eq("user_id", uid).order("created_at", { ascending: false }).limit(1);
    assert(data?.[0]?.message.includes("45 seconds"), data?.[0]?.message);
    return `${Math.round(r.ms / 1000)} s`;
  });

  await check("Free limit reached: 'limit reached', n8n not called, usage not incremented", async () => {
    const month = (await admin.from("usage_counters").select("month").eq("user_id", uid).single()).data!.month;
    await admin.from("usage_counters").update({ ai_marked_count: 20 }).eq("user_id", uid).eq("month", month);
    const h0 = await hits();
    const r = await grade("x3", '=IF(C2>=150000,"Target met","Below target")');
    assert(r.status === 429 && r.body.code === "limit_reached", JSON.stringify(r.body));
    assert((await hits()) === h0 && (await usage()) === 20, "n8n called or usage changed");
    return r.body.message.en;
  });

  await check("Premium plan raises the limit to 300", async () => {
    await admin.from("profiles").update({ plan: "premium" }).eq("id", uid);
    const r = await grade("x3", '=IF(C2>=150000,"Target met","Below target")');
    assert(r.body.ok && r.body.source === "n8n" && r.body.usage.limit === 300 && r.body.usage.used === 21, JSON.stringify(r.body));
  });

  await check("n8n URL and key are not in any browser bundle", async () => {
    const key = process.env.N8N_API_KEY_FOR_TEST ?? "test-key";
    const files: string[] = [];
    const walk = (d: string) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
    walk(".next/static");
    const leaks = files.filter((f) => {
      const s = readFileSync(f, "utf8");
      return s.includes(key) || s.includes("N8N_") || s.includes("webhook/grade") || s.includes("SERVICE_ROLE");
    });
    assert(leaks.length === 0, "found in " + leaks.join(", "));
    return `${files.length} files checked`;
  });

  await admin.auth.admin.deleteUser(uid);
  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
