/**
 * Phase 2 tests: accounts, saved data, and isolation between users (RLS).
 * Runs against a real Supabase project and the running app.
 *
 *   BASE_URL=http://localhost:3000 npx tsx scripts/test-isolation.ts
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
 * SUPABASE_SERVICE_ROLE_KEY from the environment or .env.local.
 * Creates throwaway users (isolation.*@example.com) and deletes them at the end.
 * Email confirmation must be off for the project (see README) or sign-up returns no session.
 */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (existsSync(".env.local"))
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
if (!URL_ || !ANON || !SERVICE) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const fresh = () => createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });

const results: { group: string; name: string; ok: boolean; detail: string }[] = [];
let group = "";
async function check(name: string, fn: () => Promise<string | void>) {
  try {
    const d = await fn();
    results.push({ group, name, ok: true, detail: d || "" });
    console.log("  PASS", name, d ? `(${d})` : "");
  } catch (e) {
    results.push({ group, name, ok: false, detail: (e as Error).message });
    console.log("  FAIL", name, "->", (e as Error).message);
  }
}
function assert(c: unknown, msg: string): asserts c {
  if (!c) throw new Error(msg);
}

type User = { id: string; email: string; password: string; client: SupabaseClient; token: string };

async function signUp(label: string, name: string): Promise<User> {
  const email = `isolation.${label}.${Date.now()}@example.com`;
  const password = "Password123!";
  const client = fresh();
  const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: name } } });
  if (error) throw new Error("signUp: " + error.message);
  if (!data.session) throw new Error("signUp returned no session. Turn off email confirmation for this test.");
  return { id: data.user!.id, email, password, client, token: data.session.access_token };
}

async function grade(token: string, exerciseSlug: string, answer: string, extra: Record<string, unknown> = {}) {
  const res = await fetch(BASE + "/api/grade", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ exerciseSlug, answer, ...extra }),
  });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

const LESSON1 = [
  { slug: "smm-1-1-q1", answer: "b" },
  { slug: "smm-1-1-q2", answer: "true" },
  { slug: "smm-1-1-q3", answer: "Planning, creating content, publishing posts, engaging with comments and DMs, and measuring results with analytics." },
  { slug: "smm-1-1-q4", answer: "b" },
];

