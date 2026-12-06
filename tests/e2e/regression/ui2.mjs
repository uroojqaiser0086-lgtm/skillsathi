// QA for Mistake Gym, Weekly league, Certificate, Admin cost. node ui2.mjs a  |  node ui2.mjs b <email>
import { chromium, devices } from "playwright-core";
import { writeFileSync } from "node:fs";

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

const rec = (id, ok, note) => console.log(id, ok ? "PASS" : "FAIL", "|", note);
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const text = async (page) => (await page.textContent("main")).replace(/\s+/g, " ");

async function login(page, email) {
  await page.goto(SITE + "/login", { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
}

async function partA() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const email = `qa-feat-${Date.now()}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "Feature Tester");
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/signup"), { timeout: 30000 });
  for (let s = 0; s < 8 && page.url().includes("/onboarding"); s++) {
    if (!(await page.$('main button[aria-pressed="true"]'))) { const f = await page.$('main button[aria-pressed="false"]'); if (f) await f.click(); }
    const fin = await page.$('button:has-text("Finish")');
    if (fin && (await fin.isVisible())) { await fin.click(); await page.waitForTimeout(3000); break; }
    const next = await page.$('button:has-text("Next")');
    if (next && (await next.isEnabled())) await next.click();
    await page.waitForTimeout(400);
  }

  // Lesson 1: always pick the first option and write a weak answer, never retry -> some mistakes.
  await page.goto(SITE + "/learn/social-media-management/what-smm-does/practice", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="question-text"]');
  for (let q = 0; q < 10; q++) {
    const opt = await page.$('[data-testid^="option-"]');
    if (opt) await opt.click(); else await page.fill('[data-testid="answer-input"]', "idk");
    await page.click('[data-testid="check-btn"]');
    await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"]', { timeout: 60000 });
    if (await page.$('[data-testid="finish-btn"]')) { await page.click('[data-testid="finish-btn"]'); await page.waitForTimeout(2500); break; }
    await page.click('[data-testid="continue-btn"]');
    await page.waitForTimeout(400);
  }

  // Dashboard tiles
  await page.goto(SITE + "/dashboard", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  const gymTile = (await page.textContent('[data-testid="dash-gym"]')).replace(/\s+/g, " ");
  const leagueTile = (await page.textContent('[data-testid="dash-league"]')).replace(/\s+/g, " ");
  const dashFits = await fits(page);
  await page.screenshot({ path: "shots/f-dashboard.png", fullPage: true });

  // Mistake Gym
  await page.goto(SITE + "/gym", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="gym-to-fix"]');
  await page.waitForTimeout(2000);
  const toFixBefore = Number(await page.textContent('[data-testid="gym-to-fix"]'));
  const gymFits = await fits(page);
  await page.screenshot({ path: "shots/f-gym.png", fullPage: true });
  let fixedAfter = 0, workoutDone = false;
  if (toFixBefore > 0) {
    await page.click('[data-testid="gym-start"]');
    await page.waitForSelector('[data-testid="question-text"]');
    for (let q = 0; q < 10; q++) {
      const opts = await page.$$('[data-testid^="option-"]');
      if (opts.length) {
        for (let k = 0; k < opts.length; k++) {
          await (await page.$$('[data-testid^="option-"]'))[k].click();
          await page.click('[data-testid="check-btn"]');
          await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"]', { timeout: 60000 });
          if (k < opts.length - 1 && (await page.$('[data-testid="retry-btn"]'))) { await page.click('[data-testid="retry-btn"]'); continue; }
          break;
        }
      } else {
        await page.fill('[data-testid="answer-input"]', "Planning, creating content, publishing, engaging with comments and DMs, and measuring results.");
        await page.click('[data-testid="check-btn"]');
        await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"]', { timeout: 60000 });
      }
      if (await page.$('[data-testid="finish-btn"]')) { await page.click('[data-testid="finish-btn"]'); await page.waitForTimeout(2000); break; }
      await page.click('[data-testid="continue-btn"]');
      await page.waitForTimeout(400);
    }
    workoutDone = /Workout done/.test(await text(page));
    await page.screenshot({ path: "shots/f-gym-done.png", fullPage: true });
    await page.goto(SITE + "/gym", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    fixedAfter = Number(await page.textContent('[data-testid="gym-fixed"]'));
  }
  rec("F1 Mistake Gym", toFixBefore > 0 && workoutDone && fixedAfter > 0 && gymFits,
    `dashboard tile: "${gymTile.trim()}"; to fix before: ${toFixBefore}; workout finished: ${workoutDone}; mistakes fixed after: ${fixedAfter}; fits phone: ${gymFits}`);

  // League
  await page.goto(SITE + "/leaderboard", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="league-list"], [data-testid="my-tier"]', { timeout: 20000 });
  await page.waitForTimeout(2000);
  const me = await page.$('[data-me="true"]');
  const meText = me ? (await me.textContent()).replace(/\s+/g, " ") : "";
  const tier = (await page.textContent('[data-testid="my-tier"]')).trim();
  const leagueFits = await fits(page);
  const rows = (await page.$$('[data-testid="league-list"] li')).length;
  await page.screenshot({ path: "shots/f-league.png", fullPage: true });
  rec("F2 Weekly league", !!me && /Feature T\./.test(meText) && leagueFits,
    `dashboard tile: "${leagueTile.trim()}"; my row: "${meText.trim()}"; tier: ${tier}; rows shown: ${rows}; fits phone: ${leagueFits}; dashboard fits: ${dashFits}`);

  // Certificate card locked state on the course page
  await page.goto(SITE + "/learn/social-media-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const certLocked = (await page.textContent('[data-testid="certificate-card"]')).replace(/\s+/g, " ");
  console.log("cert card (locked):", certLocked.trim());
  console.log("JS errors:", errors.length ? errors.slice(0, 3).join(" | ") : "none");
  writeFileSync("feat-email.txt", email);
  await browser.close();
}

async function partB(email) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  await login(page, email);
  // Certificate: claim from the course page
  await page.goto(SITE + "/learn/social-media-management", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="claim-certificate"]', { timeout: 20000 });
  await page.click('[data-testid="claim-certificate"]');
  await page.waitForURL(/\/certificate\//, { timeout: 30000 });
  const certUrl = page.url();
  await page.waitForSelector('[data-testid="certificate-name"]');
  const name = await page.textContent('[data-testid="certificate-name"]');
  const course = await page.textContent('[data-testid="certificate-course"]');
  const certFits = await fits(page);
  await page.screenshot({ path: "shots/f-certificate.png", fullPage: true });
  // Logged-out visitor can open the share link
  const anon = await (await browser.newContext({ ...devices["Pixel 7"] })).newPage();
  await anon.goto(certUrl, { waitUntil: "networkidle" });
  const anonName = await anon.textContent('[data-testid="certificate-name"]').catch(() => null);
  const share = await anon.$('[data-testid="certificate-share"]');
  const badId = await anon.goto(SITE + "/certificate/00000000-0000-0000-0000-000000000000");
  rec("F3 Certificate", name?.trim() === "Feature Tester" && anonName?.trim() === "Feature Tester" && !!share && badId.status() === 404 && certFits,
    `url ${certUrl}; name: ${name?.trim()}; course: ${course?.trim()}; opens logged out: ${anonName?.trim() === "Feature Tester"}; share buttons: ${!!share}; fake id gives 404: ${badId.status() === 404}; fits phone: ${certFits}`);

  // Admin (this account is temporarily admin)
  await page.goto(SITE + "/admin", { waitUntil: "networkidle" });
  const t = await text(page);
  const costs = await page.$$eval('[data-testid="ai-cost"]', (els) => els.map((e) => e.textContent.trim()).filter((x) => x.startsWith("$")));
  const tiles = (await page.textContent('[data-testid="admin-totals"]').catch(() => "")).replace(/\s+/g, " ");
  await page.screenshot({ path: "shots/f-admin.png", fullPage: true });
  rec("T19 Admin", /AI cost \(est\.\)/.test(t) && costs.length > 0 && /Recent errors/.test(t),
    `tiles: "${tiles.trim()}"; users with a cost: ${costs.length}; example: ${costs[0] ?? "-"}`);
  writeFileSync("cert-url.txt", certUrl);
  await browser.close();
}

const [, , phase, arg] = process.argv;
(phase === "b" ? partB(arg) : partA()).catch((e) => { console.error("RUN ERROR", e.message); process.exit(1); });
