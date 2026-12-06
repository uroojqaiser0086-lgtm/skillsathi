// SkillSathi browser QA on a phone-sized screen. node ui.mjs journey | node ui.mjs admin <email>
import { chromium, devices } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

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

mkdirSync("shots", { recursive: true });
const log = (...a) => console.log(...a);
const rec = (id, ok, note) => log(id, ok === null ? "INFO" : ok ? "PASS" : "FAIL", "|", note);

async function overflow(page) {
  return page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
}

async function answerLesson(page, path, writtenAnswers) {
  await page.goto(SITE + path, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="question-text"]', { timeout: 20000 });
  const results = [];
  for (let q = 0; q < 10; q++) {
    const qtext = (await page.textContent('[data-testid="question-text"]')).trim();
    const opts = await page.$$('[data-testid^="option-"]');
    let feedback = "";
    if (opts.length) {
      for (let k = 0; k < opts.length; k++) {
        const o = (await page.$$('[data-testid^="option-"]'))[k];
        await o.click();
        await page.click('[data-testid="check-btn"]');
        await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"]', { timeout: 60000 });
        if (await page.$('[data-testid="continue-btn"], [data-testid="finish-btn"]')) break;
        await page.click('[data-testid="retry-btn"]');
      }
    } else {
      const key = Object.keys(writtenAnswers).find((k) => qtext.toLowerCase().includes(k)) ?? "default";
      await page.fill('[data-testid="answer-input"]', writtenAnswers[key]);
      await page.click('[data-testid="check-btn"]');
      await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"], [data-testid="grade-error"]', { timeout: 60000 });
      feedback = (await page.textContent("main")).replace(/\s+/g, " ");
      await page.screenshot({ path: `shots/written-${q}.png`, fullPage: true });
    }
    results.push({ q: qtext.slice(0, 70), written: !opts.length, aiMarked: /Marked by AI \(n8n\)/.test(feedback), feedback: feedback.slice(0, 400) });
    if (await page.$('[data-testid="finish-btn"]')) { await page.click('[data-testid="finish-btn"]'); await page.waitForTimeout(2500); break; }
    if (await page.$('[data-testid="continue-btn"]')) { await page.click('[data-testid="continue-btn"]'); await page.waitForTimeout(500); continue; }
    // retry-btn after a written answer: move on anyway
    const skip = await page.$('button:has-text("Skip")');
    if (skip) { await skip.click(); await page.waitForTimeout(500); } else break;
  }
  const done = (await page.textContent("main")).replace(/\s+/g, " ");
  return { results, completeText: /Lesson complete/i.test(done) };
}

