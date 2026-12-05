/**
 * Browser smoke test against the LOCAL stack (never production).
 * Needs, in other terminals:
 *   npm run stack                                   (local Postgres + API)
 *   npx tsx scripts/mock-n8n.ts  with PORT=54340 MOCK_N8N_KEY=local-test-n8n-key
 *   next dev -p 3123 with the env printed by `npm run stack`, plus
 *     N8N_GRADE_URL=http://127.0.0.1:54340/webhook/grade N8N_API_KEY=local-test-n8n-key
 * Then:  BASE_URL=http://127.0.0.1:3123 CHROME=/usr/bin/google-chrome npx tsx tests/e2e/local-smoke.ts
 */
import { createServerClient } from "@supabase/ssr";
import { chromium, type Page } from "playwright-core";
import { ANON_KEY, createUser, db, SUPABASE_URL } from "../stack/stack";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const results: { id: string; ok: boolean; note: string }[] = [];
const rec = (id: string, ok: boolean, note: string) => {
  results.push({ id, ok, note });
  console.log(ok ? "PASS" : "FAIL", id, "|", note);
};

async function sessionCookies(token: string) {
  const jar: { name: string; value: string }[] = [];
  const sc = createServerClient(SUPABASE_URL, ANON_KEY, {
    cookies: {
      getAll: () => jar,
      setAll: (cs) => {
        for (const c of cs) {
          const i = jar.findIndex((x) => x.name === c.name);
          if (i >= 0) jar.splice(i, 1);
          jar.push({ name: c.name, value: c.value });
        }
      },
    },
  });
  const { error } = await sc.auth.setSession({ access_token: token, refresh_token: "local-test-refresh" });
  if (error) throw new Error("setSession: " + error.message);
  return jar;
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const page = await ctx.newPage();
  const consoleErrors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource.*(fonts\.g|favicon)|Download the React DevTools/i.test(m.text())) consoleErrors.push(m.text().slice(0, 200));
  });
  const csp = async (p: Page) => (await p.evaluate(() => (window as unknown as { __csp: string[] }).__csp)) ?? [];

  // Public pages load with the security headers and no CSP violations.
  for (const path of ["/", "/pricing", "/login", "/signup"]) {
    const r = await page.goto(BASE + path, { waitUntil: "networkidle" });
    const h = r!.headers();
    const v = await csp(page);
    rec(`public ${path}`, r!.status() === 200 && !!h["content-security-policy"] && h["x-frame-options"] === "DENY" && v.length === 0, `status ${r!.status()}, CSP violations: ${v.length ? v.join("; ") : "none"}`);
  }

  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  // Language toggle sets <html lang>: Roman Urdu -> ur-Latn, English -> en.
  await page.locator('button:has-text("Roman Urdu"):visible').first().click();
  await page.waitForTimeout(300);
  const urLang = await page.evaluate(() => document.documentElement.lang);
  await page.locator('button:has-text("English"):visible').first().click();
  await page.waitForTimeout(300);
  const enLang = await page.evaluate(() => document.documentElement.lang);
  rec("html lang follows language", urLang === "ur-Latn" && enLang === "en", `Roman Urdu -> ${urLang}, English -> ${enLang}`);

  // Signed-in learner.
  const u = await createUser(`browser-${Date.now()}@test.local`);
  await db().query("update public.profiles set onboarded_at = now() where id = $1", [u.id]);
  const cookies = await sessionCookies(u.token);
  await ctx.addCookies(cookies.map((c) => ({ ...c, url: BASE })));

  await page.goto(BASE + "/dashboard", { waitUntil: "networkidle" });
  const loaded = await page.getByTestId("xp-today").waitFor({ timeout: 15000 }).then(() => true, () => false);
  await page.screenshot({ path: "/tmp/e2e-dashboard.png" });
  rec("dashboard (signed in) shows real data", loaded && (await csp(page)).length === 0, `url ${page.url()}, daily goal ring rendered: ${loaded}`);

  // AI-marked question x1 through the real UI: request id sent, marking saved, evidence logged.
  await page.goto(BASE + "/learn/excel-for-work/sum/practice", { waitUntil: "networkidle" });
  await page.screenshot({ path: "/tmp/e2e-practice.png" });
  for (let k = 0; k < 2; k++) await page.getByRole("button", { name: /skip for now|abhi chhor dein/i }).click({ timeout: 10000 });
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/grade")) sent.push(r.postData() ?? "");
  });
  await page.getByTestId("answer-input").fill("SUM(C2:C9)");
  await page.getByTestId("check-btn").click();
  await page.waitForResponse((r) => r.url().endsWith("/api/grade"));
  await page.waitForTimeout(500);
  const body = JSON.parse(sent[0] ?? "{}");
  rec("browser sends a request id", /^[0-9a-f-]{36}$/.test(body.requestId ?? ""), `requestId=${body.requestId}`);
  const log = (await db().query("select prompt_version, feature, reservation_id from public.ai_evaluation_logs where user_id = $1", [u.id])).rows[0];
  rec("AI answer saved with evidence", log?.reservation_id === body.requestId && log?.prompt_version === "mock-v3.1", JSON.stringify(log));
  const fb = page.getByTestId("feedback");
  await fb.waitFor();
  rec("feedback shown with the AI verdict", (await fb.getAttribute("data-verdict")) === "partly", `verdict=${await fb.getAttribute("data-verdict")}`);

  // Rate limit message in the UI (burst of 6 per minute; 1 used above).
  for (let k = 0; k < 5; k++) {
    await db().query(
      "insert into public.ai_reservations (id, user_id, feature, month, status, created_at, expires_at) values (gen_random_uuid(), $1, 'marking', date_trunc('month', now() at time zone 'Asia/Karachi')::date, 'released', now(), now())",
      [u.id],
    );
  }
  await page.getByTestId("retry-btn").click();
  await page.getByTestId("answer-input").fill("=SUM(C2:C9)");
  await page.getByTestId("check-btn").click();
  await page.waitForResponse((r) => r.url().endsWith("/api/grade"));
  const err = page.getByTestId("grade-error");
  await err.waitFor();
  rec("rate-limit message shown with retry", (await err.getAttribute("data-code")) === "rate_limited" && (await page.getByTestId("retry-btn").count()) > 0, (await err.innerText()).replace(/\s+/g, " "));

  // Admin: both cost figures, and resolving a review records the admin's verdict.
  const admin = await createUser(`admin-${Date.now()}@test.local`, { admin: true });
  await db().query("update public.profiles set onboarded_at = now() where id = $1", [admin.id]);
  const s1 = (await db().query("select id from public.exercises where slug = 's1'")).rows[0].id;
  await db().query(
    `select public.record_submission(p_user_id => $1, p_exercise_id => $2, p_answer => 'more followers soon please', p_verdict => 'unsure', p_score => null,
      p_verdict_xp => 0, p_feedback => '{}'::jsonb, p_mistakes => '[]'::jsonb, p_confidence => 0.3, p_source => 'n8n', p_ai_marked => false)`,
    [u.id, s1],
  );
  await ctx.clearCookies();
  await ctx.addCookies((await sessionCookies(admin.token)).map((c) => ({ ...c, url: BASE })));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + "/admin", { waitUntil: "networkidle" });
  const totals = await page.getByTestId("admin-totals").innerText();
  rec("admin shows actual and commercial AI cost", /actual/i.test(totals) && /commercial/i.test(totals) && (await page.getByTestId("ai-cost").count()) > 0, totals.replace(/\s+/g, " "));
  const form = page.getByTestId("review-form").first();
  await form.locator("select").selectOption("partly");
  await form.locator("textarea").fill("Has a goal but no number or deadline.");
  await form.getByRole("button", { name: /save and resolve/i }).click();
  await page.waitForTimeout(1500);
  const rq = (await db().query("select status, admin_verdict, admin_note from public.review_queue rq join public.exercise_submissions s on s.id = rq.submission_id where s.user_id = $1", [u.id])).rows[0];
  rec("admin review saves verdict and note", rq?.status === "resolved" && rq?.admin_verdict === "partly" && /deadline/.test(rq?.admin_note ?? ""), JSON.stringify(rq));
  await page.screenshot({ path: "/tmp/e2e-admin.png", fullPage: true });

  // The browser itself logs the deliberate 429 above; anything else is a real error.
  const unexpected = consoleErrors.filter((e) => !/status of 429/.test(e));
  rec("no unexpected console errors", unexpected.length === 0, unexpected.join(" | ") || `none (${consoleErrors.length} expected 429 log)`);
  await page.screenshot({ path: "/tmp/e2e-rate-limit.png", fullPage: true });
  await browser.close();
  await db().end();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
