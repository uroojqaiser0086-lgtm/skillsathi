// Phase 1B batch 1 browser checks on a phone-sized screen. node ui4.mjs
//   N6   a wrong answer in Roman Urdu shows "Jawab durust nahi!"
//   A2   "Forgot password?" on the log-in page opens the reset screen; a reset request gives the
//        same message for any email; a wrong code is refused with a bilingual error.
// The full reset (real code from a real inbox) is a manual check: see docs/phase-1b-report.md.
// Settings: BASE_URL, QA_PASSWORD (as ui.mjs). Never run against production.
import { chromium, devices } from "playwright-core";
import { mkdirSync } from "node:fs";

const SITE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const PW = process.env.QA_PASSWORD ?? "";
if (!PW) throw new Error("Set QA_PASSWORD");
if (/skillsathi-seven\.vercel\.app/.test(SITE)) throw new Error("Refusing to run against production");

mkdirSync("shots", { recursive: true });
let failed = false;
const rec = (id, ok, note) => {
  console.log(id, ok ? "PASS" : "FAIL", "|", note);
  if (!ok) failed = true;
};
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const ctx = await browser.newContext({ ...devices["iPhone 13"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

try {
  // ---------------------------------------------------------------- A2 reset screen
  await page.goto(SITE + "/login", { waitUntil: "networkidle" });
  const link = await page.$('[data-testid="forgot-password-link"]');
  if (link) await link.click();
  await page.waitForURL((u) => u.pathname === "/reset-password", { timeout: 15000 }).catch(() => {});
  const onReset = new URL(page.url()).pathname === "/reset-password" && !!(await page.$('[data-testid="reset-email"]'));
  const resetFits = await fits(page);
  await page.screenshot({ path: "shots/reset-email.png", fullPage: true });

  const nobody = `qa-reset-nobody-${Date.now()}@gmail.com`;
  await page.fill('input[name="email"]', nobody);
  await page.click('[data-testid="reset-send-btn"]');
  await page.waitForSelector('[data-testid="reset-code"]', { timeout: 20000 }).catch(() => {});
  const codeStep = !!(await page.$('[data-testid="reset-code"]'));
  const sentText = codeStep ? (await page.textContent('[data-testid="reset-code"] p[role="status"]').catch(() => "")) ?? "" : "";
  await page.screenshot({ path: "shots/reset-code.png", fullPage: true });
  rec("A2-screen", !!link && onReset && resetFits && codeStep && /If an account exists/.test(sentText),
    `link on log-in: ${!!link}; reset page: ${onReset}; fits phone: ${resetFits}; code step: ${codeStep}; neutral message: ${/If an account exists/.test(sentText)}`);

  if (codeStep) {
    await page.fill('[data-testid="reset-code-input"]', "000000");
    await page.click('[data-testid="reset-verify-btn"]');
    // Scoped to the form: Next.js also has a hidden route announcer with role="alert".
    const sel = '[data-testid="reset-code"] p[role="alert"]';
    await page.waitForSelector(sel, { timeout: 20000 }).catch(() => {});
    const alert = ((await page.textContent(sel).catch(() => "")) ?? "").trim();
    await page.screenshot({ path: "shots/reset-wrong-code.png", fullPage: true });
    const stillOnCode = !!(await page.$('[data-testid="reset-code"]'));
    const noPasswordStep = !(await page.$('[data-testid="reset-password"]'));
    rec("A2-wrong-code", stillOnCode && noPasswordStep && /Incorrect verification code/i.test(alert),
      `stayed on code step: ${stillOnCode}; new-password step hidden: ${noPasswordStep}; message: "${alert}"`);
  }

  // ---------------------------------------------------------------- N6 Roman Urdu verdict
  const email = `qa-n6-${Date.now()}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "QA Wording Test");
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/signup"), { timeout: 30000 });
  for (let s = 0; s < 8 && page.url().includes("/onboarding"); s++) {
    const pressed = await page.$('main button[aria-pressed="true"]');
    if (!pressed) { const first = await page.$('main button[aria-pressed="false"]'); if (first) await first.click(); }
    const fin = await page.$('button:has-text("Finish")');
    if (fin && (await fin.isVisible())) { await fin.click(); await page.waitForTimeout(3000); break; }
    const next = await page.$('button:has-text("Next")');
    if (next && (await next.isEnabled())) await next.click();
    await page.waitForTimeout(400);
  }
  await page.goto(SITE + "/profile", { waitUntil: "networkidle" });
  const ur = await page.$('main button:has-text("Roman Urdu")');
  if (ur) await ur.click();
  await page.waitForTimeout(1000);

  // Try each option of the first question on a fresh page until one is marked wrong.
  let shown = "", sawWrong = false;
  for (let k = 0; k < 6 && !sawWrong; k++) {
    await page.goto(SITE + "/learn/excel-for-work/sum/practice", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="question-text"]', { timeout: 20000 });
    const opts = await page.$$('[data-testid^="option-"]');
    if (k >= opts.length) break;
    await opts[k].click();
    await page.click('[data-testid="check-btn"]');
    await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"]', { timeout: 30000 });
    if (await page.$('[data-testid="retry-btn"]')) {
      sawWrong = true;
      shown = ((await page.textContent("main")) ?? "").replace(/\s+/g, " ");
      await page.screenshot({ path: "shots/n6-wrong-urdu.png", fullPage: true });
    }
  }
  rec("N6", sawWrong && shown.includes("Jawab durust nahi!") && !shown.includes("Abhi sahi nahi"),
    `wrong option shown: ${sawWrong}; "Jawab durust nahi!" on screen: ${shown.includes("Jawab durust nahi!")}; old wording gone: ${!shown.includes("Abhi sahi nahi")}; learner ${email}`);

  rec("JS-1B", errors.length === 0, `page errors: ${errors.length ? errors.slice(0, 3).join(" | ") : "none"}`);
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;
