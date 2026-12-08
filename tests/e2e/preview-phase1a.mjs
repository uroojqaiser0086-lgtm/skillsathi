// Phase 1A checks against a deployed PREVIEW (real Vercel build) and the STAGING Supabase project.
// Never point this at production.
//
//   BASE_URL           preview URL
//   VERCEL_SHARE       the _vercel_share token for a protected preview (optional)
//   SUPABASE_URL / SUPABASE_ANON_KEY   staging project (publishable values)
//   QA_PASSWORD        password for the test learner this script creates
//
// Steps (run in order; some need a database change in between, see the Phase 1A report):
//   node preview-phase1a.mjs setup        creates a learner, saves state to ./p1a-state.json
//   node preview-phase1a.mjs evidence     one AI answer through the real staging n8n workflow
//   node preview-phase1a.mjs burst        7 answers in a minute: 6 marked, 7th refused
//   node preview-phase1a.mjs duplicate    same request id twice at once: marked once
//   node preview-phase1a.mjs fill         answers through the app until usage is 19 of 20
//   node preview-phase1a.mjs concurrency  (at 19 of 20) 5 at once: exactly 1 marked
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const SITE = process.env.BASE_URL ?? "";
if (!SITE || /skillsathi-seven\.vercel\.app/.test(SITE)) throw new Error("Set BASE_URL to a preview deployment (never production)");
const PW = process.env.QA_PASSWORD ?? "";
if (!PW) throw new Error("Set QA_PASSWORD");
const sb = () => createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const STATE = "p1a-state.json";
const rec = (id, ok, note) => {
  console.log(ok ? "PASS" : "FAIL", id, "|", note);
  if (!ok) process.exitCode = 1;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shareCookie() {
  if (!process.env.VERCEL_SHARE) return "";
  const r = await fetch(`${SITE}/?_vercel_share=${process.env.VERCEL_SHARE}`, { redirect: "manual" });
  return (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
}
async function token(email) {
  const { data, error } = await sb().auth.signInWithPassword({ email, password: PW });
  if (error) throw new Error(error.message);
  return data.session.access_token;
}
async function grade(cookie, tok, slug, answer, requestId) {
  const r = await fetch(`${SITE}/api/grade`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${tok}`, cookie },
    body: JSON.stringify({ exerciseSlug: slug, answer, ...(requestId ? { requestId } : {}) }),
  });
  return { status: r.status, j: await r.json().catch(() => ({})) };
}

const step = process.argv[2];
const cookie = await shareCookie();

if (step === "setup") {
  const email = `qa-p1a-${Date.now()}@staging.test`;
  const { data, error } = await sb().auth.signUp({ email, password: PW, options: { data: { full_name: "Phase 1A QA" } } });
  rec("setup", !error && !!data.session, error ? error.message : `learner ${data.user?.id} signed in straight away`);
  writeFileSync(STATE, JSON.stringify({ email, id: data.user?.id }));
} else {
  const st = JSON.parse(readFileSync(STATE, "utf8"));
  const tok = await token(st.email);

  if (step === "evidence") {
    const id = randomUUID();
    const r = await grade(cookie, tok, "x1", "SUM(C2:C9)", id);
    rec("AI marking on preview via staging n8n", r.status === 200 && r.j.source === "n8n", `status ${r.status}, source ${r.j.source}, verdict ${r.j.verdict}, usage ${r.j.usage?.used}/${r.j.usage?.limit}`);
    writeFileSync(STATE, JSON.stringify({ ...st, evidenceRequestId: id }));
    console.log("requestId", id);
  }

  if (step === "burst") {
    const statuses = [];
    for (let i = 0; i < 7; i++) {
      const r = await grade(cookie, tok, "x1", "=SUM(C2:C9)");
      statuses.push(r.status === 429 ? `429:${r.j.code}:${r.j.retryAfterS}s` : String(r.status));
    }
    // The limiter is under test, not the model: a failed marking (502, quota given back) still counts
    // towards the 6 a minute, so the first 6 must get through the limiter and the 7th must not.
    const passedLimiter = statuses.slice(0, 6).every((s) => s === "200" || s === "502");
    const modelFailures = statuses.slice(0, 6).filter((s) => s === "502").length;
    rec("burst: 6 through the limiter, 7th refused", passedLimiter && statuses[6].startsWith("429:rate_limited") && modelFailures <= 1,
      `${statuses.join(", ")}${modelFailures ? ` (${modelFailures} model reply in the wrong format, quota given back)` : ""}`);
  }

  if (step === "duplicate") {
    const id = randomUUID();
    const [a, b] = await Promise.all([grade(cookie, tok, "x1", "=SUM(C2:C9)", id), grade(cookie, tok, "x1", "=SUM(C2:C9)", id)]);
    const again = await grade(cookie, tok, "x1", "=SUM(C2:C9)", id);
    rec("duplicate request id marked once", [a.status, b.status].sort().join(",") === "200,409" && again.status === 409, `parallel: ${a.status}, ${b.status}; resend: ${again.status} ${again.j.code}`);
    writeFileSync(STATE, JSON.stringify({ ...st, duplicateRequestId: id }));
  }

  if (step === "fill") {
    // Uses the app itself (no database edit) to bring the learner to one answer below the
    // monthly limit, waiting whenever the per-minute limit asks.
    let used = 0, limit = 20;
    for (let i = 0; i < 40; i++) {
      const r = await grade(cookie, tok, "x1", "=SUM(C2:C9)");
      if (r.status === 429 && r.j.code === "rate_limited") { await sleep(((r.j.retryAfterS ?? 60) + 1) * 1000); continue; }
      if (r.status !== 200) break;
      used = r.j.usage?.used ?? used; limit = r.j.usage?.limit ?? limit;
      if (used >= limit - 1) break;
    }
    rec("fill: learner at limit minus one", used === limit - 1, `usage ${used}/${limit}`);
    await sleep(65 * 1000); // fresh minute for the concurrency check
  }

  if (step === "concurrency") {
    const rs = await Promise.all(Array.from({ length: 5 }, () => grade(cookie, tok, "x1", "=SUM(C2:C9)")));
    const ok = rs.filter((r) => r.status === 200).length;
    const limited = rs.filter((r) => r.status === 429 && r.j.code === "limit_reached").length;
    rec("5 at once with 1 left: exactly 1 marked", ok === 1 && limited === 4, rs.map((r) => `${r.status}${r.j.code ? ":" + r.j.code : ""}`).join(", "));
  }
}
