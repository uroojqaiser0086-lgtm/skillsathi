// Marketing Lab browser walkthrough (desktop + phone). node ui5-lab.mjs
// Builds the beginner bakery campaign through every Ads Manager step, launches the
// simulation, checks the results dashboard and the analysis, edits and re-runs, and opens
// the Mentor. Settings: BASE_URL, QA_PASSWORD, CHROME. Never run against production.
import { chromium, devices } from "playwright-core";
import { mkdirSync } from "node:fs";

const SITE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const PW = process.env.QA_PASSWORD ?? "";
const SHOTS = process.env.SHOTS ?? "shots";
if (!PW) throw new Error("Set QA_PASSWORD");
if (/skillsathi-seven\.vercel\.app/.test(SITE)) throw new Error("Refusing to run against production");
mkdirSync(SHOTS, { recursive: true });

let failed = false;
const rec = (id, ok, note) => {
  console.log(id, ok ? "PASS" : "FAIL", "|", note);
  if (!ok) failed = true;
};
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

async function signup(page) {
  const email = `qa-lab-${Date.now()}-${Math.floor(Math.random() * 1e4)}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "QA Lab Test");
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
  return email;
}

async function buildBakery(page, tag) {
  await page.click('[data-testid="nav-campaign"]');
  await page.click('[data-testid="objective-sales"]');
  await page.screenshot({ path: `${SHOTS}/${tag}-2-campaign.png`, fullPage: true });
  await page.click('[data-testid="next-btn"]');
  await page.click('[data-testid="dest-whatsapp"]');
  await page.click('[data-testid="loc-karachi"]');
  await page.selectOption('[data-testid="age-min"]', "22");
  await page.selectOption('[data-testid="age-max"]', "45");
  await page.click('[data-testid="int-desserts"]');
  await page.click('[data-testid="int-food"]');
  await page.click('[data-testid="beh-birthday_soon"]');
  await page.fill('[data-testid="budget-amount"]', "1000");
  await page.screenshot({ path: `${SHOTS}/${tag}-3-adset.png`, fullPage: true });
  const size = (await page.textContent('[data-testid="audience-size"]')) ?? "";
  await page.click('[data-testid="next-btn"]');
  await page.click('[data-testid="creative-kb-cake"]');
  await page.fill('[data-testid="primary-text"]', "Birthday coming up? Fresh 1 kg chocolate fudge cake for PKR 2,400 with same-day delivery in Karachi and a free Happy Birthday topper. Order on WhatsApp now!");
  await page.fill('[data-testid="headline"]', "Fresh birthday cakes, Karachi");
  await page.fill('[data-testid="description"]', "Same-day delivery");
  await page.selectOption('[data-testid="cta"]', "send_whatsapp");
  await page.screenshot({ path: `${SHOTS}/${tag}-4-ad.png`, fullPage: true });
  const tips = (await page.textContent('[data-testid="copy-tips"]')) ?? "";
  await page.click('[data-testid="next-btn"]');
  return { size, tips };
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
try {
  for (const [tag, opts] of [["desktop", { viewport: { width: 1366, height: 900 } }], ["phone", { ...devices["iPhone 13"] }]]) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (process.env.DEBUG_CONSOLE) page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 900)));
    await signup(page);

    // Course tabs and Lab home
    await page.goto(SITE + "/learn/social-media-management", { waitUntil: "networkidle" });
    const tabs = !!(await page.$('[data-testid="tab-lab"]'));
    await page.click('[data-testid="tab-lab"]');
    await page.waitForURL(/\/lab$/, { timeout: 20000 });
    await page.waitForSelector('[data-testid="challenge-fb-bakery-first"]', { timeout: 20000 });
    const lockedAdvanced = !(await page.$('[data-testid="challenge-fb-sneakers-tight"]'));
    await page.screenshot({ path: `${SHOTS}/${tag}-0-hub.png`, fullPage: true });
    rec(`LAB-hub-${tag}`, tabs && lockedAdvanced && (await fits(page)), `tabs: ${tabs}; advanced locked: ${lockedAdvanced}; fits: ${await fits(page)}`);

    // Simulator
    await page.click('[data-testid="challenge-fb-bakery-first"]');
    await page.waitForSelector('[data-testid="challenge-goals"]', { timeout: 20000 });
    await page.screenshot({ path: `${SHOTS}/${tag}-1-brief.png`, fullPage: true });
    // Review with nothing filled shows errors and blocks launch
    await page.click('[data-testid="nav-review"]');
    const blocked = await page.isDisabled('[data-testid="launch-btn"]');
    const { size, tips } = await buildBakery(page, tag);
    rec(`LAB-steps-${tag}`, blocked && /\d/.test(size) && /WhatsApp|button/i.test(tips) && (await fits(page)), `launch blocked when empty: ${blocked}; audience size "${size}"; copy tips shown: ${tips.length > 20}; fits: ${await fits(page)}`);
    await page.screenshot({ path: `${SHOTS}/${tag}-5-review.png`, fullPage: true });
    const ready = !(await page.isDisabled('[data-testid="launch-btn"]'));
    await page.click('[data-testid="launch-btn"]');
    await page.waitForSelector('[data-testid="results"]', { timeout: 30000 });
    const badge = (await page.textContent('[data-testid="simulated-badge"]')) ?? "";
    const quality = (await page.textContent('[data-testid="metric-quality"]')) ?? "";
    const goals = (await page.textContent('[data-testid="goal-results"]')) ?? "";
    const xp = (await page.textContent('[data-testid="xp-awarded"]').catch(() => "")) ?? "";
    const metricIds = ["spend", "reach", "impressions", "frequency", "clicks", "ctr", "cpc", "conversions", "cvr", "cpa", "roas"];
    const allMetrics = (await Promise.all(metricIds.map((m) => page.$(`[data-testid="metric-${m}"]`)))).every(Boolean);
    const next = (await page.textContent('[data-testid="next-steps"]')) ?? "";
    await page.screenshot({ path: `${SHOTS}/${tag}-6-results.png`, fullPage: true });
    rec(`LAB-results-${tag}`, ready && /Simulated/i.test(badge) && allMetrics && parseInt(quality) >= 75 && /75/.test(goals) && /XP/.test(xp) && next.length > 10 && (await fits(page)),
      `launch enabled: ${ready}; badge "${badge.trim()}"; 11 metrics: ${allMetrics}; quality ${quality}; goals "${goals.trim()}"; xp "${xp.trim()}"; fits: ${await fits(page)}`);

    // Edit and run again: worse audience -> comparison arrows appear
    await page.click('[data-testid="edit-rerun"]');
    await page.click('[data-testid="nav-adset"]');
    await page.click('[data-testid="loc-pk"]');
    await page.click('[data-testid="nav-review"]');
    await page.click('[data-testid="launch-btn"]');
    await page.waitForSelector('[data-testid="results"]', { timeout: 30000 });
    const body = (await page.textContent('[data-testid="metrics"]')) ?? "";
    rec(`LAB-rerun-${tag}`, /vs last run|pichle run se/.test(body), `comparison with last run shown: ${/vs last run|pichle run se/.test(body)}`);

    // Mentor opens on the results step with suggestions
    await page.click('[data-testid="open-mentor"]');
    await page.waitForSelector('[data-testid="mentor-panel"]', { timeout: 10000 });
    await page.fill('[data-testid="mentor-input"]', "Why did my campaign receive impressions but very few clicks?");
    await page.click('[data-testid="mentor-send"]');
    await page.waitForSelector('[data-testid="mentor-reply"], [data-testid="mentor-error"]', { timeout: 60000 }).catch(async () => {
      console.log("DEBUG panel:", ((await page.textContent('[data-testid="mentor-panel"]').catch(() => "")) ?? "").slice(0, 500));
      await page.screenshot({ path: `${SHOTS}/${tag}-debug-mentor.png` });
    });
    if (process.env.EXPECT_MENTOR === "1") await page.waitForSelector('[data-testid="mentor-reply"]', { timeout: 60000 }).catch(() => {});
    const reply = await page.evaluate(() => (document.querySelector('[data-testid="mentor-reply"]') ?? document.querySelector('[data-testid="mentor-error"]'))?.textContent ?? "");
    await page.screenshot({ path: `${SHOTS}/${tag}-7-mentor.png`, fullPage: false });
    const mentorExpect = process.env.EXPECT_MENTOR === "1" ? !!(await page.$('[data-testid="mentor-reply"]')) : true;
    rec(`LAB-mentor-${tag}`, !!reply && mentorExpect, `reply: "${(reply ?? "").replace(/\s+/g, " ").slice(0, process.env.EXPECT_MENTOR === "1" ? 900 : 160)}"`);
    await page.keyboard.press("Escape");

    // History on the Lab home
    await page.goto(SITE + "/learn/social-media-management/lab", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="lab-history-list"]', { timeout: 20000 });
    const items = await page.$$('[data-testid="lab-history-list"] li');
    const done = !!(await page.$('[data-testid="done-fb-bakery-first"]'));
    rec(`LAB-history-${tag}`, items.length >= 2 && done, `runs listed: ${items.length}; challenge marked done: ${done}`);
    rec(`LAB-js-${tag}`, errors.length === 0, `page errors: ${errors.length ? errors.slice(0, 3).join(" | ") : "none"}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;
