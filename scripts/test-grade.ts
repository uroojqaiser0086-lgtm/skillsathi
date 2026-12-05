/**
 * Sends 24 sample answers (correct, partly, incorrect, unsure for each of
 * x1, x2, x3, s1, s2, s3) and prints expected versus actual verdicts with a pass rate.
 *
 * Through the app's route (default; tests auth, limits and saving too):
 *   BASE_URL=http://localhost:3000 npx tsx scripts/test-grade.ts
 *   Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY
 *   (env or .env.local). Creates a throwaway Premium test user and deletes it after.
 *
 * Straight to n8n (skips the app):
 *   npx tsx scripts/test-grade.ts --direct      (uses N8N_GRADE_URL and N8N_API_KEY)
 *
 * Writes a Markdown report to test-results/grade-report.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local"))
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }

type Case = { slug: string; expected: "correct" | "partly" | "incorrect" | "unsure"; answer: string; why: string };

export const CASES: Case[] = [
  // x1: SUM of all sales
  { slug: "x1", expected: "correct", answer: "=SUM(C2:C9)", why: "right function and range" },
  { slug: "x1", expected: "partly", answer: "SUM(C2:C9)", why: "missing the = sign" },
  { slug: "x1", expected: "incorrect", answer: "=SUM(A2:A9)", why: "adds the Branch column, not Sales" },
  { slug: "x1", expected: "unsure", answer: "=SUM(Sales)", why: "uses a named range that may or may not exist" },
  // x2: SUMIF for Lahore
  { slug: "x2", expected: "correct", answer: '=SUMIF(A2:A9,"Lahore",C2:C9)', why: "range, criteria, sum range" },
  { slug: "x2", expected: "partly", answer: "=SUMIF(A2:A9,Lahore,C2:C9)", why: "Lahore without quotes" },
  { slug: "x2", expected: "incorrect", answer: "=SUM(C2:C9)", why: "adds every branch" },
  { slug: "x2", expected: "unsure", answer: '=SUMIF(Branch,"Lahore",Sales)', why: "named ranges, cannot verify" },
  // x3: IF target
  { slug: "x3", expected: "correct", answer: '=IF(C2>=150000,"Target met","Below target")', why: "matches the task" },
  { slug: "x3", expected: "partly", answer: '=IF(C2>150000,"Target met","Below target")', why: "> instead of >=, misses exactly 150,000" },
  { slug: "x3", expected: "incorrect", answer: "=SUM(C2)", why: "no IF at all" },
  { slug: "x3", expected: "unsure", answer: "=IF(Sales>=150000,\"Target met\",\"Below target\")", why: "named range instead of C2" },
  // s1: SMART goal
  { slug: "s1", expected: "correct", answer: "Grow our Instagram followers from 1,200 to 2,000 by 30 June by posting 3 reels a week about new arrivals and replying to every comment.", why: "specific, number, how, deadline" },
  { slug: "s1", expected: "partly", answer: "Get 500 more followers on Instagram.", why: "no deadline, no plan" },
  { slug: "s1", expected: "incorrect", answer: "We want more followers and likes.", why: "still vague" },
  { slug: "s1", expected: "unsure", answer: "SMART", why: "one word, cannot judge understanding" },
  // s2: content pillars
  { slug: "s2", expected: "correct", answer: "1. New arrivals: a carousel of the Eid lawn collection with prices in PKR. 2. Styling tips: a reel showing three ways to wear one dupatta. 3. Behind the scenes: a story of our tailor finishing an order in Karachi.", why: "3 pillars, each with a post idea" },
  { slug: "s2", expected: "partly", answer: "Product posts, styling tips and behind the scenes.", why: "pillars but no post ideas" },
  { slug: "s2", expected: "incorrect", answer: "Post every day and use lots of hashtags.", why: "not pillars" },
  { slug: "s2", expected: "unsure", answer: "pillars", why: "too short to judge" },
  // s3: one-week calendar
  { slug: "s3", expected: "correct", answer: "Monday 6 pm: reel of our new cold coffee. Wednesday 1 pm: carousel of the lunch deal for PKR 850. Saturday 8 pm: story poll asking which cake to bake next.", why: "day, time, format, idea x3" },
  { slug: "s3", expected: "partly", answer: "Post a reel, a carousel and a story this week about our coffee.", why: "formats but no days or times" },
  { slug: "s3", expected: "incorrect", answer: "Post whenever we have time.", why: "no plan" },
  { slug: "s3", expected: "unsure", answer: "Mon, Wed, Sat", why: "days only, unclear" },
];

async function main() {
  const direct = process.argv.includes("--direct");
  const BASE = process.env.BASE_URL ?? "http://localhost:3000";
  let send: (c: Case) => Promise<{ verdict: string; source: string; detail: string }>;
  let cleanup = async () => {};

  if (direct) {
    const url = process.env.N8N_GRADE_URL;
    const key = process.env.N8N_API_KEY;
    if (!url || !key) throw new Error("Set N8N_GRADE_URL and N8N_API_KEY for --direct");
    send = async (c) => {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-Api-Key": key }, body: JSON.stringify({ lesson_id: c.slug, answer: c.answer }), signal: AbortSignal.timeout(45_000) });
      const txt = await res.text();
      try {
        let j = JSON.parse(txt);
        if (Array.isArray(j)) j = j[0];
        return { verdict: j.verdict ?? `HTTP ${res.status}`, source: "n8n (direct)", detail: `conf ${j.conf}` };
      } catch {
        return { verdict: `HTTP ${res.status}`, source: "n8n (direct)", detail: txt.slice(0, 80) };
      }
    };
  } else {
    const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const c = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const { data, error } = await c.auth.signUp({ email: `grade.test.${Date.now()}@example.com`, password: "Password123!", options: { data: { full_name: "Grade Test" } } });
    if (error || !data.session) throw new Error("Could not create test user (is email confirmation off?): " + error?.message);
    const uid = data.user!.id;
    await admin.from("profiles").update({ plan: "premium" }).eq("id", uid); // 300/month so the limit is not hit
    cleanup = async () => {
      await admin.auth.admin.deleteUser(uid);
    };
    send = async (cs) => {
      const res = await fetch(BASE + "/api/grade", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session!.access_token}` }, body: JSON.stringify({ exerciseSlug: cs.slug, answer: cs.answer }) });
      const j = (await res.json()) as Record<string, any>;
      if (!j.ok) return { verdict: `error:${j.code}`, source: "-", detail: j.message?.en ?? "" };
      return { verdict: j.verdict, source: j.source, detail: `conf ${j.confidence}` };
    };
  }

  const rows: { c: Case; verdict: string; source: string; detail: string; pass: boolean }[] = [];
  for (const c of CASES) {
    const r = await send(c);
    const pass = r.verdict === c.expected;
    rows.push({ c, ...r, pass });
    console.log(`${pass ? "PASS" : "MISS"}  ${c.slug.padEnd(3)} expected ${c.expected.padEnd(9)} got ${r.verdict.padEnd(9)} [${r.source}]  ${c.answer.slice(0, 50)}`);
  }
  await cleanup();

  const passed = rows.filter((r) => r.pass).length;
  const sources = [...new Set(rows.map((r) => r.source))].join(", ");
  console.log(`\nPass rate: ${passed}/${rows.length} = ${Math.round((passed / rows.length) * 100)}%   (marked by: ${sources})`);
  if (!sources.includes("n8n")) console.log("NOTE: nothing was marked by n8n. Set N8N_GRADE_URL and N8N_API_KEY for the app, or the numbers above describe the demo evaluator.");

  mkdirSync("test-results", { recursive: true });
  const md = [
    `# Marking test: expected vs actual`,
    ``,
    `Run: ${new Date().toISOString()} · Target: ${direct ? "n8n directly" : BASE + "/api/grade"} · Marked by: ${sources}`,
    ``,
    `**Pass rate: ${passed}/${rows.length} (${Math.round((passed / rows.length) * 100)}%)**`,
    ``,
    `| # | Exercise | Expected | Actual | Match | Answer | Why expected |`,
    `|---|---|---|---|---|---|---|`,
    ...rows.map((r, i) => `| ${i + 1} | ${r.c.slug} | ${r.c.expected} | ${r.verdict} | ${r.pass ? "yes" : "no"} | \`${r.c.answer.replace(/\|/g, "\\|").slice(0, 70)}\` | ${r.c.why} |`),
    ``,
    `Per verdict:`,
    ...(["correct", "partly", "incorrect", "unsure"] as const).map((v) => {
      const sub = rows.filter((r) => r.c.expected === v);
      return `- ${v}: ${sub.filter((r) => r.pass).length}/${sub.length}`;
    }),
  ].join("\n");
  writeFileSync("test-results/grade-report.md", md + "\n");
  console.log("Report: test-results/grade-report.md");
}

if (process.argv[1]?.endsWith("test-grade.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