async function journey() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // T03 phone layout on public pages
  const t03 = [];
  for (const p of ["/", "/pricing", "/signup", "/login"]) {
    await page.goto(SITE + p, { waitUntil: "networkidle" });
    const o = await overflow(page);
    t03.push(`${p} ${o.sw <= o.cw + 1 ? "fits" : `overflows ${o.sw}>${o.cw}`}`);
    await page.screenshot({ path: `shots/pub${p.replace(/\//g, "_") || "_home"}.png`, fullPage: true });
  }

  // T10 sign up through the form
  const email = `qa-ui-${Date.now()}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "QA Phone Test");
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/signup"), { timeout: 30000 });
  log("after signup:", page.url());

  // onboarding: pick the first option on each step, then Next / Finish
  for (let s = 0; s < 8 && page.url().includes("/onboarding"); s++) {
    const pressed = await page.$('main button[aria-pressed="true"]');
    if (!pressed) { const first = await page.$('main button[aria-pressed="false"]'); if (first) await first.click(); }
    const fin = await page.$('button:has-text("Finish")');
    if (fin && (await fin.isVisible())) { await fin.click(); await page.waitForTimeout(3000); break; }
    const next = await page.$('button:has-text("Next")');
    if (next && (await next.isEnabled())) await next.click();
    await page.waitForTimeout(400);
  }
  await page.waitForLoadState("networkidle");
  log("after onboarding:", page.url());
  const dash = await overflow(page);
  t03.push(`/dashboard ${dash.sw <= dash.cw + 1 ? "fits" : `overflows ${dash.sw}>${dash.cw}`}`);
  await page.screenshot({ path: "shots/dashboard.png", fullPage: true });

  const L1 = await answerLesson(page, "/learn/social-media-management/what-smm-does/practice", { "five parts": "Planning, creating content, publishing, engaging with comments and DMs, and measuring results.", default: "Planning, creating, publishing, engaging and measuring." });
  log("lesson 1:", JSON.stringify(L1.results.map((r) => [r.q, r.written])), "complete:", L1.completeText);
  const L2 = await answerLesson(page, "/learn/social-media-management/smart-goals/practice", { "smart goal": "Get 500 more followers on Instagram.", default: "Get 500 more followers on Instagram by 30 June." });
  const s1 = L2.results.find((r) => r.written);
  log("lesson 2 written feedback:", JSON.stringify(s1));
  const pr = await overflow(page);
  t03.push(`practice ${pr.sw <= pr.cw + 1 ? "fits" : `overflows ${pr.sw}>${pr.cw}`}`);

  await page.goto(SITE + "/history", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const hist = (await page.textContent("main")).replace(/\s+/g, " ");
  await page.screenshot({ path: "shots/history.png", fullPage: true });
  const inHistory = /SMART/i.test(hist) && /500 more followers/i.test(hist);
  rec("T10", !!s1?.aiMarked && inHistory, `signed up ${email}; onboarding ok: ${!page.url().includes("onboarding")}; lesson 1 complete: ${L1.completeText}; written answer marked by AI: ${!!s1?.aiMarked}; answer in History: ${inHistory}`);

  // T24 Roman Urdu (Profile page holds the switch on a phone)
  await page.goto(SITE + "/profile", { waitUntil: "networkidle" });
  const urBtn = await page.$('main button:has-text("Roman Urdu")');
  if (urBtn) await urBtn.click();
  await page.waitForTimeout(800);
  const urNav = (await page.textContent('nav[aria-label="Main"]:visible').catch(() => "")) || (await page.textContent("body"));
  const urOk = /Seekhein/.test(urNav);
  await page.screenshot({ path: "shots/profile-urdu.png", fullPage: true });
  const enBtn = await page.$('main button:has-text("English")');
  if (enBtn) await enBtn.click();
  rec("T24", urOk, `Roman Urdu button found on Profile: ${!!urBtn}; nav switched to "Seekhein": ${urOk}; header language switch hidden on phones`);

  // T07 sign out
  await page.click('[data-testid="logout-btn"]');
  await page.waitForTimeout(2000);
  await page.goto(SITE + "/dashboard", { waitUntil: "networkidle" });
  rec("T07", page.url().includes("/login"), `after Log out, /dashboard went to ${new URL(page.url()).pathname}`);

  rec("T03", t03.every((x) => x.includes("fits")), t03.join("; "));
  rec("JS", errors.length === 0, `page errors: ${errors.length ? errors.slice(0, 3).join(" | ") : "none"}`);
  writeFileSync("ui-email.txt", email);
  await browser.close();
}

async function admin(email) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  await page.goto(SITE + "/login", { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
  await page.goto(SITE + "/admin", { waitUntil: "networkidle" });
  const t = (await page.textContent("main")).replace(/\s+/g, " ");
  await page.screenshot({ path: "shots/admin.png", fullPage: true });
  const has = (re) => re.test(t);
  rec("T19", has(/Usage per user/) && has(/Recent errors/) && !has(/Admins only/), `usage table: ${has(/Usage per user/)}; review queue: ${has(/review queue/i)}; recent errors: ${has(/Recent errors/)}; cost column: ${has(/cost/i)}; own sign-up listed: ${t.includes(email)}`);
  await browser.close();
}

const [, , phase, arg] = process.argv;
(phase === "admin" ? admin(arg) : journey()).catch((e) => { console.error("RUN ERROR", e.message); process.exit(1); });
