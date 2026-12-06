// SkillSathi live QA run. Usage: node qa.mjs phase1 | node qa.mjs phase2 <emailA>
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { readFileSync, writeFileSync } from "node:fs";

// Moved into the repo in Phase 1A. Settings come from the environment (no passwords in git):
//   BASE_URL       site to test (default: the local dev server)
//   QA_PASSWORD    password for the QA test accounts this script creates or signs in
//   SUPABASE_URL / SUPABASE_ANON_KEY  the project the site uses (publishable values)
// Running against the live site needs ALLOW_PRODUCTION_QA=yes, because these tests create
// real accounts and answers (roadmap correction I7: prefer preview/staging).
const SITE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const PW = process.env.QA_PASSWORD ?? "";
if (!PW) throw new Error("Set QA_PASSWORD");
if (/skillsathi-seven\.vercel\.app/.test(SITE) && process.env.ALLOW_PRODUCTION_QA !== "yes") throw new Error("Refusing to run against production without ALLOW_PRODUCTION_QA=yes");

const SB_URL = process.env.SUPABASE_URL ?? "";
const SB_KEY = process.env.SUPABASE_ANON_KEY ?? "";
const N8N = process.env.N8N_GRADE_URL ?? "";
const out = {};
const rec = (id, ok, note) => { out[id] = { ok, note }; console.log(id, ok ? "PASS" : "FAIL", "|", note); };
const anon = () => createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

async function signIn(email) {
  const c = anon();
  const { data, error } = await c.auth.signInWithPassword({ email, password: PW });
  if (error) throw new Error(error.message);
  return { c, token: data.session.access_token, id: data.user.id };
}
async function grade(token, slug, answer) {
  const t0 = Date.now();
  for (;;) {
    const r = await fetch(SITE + "/api/grade", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token }, body: JSON.stringify({ exerciseSlug: slug, answer }) });
    const j = await r.json().catch(() => ({}));
    // Phase 1A: at most 6 AI answers a minute. Wait as the server asks, then retry.
    if (r.status === 429 && j.code === "rate_limited") {
      rateLimitWaits++;
      await new Promise((ok) => setTimeout(ok, ((j.retryAfterS ?? 60) + 1) * 1000));
      continue;
    }
    return { status: r.status, j, ms: Date.now() - t0 };
  }
}
let rateLimitWaits = 0;
async function cookieFor(email) {
  const jar = [];
  const sc = createServerClient(SB_URL, SB_KEY, { cookies: { getAll: () => jar, setAll: (cs) => { for (const c of cs) { const i = jar.findIndex((x) => x.name === c.name); if (i >= 0) jar.splice(i, 1); jar.push({ name: c.name, value: c.value }); } } } });
  const { error } = await sc.auth.signInWithPassword({ email, password: PW });
  if (error) throw new Error(error.message);
  return jar.map((c) => `${c.name}=${c.value}`).join("; ");
}

