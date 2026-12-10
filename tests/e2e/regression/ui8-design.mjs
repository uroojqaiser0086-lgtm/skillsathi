// Design Studio browser walkthrough. node ui8-design.mjs
// Signs up, opens the Studio from the home page, edits text with the editor (add heading, type,
// change colour), checks tasks, does "What's wrong with this design" (spot + submit), opens the
// daily brief and exports a PNG, and asks Sathi (real AI with EXPECT_MENTOR=1).
// Settings: BASE_URL, QA_PASSWORD, CHROME, SHOTS, EXPECT_MENTOR=1. Never run against production.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const SITE = process.env.BASE_URL ?? "http://127.0.0.1:3123";
const PW = process.env.QA_PASSWORD ?? "";
const SHOTS = process.env.SHOTS ?? "shots";
const EXPECT_MENTOR = process.env.EXPECT_MENTOR === "1";
if (!PW) throw new Error("Set QA_PASSWORD");
if (/skillsathi-seven\.vercel\.app/.test(SITE)) throw new Error("Refusing to run against production");
mkdirSync(SHOTS, { recursive: true });

let failed = false;
const rec = (id, ok, note) => {
  console.log(id, ok ? "PASS" : "FAIL", "|", note);
  if (!ok) failed = true;
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    rec(name, false, "threw: " + String(e.message ?? e).split("\n")[0].slice(0, 600));
  }
};

async function signup(page) {
  const email = `qa-ds-${Date.now()}-${Math.floor(Math.random() * 1e4)}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "Sana Design");
  await page.fill('input[name="email"]', email);
  await page.fill('input[type="password"]', PW);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/signup"), { timeout: 30000 });
  for (let s = 0; s < 8 && page.url().includes("/onboarding"); s++) {
    const pressed = await page.$('main button[aria-pressed="true"]');
    if (!pressed) {
      const first = await page.$('main button[aria-pressed="false"]');
      if (first) await first.click();
    }
    const fin = await page.$('button:has-text("Finish")');
    if (fin && (await fin.isVisible())) {
      await fin.click();
      await page.waitForTimeout(3000);
      break;
    }
    const next = await page.$('button:has-text("Next")');
    if (next && (await next.isEnabled())) await next.click();
    await page.waitForTimeout(400);
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1500, height: 950 }, acceptDownloads: true })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

await step("DS-open", async () => {
  await signup(page);
  await page.goto(SITE + "/dashboard", { waitUntil: "networkidle" });
  await page.click('[data-testid="dash-design-lab"]');
  await page.waitForURL(/\/design-lab$/);
  await page.waitForSelector('[data-testid="ds-daily"]');
  rec("DS-open", true, "hub with daily brief");
  await page.screenshot({ path: `${SHOTS}/ds-hub.png`, fullPage: true });
});

await step("DS-D1", async () => {
  await page.goto(SITE + "/design-lab/ds-d1-hierarchy", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="design-editor"]');
  const brief = (await page.textContent("aside")) ?? "";
  const name = /^(.*?) \(/.exec(brief.split("The brief")[1]?.trim() ?? "")?.[1] ?? "";
  const offer = /announcing: "([^"]+)"/.exec(brief)?.[1] ?? "";
  await page.click('[data-testid="add-heading"]');
  await page.getByLabel("Text content").fill(offer);
  await page.click("button:has-text('Add a subheading')");
  await page.getByLabel("Text content").fill(name);
  await page.click('[data-testid="ds-task-content"]');
  await page.click('[data-testid="ds-check-task"]');
  const r = (await page.textContent('[data-testid="ds-task-result"]')) ?? "";
  rec("DS-D1-content", /Everything the brief/.test(r), r.slice(0, 100));
  await page.screenshot({ path: `${SHOTS}/ds-d1.png` });
});

await step("DS-spot", async () => {
  await page.goto(SITE + "/design-lab/ds-w1-wrong", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="design-editor"]');
  await page.click('[data-testid="spot-contrast"]');
  await page.click('[data-testid="ds-submit"]');
  await page.waitForSelector('[data-testid="ds-grade"]', { timeout: 20000 });
  const g = (await page.textContent('[data-testid="ds-grade"]')) ?? "";
  rec("DS-spot", /%/.test(g), g.replace(/\s+/g, " ").slice(0, 120));
  await page.screenshot({ path: `${SHOTS}/ds-wrong.png` });
});

await step("DS-daily-export", async () => {
  await page.goto(SITE + "/design-lab/daily", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="design-editor"]');
  await page.click('[data-testid="add-heading"]');
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.click('[data-testid="design-png"]')]);
  rec("DS-export", /\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
});

await step("DS-mentor", async () => {
  await page.click('[data-testid="ds-sathi-open"]');
  await page.fill('[data-testid="ds-mentor-input"]', "What should I fix first?");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector('[data-testid="ds-mentor-error"]') || document.querySelector('[data-testid="ds-mentor-reply"]'), null, { timeout: 60000 });
  const err = await page.$('[data-testid="ds-mentor-error"]');
  rec("DS-mentor", EXPECT_MENTOR ? !err : true, err ? `offline: ${await err.textContent()}` : "Sathi answered");
});

rec("DS-no-js-errors", errors.length === 0, errors.slice(0, 3).join(" | ") || "none");
await browser.close();
if (failed) process.exit(1);