async function main() {
  const created: string[] = [];
  const { data: lessonRow } = await admin.from("lessons").select("id").eq("slug", "what-smm-does").single();
  const lessonId = lessonRow!.id as string;

  // ------------------------------------------------------------------ registration and profile
  group = "Accounts";
  console.log("\n" + group);
  let A!: User;
  let B!: User;
  await check("Registration: user A signs up and gets a session", async () => {
    A = await signUp("a", "Ali Raza");
    created.push(A.id);
  });
  await check("Profile row created by database trigger, with name and email", async () => {
    const { data } = await A.client.from("profiles").select("*").eq("id", A.id).single();
    assert(data?.full_name === "Ali Raza" && data?.email === A.email, JSON.stringify(data));
    assert(data.plan === "free" && data.is_admin === false, "defaults wrong");
    const { data: st } = await A.client.from("user_statistics").select("*").eq("user_id", A.id).single();
    assert(st && st.total_xp === 0, "statistics row missing");
  });
  await check("Duplicate sign-up with the same email is rejected or gives no new session", async () => {
    const { data, error } = await fresh().auth.signUp({ email: A.email, password: "Password123!" });
    assert(error || !data.session || data.user?.id === A.id, "duplicate account created");
    return error ? error.message : "no new account";
  });
  await check("Login with wrong password fails", async () => {
    const { error } = await fresh().auth.signInWithPassword({ email: A.email, password: "wrong-password" });
    assert(error, "wrong password accepted");
    return error.message;
  });
  await check("Onboarding storage: A saves language, level, goals, daily goal", async () => {
    const { error } = await A.client
      .from("profiles")
      .update({ preferred_language: "ur", skill_level: "some", learning_goals: ["job", "cv"], onboarded_at: new Date().toISOString() })
      .eq("id", A.id);
    assert(!error, error?.message ?? "");
    const { error: e2 } = await A.client.from("user_statistics").update({ daily_goal: 50 }).eq("user_id", A.id);
    assert(!e2, e2?.message ?? "");
    const { data } = await A.client.from("profiles").select("preferred_language, skill_level, learning_goals, onboarded_at").eq("id", A.id).single();
    const { data: st } = await A.client.from("user_statistics").select("daily_goal").eq("user_id", A.id).single();
    assert(data?.preferred_language === "ur" && data.skill_level === "some" && data.learning_goals.join() === "job,cv" && data.onboarded_at && st?.daily_goal === 50, JSON.stringify({ data, st }));
  });

  // ------------------------------------------------------------------ 1. A completes a lesson
  group = "1. User A completes lessons";
  console.log("\n" + group);
  await check("Submissions saved through /api/grade with XP", async () => {
    let xp = 0;
    for (const e of LESSON1) {
      const r = await grade(A.token, e.slug, e.answer);
      assert(r.status === 200 && r.body.ok, `${e.slug}: ${r.status} ${JSON.stringify(r.body)}`);
      assert(r.body.verdict === "correct", `${e.slug} verdict ${r.body.verdict}`);
      xp += r.body.xpAwarded as number;
    }
    assert(xp === 80, "xp " + xp);
    return "4 correct answers, +80 XP";
  });
  await check("Lesson completion saved (complete_lesson)", async () => {
    const { data, error } = await A.client.rpc("complete_lesson", { p_lesson_id: lessonId });
    assert(!error, error?.message ?? "");
    const row = Array.isArray(data) ? data[0] : data;
    assert(row.completed === true && row.score === 100, JSON.stringify(row));
  });
  await check("XP, streak and lessons completed updated", async () => {
    const { data } = await A.client.from("user_statistics").select("*").eq("user_id", A.id).single();
    assert(data.total_xp === 80 && data.current_streak === 1 && data.lessons_completed === 1, JSON.stringify(data));
  });
  await check("Repeating a correct answer does not farm XP", async () => {
    const r = await grade(A.token, "smm-1-1-q1", "b");
    assert(r.body.xpAwarded === 0, "xp " + r.body.xpAwarded);
    const { data } = await A.client.rpc("complete_lesson", { p_lesson_id: lessonId });
    const { data: st } = await A.client.from("user_statistics").select("total_xp, lessons_completed").eq("user_id", A.id).single();
    assert(st!.total_xp === 80 && st!.lessons_completed === 1, "stats changed: " + JSON.stringify(st) + JSON.stringify(data));
  });
  await check("Progress and history retrieval (own rows, with exercise info)", async () => {
    const { data: pr } = await A.client.from("user_progress").select("*").eq("user_id", A.id);
    const { data: subs, error } = await A.client
      .from("exercise_submissions")
      .select("id, verdict, feedback, evaluation_source, exercise:exercises!inner(slug, lesson_id)")
      .eq("user_id", A.id)
      .order("created_at");
    assert(!error, error?.message ?? "");
    assert(pr?.length === 1 && pr[0].status === "completed", "progress " + JSON.stringify(pr));
    assert(subs?.length === 5 && subs.every((s) => s.evaluation_source === "demo"), "subs " + subs?.length);
    return `${subs.length} submissions, all labelled demo`;
  });

  // ------------------------------------------------------------------ 2. B sees only own empty data
  group = "2. User B sees only their own empty dashboard";
  console.log("\n" + group);
  await check("User B signs up", async () => {
    B = await signUp("b", "Bina Khan");
    created.push(B.id);
  });
  await check("B's stats, progress and submissions are empty", async () => {
    const { data: st } = await B.client.from("user_statistics").select("*").eq("user_id", B.id).single();
    const { data: pr } = await B.client.from("user_progress").select("*");
    const { data: subs } = await B.client.from("exercise_submissions").select("*");
    assert(st?.total_xp === 0 && st.lessons_completed === 0, "stats " + JSON.stringify(st));
    assert(pr?.length === 0 && subs?.length === 0, `progress ${pr?.length} subs ${subs?.length}`);
  });
  await check("Unfiltered selects on every user table return only B's own rows", async () => {
    for (const t of ["profiles", "user_statistics", "user_progress", "exercise_submissions", "usage_counters", "ai_evaluation_logs"]) {
      const { data, error } = await B.client.from(t).select("*");
      assert(!error, `${t}: ${error?.message}`);
      const foreign = (data ?? []).filter((r: Record<string, unknown>) => (r.user_id ?? r.id) !== B.id);
      assert(foreign.length === 0, `${t} leaked ${foreign.length} rows`);
    }
  });

  // ------------------------------------------------------------------ 3. A logs out and in
  group = "3. User A logs out and in again";
  console.log("\n" + group);
  await check("Progress intact after logout and new login", async () => {
    await A.client.auth.signOut();
    const c = fresh();
    const { data, error } = await c.auth.signInWithPassword({ email: A.email, password: A.password });
    assert(!error && data.session, error?.message ?? "no session");
    A.client = c;
    A.token = data.session.access_token;
    const { data: st } = await c.from("user_statistics").select("total_xp, lessons_completed").eq("user_id", A.id).single();
    const { data: subs } = await c.from("exercise_submissions").select("id");
    const { data: prof } = await c.from("profiles").select("preferred_language").eq("id", A.id).single();
    assert(st?.total_xp === 80 && st.lessons_completed === 1 && subs?.length === 5 && prof?.preferred_language === "ur", JSON.stringify({ st, n: subs?.length, prof }));
    return "XP 80, 1 lesson, 5 submissions, language kept";
  });

  // ------------------------------------------------------------------ 4. B cannot touch A's data
  group = "4. B cannot read or change A's data";
  console.log("\n" + group);
  const { data: aSub } = await admin.from("exercise_submissions").select("id").eq("user_id", A.id).limit(1).single();
  await check("B cannot read A's submissions, progress, statistics or profile by ID", async () => {
    const reads = await Promise.all([
      B.client.from("exercise_submissions").select("*").eq("user_id", A.id),
      B.client.from("exercise_submissions").select("*").eq("id", aSub!.id),
      B.client.from("user_progress").select("*").eq("user_id", A.id),
      B.client.from("user_statistics").select("*").eq("user_id", A.id),
      B.client.from("profiles").select("*").eq("id", A.id),
      B.client.from("usage_counters").select("*").eq("user_id", A.id),
    ]);
    reads.forEach((r, i) => assert((r.data ?? []).length === 0, `read ${i} returned ${r.data?.length} rows`));
  });
  await check("B cannot update A's profile, statistics or submissions", async () => {
    await B.client.from("profiles").update({ full_name: "HACKED" }).eq("id", A.id);
    await B.client.from("user_statistics").update({ daily_goal: 500 }).eq("user_id", A.id);
    await B.client.from("exercise_submissions").update({ verdict: "incorrect" }).eq("user_id", A.id);
    const { data: p } = await admin.from("profiles").select("full_name").eq("id", A.id).single();
    const { data: s } = await admin.from("user_statistics").select("daily_goal").eq("user_id", A.id).single();
    const { data: subs } = await admin.from("exercise_submissions").select("verdict").eq("user_id", A.id);
    assert(p!.full_name === "Ali Raza" && s!.daily_goal === 50 && subs!.every((x) => x.verdict === "correct"), "A's data changed");
  });
  await check("B cannot delete A's rows", async () => {
    await B.client.from("exercise_submissions").delete().eq("user_id", A.id);
    await B.client.from("user_progress").delete().eq("user_id", A.id);
    await B.client.from("profiles").delete().eq("id", A.id);
    const { count } = await admin.from("exercise_submissions").select("id", { count: "exact", head: true }).eq("user_id", A.id);
    const { count: pc } = await admin.from("user_progress").select("lesson_id", { count: "exact", head: true }).eq("user_id", A.id);
    assert(count === 5 && pc === 1, `subs ${count} progress ${pc}`);
  });
  await check("B cannot insert rows for A (or for itself) directly", async () => {
    const { data: ex } = await B.client.from("learner_exercises").select("id").limit(1).single();
    const tries = await Promise.all([
      B.client.from("exercise_submissions").insert({ user_id: A.id, exercise_id: ex!.id, submitted_answer: "x", verdict: "correct", evaluation_source: "n8n", xp_awarded: 999 }),
      B.client.from("exercise_submissions").insert({ user_id: B.id, exercise_id: ex!.id, submitted_answer: "x", verdict: "correct", evaluation_source: "n8n", xp_awarded: 999 }),
      B.client.from("user_progress").insert({ user_id: A.id, lesson_id: lessonId, status: "completed" }),
      B.client.from("usage_counters").insert({ user_id: B.id, month: "2026-11-01", ai_marked_count: 0 }),
    ]);
    tries.forEach((t, i) => assert(t.error, `insert ${i} was allowed`));
    return tries[0].error!.message;
  });
  await check("Sending A's user ID to /api/grade does not write to A's account", async () => {
    const r = await grade(B.token, "smm-1-1-q1", "b", { user_id: A.id, userId: A.id });
    assert(r.status === 200, "status " + r.status);
    const { count: a } = await admin.from("exercise_submissions").select("id", { count: "exact", head: true }).eq("user_id", A.id);
    const { count: b } = await admin.from("exercise_submissions").select("id", { count: "exact", head: true }).eq("user_id", B.id);
    assert(a === 5 && b === 1, `A ${a}, B ${b}`);
  });
  await check("/api/grade rejects missing or forged tokens", async () => {
    const r1 = await fetch(BASE + "/api/grade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ exerciseSlug: "smm-1-1-q1", answer: "b" }) });
    const forged = A.token.slice(0, -4) + "AAAA";
    const r2 = await grade(forged, "smm-1-1-q1", "b");
    assert(r1.status === 401 && r2.status === 401, `${r1.status} ${r2.status}`);
  });
  await check("B cannot call record_submission (server-only function)", async () => {
    const { error } = await B.client.rpc("record_submission", {
      p_user_id: A.id, p_exercise_id: aSub!.id, p_answer: "x", p_verdict: "correct", p_score: 100, p_verdict_xp: 1000,
      p_feedback: {}, p_mistakes: [], p_confidence: 1, p_source: "n8n", p_ai_marked: false,
    });
    assert(error, "allowed");
    return error.message;
  });
  await check("Answers and rubrics are not readable by learners", async () => {
    const r1 = await B.client.from("exercises").select("correct_answer").limit(1);
    const r2 = await B.client.from("exercises").select("evaluation_criteria").limit(1);
    const r3 = await B.client.from("exercises").select("*").limit(1);
    const r4 = await B.client.from("learner_exercises").select("*").limit(1);
    assert(r1.error && r2.error && r3.error, "hidden columns readable");
    assert(!r4.error && r4.data!.length === 1 && !("correct_answer" in r4.data![0]) && !("explanation" in r4.data![0]), "view problem");
  });
  await check("Signed-out visitors cannot read lessons or exercises", async () => {
    const anon = fresh();
    const r1 = await anon.from("lessons").select("id").limit(1);
    const r2 = await anon.from("learner_exercises").select("id").limit(1);
    assert((r1.error || r1.data?.length === 0) && (r2.error || r2.data?.length === 0), "anon can read content");
  });

  // ------------------------------------------------------------------ 5. Normal user limits
  group = "5. Normal user cannot reach admin data or change plan/XP";
  console.log("\n" + group);
  await check("B cannot change own plan, is_admin, XP, streak, lesson count or usage", async () => {
    const tries = await Promise.all([
      B.client.from("profiles").update({ plan: "premium" }).eq("id", B.id),
      B.client.from("profiles").update({ is_admin: true }).eq("id", B.id),
      B.client.from("user_statistics").update({ total_xp: 99999 }).eq("user_id", B.id),
      B.client.from("user_statistics").update({ current_streak: 365 }).eq("user_id", B.id),
      B.client.from("user_statistics").update({ lessons_completed: 50 }).eq("user_id", B.id),
      B.client.from("usage_counters").update({ ai_marked_count: 0 }).eq("user_id", B.id),
    ]);
    tries.forEach((t, i) => assert(t.error, `update ${i} allowed`));
    const { data: p } = await admin.from("profiles").select("plan, is_admin").eq("id", B.id).single();
    const { data: s } = await admin.from("user_statistics").select("total_xp").eq("user_id", B.id).single();
    assert(p!.plan === "free" && !p!.is_admin && s!.total_xp === 20, JSON.stringify({ p, s }));
    return tries[0].error!.message;
  });
  await check("B cannot read review queue or error log", async () => {
    await admin.from("error_log").insert({ source: "test", message: "isolation test row" });
    const r1 = await B.client.from("review_queue").select("*");
    const r2 = await B.client.from("error_log").select("*");
    assert((r1.data ?? []).length === 0 && (r2.data ?? []).length === 0, "admin data visible");
  });
  await check("Test-mode plan route only changes the caller's own plan", async () => {
    const res = await fetch(BASE + "/api/plan", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${B.token}` }, body: JSON.stringify({ plan: "premium", user_id: A.id }) });
    assert(res.ok, "status " + res.status);
    const { data: pa } = await admin.from("profiles").select("plan").eq("id", A.id).single();
    const { data: pb } = await admin.from("profiles").select("plan").eq("id", B.id).single();
    assert(pa!.plan === "free" && pb!.plan === "premium", JSON.stringify({ pa, pb }));
    await fetch(BASE + "/api/plan", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${B.token}` }, body: JSON.stringify({ plan: "free" }) });
  });

  // Admin page through the real UI (cookie session)
  const require_ = createRequire(import.meta.url);
  const { chromium } = require_("playwright") as typeof import("playwright");
  const browser = await chromium.launch();
  async function adminPageAs(u: User) {
    const page = await (await browser.newContext()).newPage();
    await page.goto(BASE + "/login");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Password").fill(u.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 20_000 });
    await page.goto(BASE + "/admin");
    await page.getByTestId("admin-page").or(page.getByTestId("admin-denied")).or(page.getByText("Loading")).first().waitFor({ timeout: 20_000 });
    return page;
  }
  await check("Normal user B gets 'Admins only' on /admin", async () => {
    await B.client.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", B.id);
    const page = await adminPageAs(B);
    await page.getByTestId("admin-denied").waitFor({ timeout: 15_000 });
    assert((await page.getByTestId("admin-page").count()) === 0, "admin content shown");
  });
  await check("Admin user sees usage per user, errors and review queue", async () => {
    await admin.from("profiles").update({ is_admin: true }).eq("id", A.id);
    const page = await adminPageAs(A);
    await page.getByTestId("admin-page").waitFor({ timeout: 15_000 });
    const html = await page.content();
    assert(html.includes(B.email) && html.includes("isolation test row"), "admin data missing");
    const { data } = await A.client.from("review_queue").select("id");
    return `admin sees ${data?.length ?? 0} review items`;
  });
  await browser.close();

  // Cleanup
  for (const id of created) await admin.auth.admin.deleteUser(id);
  await admin.from("error_log").delete().eq("source", "test");

  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