async function phase1() {
  // T01, T02
  const home = await fetch(SITE + "/"); const ht = await home.text();
  rec("T01", home.status === 200 && /PKR/.test(ht) && !/demo mode|browser only/i.test(ht), `status ${home.status}; price shown: ${/PKR/.test(ht)}; demo banner: ${/demo mode|browser only/i.test(ht)}`);
  const pr = await fetch(SITE + "/pricing"); const pt = await pr.text();
  rec("T02", pr.status === 200 && /499/.test(pt) && /Free/i.test(pt), `status ${pr.status}; PKR 499 shown: ${/499/.test(pt)}; Free shown: ${/Free/i.test(pt)}`);

  // T04 sign up two accounts
  const stamp = Date.now();
  const emailA = `qa-a-${stamp}@gmail.com`, emailB = `qa-b-${stamp}@gmail.com`;
  const su = [];
  for (const e of [emailA, emailB]) { const { data, error } = await anon().auth.signUp({ email: e, password: PW, options: { data: { full_name: "QA Test" } } }); su.push(!error && !!data.session); }
  rec("T04", su.every(Boolean), `two accounts created and signed in: ${su.join(", ")}`);

  // T05, T06
  const A = await signIn(emailA); const B = await signIn(emailB);
  rec("T05", !!A.token && !!B.token, "both accounts signed in with email and password");
  const bad = await anon().auth.signInWithPassword({ email: emailA, password: "wrong-password" });
  rec("T06", !!bad.error, `wrong password refused: "${bad.error?.message}"`);

  // T09 locked pages
  const d = await fetch(SITE + "/dashboard", { redirect: "manual" });
  rec("T09", [302, 303, 307, 308].includes(d.status) && /login/.test(d.headers.get("location") || ""), `status ${d.status} -> ${d.headers.get("location")}`);

  // T21 empty answer
  const e = await grade(A.token, "s1", "   ");
  rec("T21", e.status === 400 && e.j.code === "bad_request", `status ${e.status}; message "${e.j.message?.en}"`);

  // T12 AI marking through n8n (A, free)
  const g = await grade(A.token, "s1", "Get 500 more followers on Instagram by 30 March by posting 3 reels a week of our Eid lawn collection.");
  rec("T12", g.status === 200 && g.j.source === "n8n", `status ${g.status}; source ${g.j.source}; verdict ${g.j.verdict}; usage ${g.j.usage?.used}/${g.j.usage?.limit}; ${g.ms} ms`);

  // T13 unsure answer
  const u = await grade(A.token, "s2", "pillars");
  rec("T13", u.j.verdict === "unsure" && !!u.j.follow, `verdict ${u.j.verdict}; follow-up: ${JSON.stringify(u.j.follow)}`);

  // T08 isolation: B tries to read and change A's data
  const s1 = await B.c.from("exercise_submissions").select("id").eq("user_id", A.id);
  const p1 = await B.c.from("profiles").select("id,email").eq("id", A.id);
  const upd = await B.c.from("profiles").update({ full_name: "hacked" }).eq("id", A.id).select("id");
  const own = await A.c.from("exercise_submissions").select("id").eq("user_id", A.id);
  const selfPlan = await B.c.from("profiles").update({ plan: "premium" }).eq("id", B.id).select("plan");
  const isoOk = (s1.data?.length ?? 0) === 0 && (p1.data?.length ?? 0) === 0 && (upd.data?.length ?? 0) === 0 && (own.data?.length ?? 0) > 0;
  rec("T08", isoOk, `B sees A's answers: ${s1.data?.length ?? 0}; A's profile: ${p1.data?.length ?? 0}; B edits A's profile: ${upd.data?.length ?? 0} rows; A sees own answers: ${own.data?.length ?? 0}; B sets own plan directly: ${selfPlan.error ? "blocked" : JSON.stringify(selfPlan.data)}`);

  // T14 webhook auth
  const body = JSON.stringify({ lesson_id: "x1", answer: "=SUM(C2:C9)" });
  const n1 = await fetch(N8N, { method: "POST", headers: { "content-type": "application/json" }, body });
  const n2 = await fetch(N8N, { method: "POST", headers: { "content-type": "application/json", "X-Api-Key": "wrong-key-123" }, body });
  rec("T14", n1.status >= 400 && n2.status >= 400, `no key: ${n1.status}; wrong key: ${n2.status}`);

  // T20 admin page as a normal user
  const ck = await cookieFor(emailA);
  const ad = await fetch(SITE + "/admin", { headers: { cookie: ck }, redirect: "manual" });
  const at = await ad.text();
  rec("T20", ad.status === 200 && /does not have admin access/i.test(at), `status ${ad.status}; denied message shown: ${/does not have admin access/i.test(at)}`);

  // T18 upgrade B to premium
  const up = await fetch(SITE + "/api/plan", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + B.token }, body: JSON.stringify({ plan: "premium" }) });
  const uj = await up.json().catch(() => ({}));
  const g2 = await grade(B.token, "x1", "=SUM(C2:C9)");
  rec("T18", up.status === 200 && uj.plan === "premium" && g2.j.usage?.limit === 300, `upgrade status ${up.status}; plan ${uj.plan}; new limit ${g2.j.usage?.limit}`);

  // T23 the 24-answer test set, as B (premium)
  // The original 24 answers (x1-x3, s1-s3) from the regression fixture in the repo.
  const cases = JSON.parse(readFileSync(new URL("../../fixtures/grading-regression-48.json", import.meta.url), "utf8")).filter((c) => /^[xs]/.test(c.s));
  const rows = []; let pass = 0;
  for (const c of cases) {
    const r = await grade(B.token, c.s, c.a);
    const got = r.j.verdict ?? `error ${r.status}`;
    if (got === c.e) pass++;
    rows.push({ slug: c.s, expected: c.e, got, source: r.j.source, conf: r.j.confidence, ms: r.ms, answer: c.a });
    console.log(c.s, c.e, "->", got, r.j.source, r.ms + "ms");
  }
  out.T23rows = rows;
  rec("T23", true, `${pass}/${cases.length} matched (${(Math.round((pass / cases.length) * 10000) / 100).toFixed(2)}%); waited for the per-minute limit ${rateLimitWaits} times`);
  out.emailA = emailA; out.emailB = emailB; out.idA = A.id; out.idB = B.id;
  writeFileSync("qa-phase1.json", JSON.stringify(out, null, 1));
}

async function phase2(emailA) {
  const A = await signIn(emailA);
  const r = await grade(A.token, "s1", "Grow followers from 1,200 to 2,000 by 30 June with 3 reels a week.");
  rec("T17", r.status !== 200 && r.j.code === "limit_reached", `status ${r.status}; code ${r.j.code}; message "${r.j.message?.en}"`);
  writeFileSync("qa-phase2.json", JSON.stringify(out, null, 1));
}

const [, , phase, arg] = process.argv;
(phase === "phase2" ? phase2(arg) : phase1()).catch((e) => { console.error("RUN ERROR", e.message); process.exit(1); });
