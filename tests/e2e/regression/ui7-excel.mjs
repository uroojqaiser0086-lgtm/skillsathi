// Excel Analytics Lab browser walkthrough. node ui7-excel.mjs
// Signs up, opens the Lab from the home page, solves B1 with real keyboard input (name box,
// formulas, number format), checks a task, submits for grading (server re-grades: 100%),
// tries a hardcoded answer (rejected), then builds a PivotTable summary and a chart in A1.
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
  const email = `qa-xl-${Date.now()}-${Math.floor(Math.random() * 1e4)}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "Ayesha Excel");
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

async function goTo(page, ref) {
  const box = page.getByLabel("Name box");
  await box.click();
  await box.fill(ref);
  await box.press("Enter");
  await page.locator('[role="grid"]').focus();
}
async function type(page, ref, text) {
  await goTo(page, ref);
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
}

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

await step("XL-open", async () => {
  await signup(page);
  await page.goto(SITE + "/dashboard", { waitUntil: "networkidle" });
  await page.click('[data-testid="dash-excel-lab"]');
  await page.waitForURL(/\/excel-lab$/);
  await page.waitForSelector('[data-testid="xl-card-xl-b1-sum"]');
  rec("XL-open", true, "hub shows the exercises");
  await page.screenshot({ path: `${SHOTS}/xl-hub.png`, fullPage: true });
});

await step("XL-B1", async () => {
  await page.click('[data-testid="xl-card-xl-b1-sum"]');
  await page.waitForSelector('[role="grid"]');
  await goTo(page, "C2:C15");
  await page.getByLabel("Number format").selectOption("pkr");
  await type(page, "F2", "=sum(C2:C15");
  await type(page, "F3", "=SUM(B2:B15)");
  await type(page, "F4", "=F2/F3");
  await page.click('[data-testid="xl-task-total"]');
  await page.click('[data-testid="xl-check-task"]');
  const r = await page.textContent('[data-testid="xl-task-result"]');
  rec("XL-check", /Correct/.test(r ?? ""), r ?? "");
  await page.click('[data-testid="xl-submit"]');
  await page.waitForSelector('[data-testid="xl-grade"]', { timeout: 20000 });
  const g = (await page.textContent('[data-testid="xl-grade"]')) ?? "";
  rec("XL-B1", /100%/.test(g) && /Passed/.test(g), g.replace(/\s+/g, " ").slice(0, 120));
  await page.screenshot({ path: `${SHOTS}/xl-b1.png` });
});

await step("XL-hardcode", async () => {
  const v = await page.locator('[role="grid"] div', { hasText: /^Rs [\d,]+$/ }).first().textContent();
  await type(page, "F2", "=SUM(" + String(v).replace(/[^\d]/g, "") + ")");
  await page.click('[data-testid="xl-task-total"]');
  await page.click('[data-testid="xl-check-task"]');
  const r = (await page.textContent('[data-testid="xl-task-result"]')) ?? "";
  rec("XL-hardcode", !/^Correct/.test(r), r.slice(0, 140));
});

await step("XL-pivot", async () => {
  await page.goto(SITE + "/excel-lab/xl-a1-pivot", { waitUntil: "networkidle" });
  await page.waitForSelector('[role="grid"]');
  await goTo(page, "B5");
  await page.click('button:has-text("PivotTable summary")');
  const dlg = page.getByRole("dialog", { name: "PivotTable summary" });
  await dlg.locator("select").nth(0).selectOption("2");
  await dlg.locator("select").nth(2).selectOption("8");
  await dlg.locator('button:has-text("Create on a new sheet")').click();
  await page.waitForTimeout(400);
  await goTo(page, "A2:B5");
  await page.click('button:has-text("Insert chart")');
  const cd = page.getByRole("dialog", { name: "Insert chart" });
  await cd.getByPlaceholder(/Revenue by branch/).fill("Revenue by branch");
  await cd.locator('button:has-text("Insert")').last().click();
  await page.waitForSelector('svg[role="img"]');
  await page.click('[data-testid="xl-task-branch"]');
  await page.click('[data-testid="xl-check-task"]');
  const r = (await page.textContent('[data-testid="xl-task-result"]')) ?? "";
  rec("XL-pivot", /correct and live/.test(r), r.slice(0, 120));
  await page.screenshot({ path: `${SHOTS}/xl-pivot.png` });
});

await step("XL-mentor", async () => {
  await page.click('[data-testid="xl-sathi-open"]');
  await page.fill('[data-testid="xl-mentor-input"]', "What does SUMIFS do?");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector('[data-testid="xl-mentor-error"]') || document.querySelectorAll(".whitespace-pre-wrap").length > 0, null, { timeout: 60000 });
  const err = await page.$('[data-testid="xl-mentor-error"]');
  rec("XL-mentor", EXPECT_MENTOR ? !err : true, err ? `offline: ${await err.textContent()}` : "Sathi answered");
});

rec("XL-no-js-errors", errors.length === 0, errors.slice(0, 3).join(" | ") || "none");
await browser.close();
if (failed) process.exit(1);
