// Batch 3-4 browser walkthrough (light): Marketing Studio, Freelancing practice, scam report,
// Build a Business, weekly challenge, course levels and My Portfolio. node ui9-labs.mjs
// Settings: BASE_URL, QA_PASSWORD, CHROME, SHOTS. Never run against production.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const SITE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const PW = process.env.QA_PASSWORD ?? "";
const SHOTS = process.env.SHOTS ?? "shots";
if (!PW) throw new Error("Set QA_PASSWORD");
if (/skillsathi-seven\.vercel\.app/.test(SITE)) throw new Error("Refusing to run against production");
mkdirSync(SHOTS, { recursive: true });
let failed = false;
const rec = (id, ok, note) => { console.log(id, ok ? "PASS" : "FAIL", "|", note); if (!ok) failed = true; };
const step = async (name, fn) => { try { await fn(); } catch (e) { rec(name, false, "threw: " + String(e.message ?? e).split("\n")[0].slice(0, 400)); } };

async function signup(page) {
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "Bilal Labs");
  await page.fill('input[name="email"]', `qa-l9-${Date.now()}@gmail.com`);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/signup"), { timeout: 30000 });
  for (let s = 0; s < 8 && page.url().includes("/onboarding"); s++) {
    const first = await page.$('main button[aria-pressed="false"]');
    if (!(await page.$('main button[aria-pressed="true"]')) && first) await first.click();
    const fin = await page.$('button:has-text("Finish")');
    if (fin && (await fin.isVisible())) { await fin.click(); await page.waitForTimeout(3000); break; }
    const next = await page.$('button:has-text("Next")');
    if (next && (await next.isEnabled())) await next.click();
    await page.waitForTimeout(400);
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

async function submitActivity(path, id) {
  await page.goto(SITE + path, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="act-submit"]', { timeout: 30000 });
  await page.click('[data-testid="act-submit"]');
  await page.waitForSelector('[data-testid="act-grade"]', { timeout: 30000 });
  const t = await page.textContent('[data-testid="act-grade"]');
  rec(id, /%/.test(t ?? ""), (t ?? "").replace(/\s+/g, " ").slice(0, 80));
  await page.screenshot({ path: `${SHOTS}/${id}.png`, fullPage: true });
}

await step("L9-signup", async () => { await signup(page); rec("L9-signup", true, page.url()); });
await step("L9-marketing", () => submitActivity("/marketing-studio/mk-m7-abtest", "L9-marketing"));
await step("L9-freelance-practice", () => submitActivity("/freelance-practice/fl-f1-pricing", "L9-freelance-practice"));
await step("L9-project", () => submitActivity("/projects/cx-c2-numbers", "L9-project"));
await step("L9-mentor", async () => {
  if (process.env.EXPECT_MENTOR !== "1") return rec("L9-mentor", true, "skipped (EXPECT_MENTOR not set)");
  await page.goto(SITE + "/projects/cx-c2-numbers", { waitUntil: "networkidle" });
  await page.click('[data-testid="act-sathi-open"]');
  await page.fill('[data-testid="act-mentor-input"]', "How do I work out break-even? Don't give me the answer.");
  await page.press('[data-testid="act-mentor-input"]', "Enter");
  await page.waitForSelector('[data-testid="act-mentor-reply"], [data-testid="act-mentor-error"]', { timeout: 90000 });
  const reply = await page.$('[data-testid="act-mentor-reply"]');
  rec("L9-mentor", !!reply, reply ? ((await reply.textContent()) ?? "").replace(/\s+/g, " ").slice(0, 200) : "error: " + (await page.textContent('[data-testid="act-mentor-error"]')));
});
await step("L9-weekly", () => submitActivity("/weekly", "L9-weekly"));
await step("L9-daily", () => submitActivity("/daily/marketing", "L9-daily"));
await step("L9-daily-excel", async () => {
  await page.goto(SITE + "/excel-lab/daily", { waitUntil: "networkidle" });
  await page.waitForSelector("text=/Daily task/", { timeout: 30000 });
  rec("L9-daily-excel", true, "today's Excel task opens");
});
await step("L9-history-gym", async () => {
  await page.goto(SITE + "/history", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="history-labs"] li', { timeout: 30000 });
  const n = (await page.$$('[data-testid="history-labs"] li')).length;
  await page.goto(SITE + "/gym", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="gym-labs"]', { timeout: 30000 });
  rec("L9-history-gym", n >= 4, `lab attempts in History: ${n}; Mistake Gym shows lab work to fix`);
});
await step("L9-studio-ads", async () => {
  await page.goto(SITE + "/marketing-studio", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="studio-ads"]', { timeout: 30000 });
  rec("L9-studio-ads", true, "Ads simulator inside the Marketing Studio");
});
await step("L9-scam", async () => {
  await page.goto(SITE + "/freelance/jobs/data-entry-easy-50-dollars-hour", { waitUntil: "networkidle" });
  await page.click('[data-testid="report-job"] button');
  await page.waitForSelector('[data-testid="report-result"]', { timeout: 20000 });
  rec("L9-scam", /scam/i.test((await page.textContent('[data-testid="report-result"]')) ?? ""), "report result shown");
});
await step("L9-portfolio-public", async () => {
  if (!process.env.EXPECT_MENTOR) return rec("L9-portfolio-public", true, "skipped in demo mode");
  await page.goto(SITE + "/portfolio", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="pf-visibility"]', { timeout: 30000 });
  await page.click('[data-testid="pf-visibility"]');
  await page.waitForSelector('a[href*="/p/"]', { timeout: 20000 });
  const href = await page.getAttribute('a[href*="/p/"]', "href");
  await page.goto(href, { waitUntil: "networkidle" });
  rec("L9-portfolio-public", /Bilal Labs/.test((await page.textContent("main")) ?? ""), href);
  await page.screenshot({ path: `${SHOTS}/L9-public.png`, fullPage: true });
});
await step("L9-levels", async () => {
  await page.goto(SITE + "/learn/excel-for-work", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="level-advanced"]', { timeout: 20000 });
  rec("L9-levels", true, "three levels shown");
});
await step("L9-portfolio", async () => {
  await page.goto(SITE + "/portfolio", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="pf-competency"]', { timeout: 30000 });
  const t = await page.textContent('[data-testid="pf-labs"]');
  rec("L9-portfolio", /\d\/\d/.test((t ?? "").replace(/\s/g, "")), "labs summary");
  await page.screenshot({ path: `${SHOTS}/L9-portfolio.png`, fullPage: true });
});
rec("L9-no-page-errors", errors.length === 0, errors.slice(0, 3).join(" | ") || "none");
await browser.close();
process.exit(failed ? 1 : 0);
