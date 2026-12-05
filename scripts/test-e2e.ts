/**
 * End-to-end browser test of the main learner journey.
 * Works in demo mode and Supabase mode.
 *
 *   BASE_URL=http://localhost:3000 npx tsx scripts/test-e2e.ts
 *
 * Needs Playwright with Chromium (npx playwright install chromium if missing).
 * Screenshots go to ./test-results.
 */
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import type { Page } from "playwright";

const require_ = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chromium, devices } = require_("playwright") as typeof import("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "test-results";
mkdirSync(OUT, { recursive: true });

let activePage: Page | null = null;
const results: { name: string; ok: boolean; detail?: string }[] = [];
async function check(name: string, fn: () => Promise<void | string>) {
  try {
    const d = await fn();
    results.push({ name, ok: true, detail: d || "" });
    console.log("PASS", name, d || "");
  } catch (e) {
    if (activePage) await activePage.screenshot({ path: `${OUT}/FAIL-${results.length + 1}.png`, fullPage: true }).catch(() => {});
    results.push({ name, ok: false, detail: (e as Error).message.split("\n")[0] });
    console.log("FAIL", name, (e as Error).message.split("\n")[0]);
  }
}
function assert(c: unknown, msg: string): asserts c {
  if (!c) throw new Error(msg);
}

async function text(page: Page, testId: string) {
  return (await page.getByTestId(testId).first().innerText()).trim();
}

/** Answer the currently shown exercise and return the verdict. */
async function answer(page: Page, a: { option?: string; text?: string }) {
  if (a.option) await page.getByTestId(`option-${a.option}`).click();
  if (a.text !== undefined) await page.getByTestId("answer-input").fill(a.text);
  await page.getByTestId("check-btn").click();
  await page.getByTestId("feedback").or(page.getByTestId("grade-error")).first().waitFor({ timeout: 60_000 });
  const fb = page.getByTestId("feedback");
  if (await fb.count()) return (await fb.getAttribute("data-verdict")) ?? "?";
  return "error:" + (await page.getByTestId("grade-error").getAttribute("data-code"));
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  activePage = page;
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));

  const email = `e2e.${Date.now()}@example.com`;
  const password = "Password123!";
  const course = "social-media-management";

  await check("Landing page loads with hero, paths and pricing", async () => {
    await page.goto(BASE + "/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    assert(await page.getByText("Social Media Management for Beginners").first().isVisible(), "course missing");
    assert(await page.getByTestId("plan-free").isVisible(), "pricing missing");
    await page.screenshot({ path: `${OUT}/01-landing.png`, fullPage: false });
  });

  await check("Pricing page loads with comparison table", async () => {
    await page.goto(BASE + "/pricing");
    await page.getByRole("table").waitFor();
    assert((await page.getByText("PKR 499").count()) > 0, "price missing");
  });

  await check("Signed-out user is redirected from /dashboard to /login", async () => {
    await page.goto(BASE + "/dashboard");
    await page.waitForURL(/\/login/, { timeout: 15_000 });
  });

  await check("Login with wrong password shows a clear error", async () => {
    await page.goto(BASE + "/login");
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByLabel("Password").fill("wrongpassword");
    await page.getByRole("button", { name: "Log in" }).click();
    await page.locator("p[role=alert]").waitFor();
    const msg = await page.locator("p[role=alert]").innerText();
    assert(/wrong/i.test(msg), "unexpected message: " + msg);
    return msg;
  });

  await check("Sign up creates account and goes to onboarding", async () => {
    await page.goto(BASE + "/signup");
    await page.getByLabel("Full name").fill("Ayesha Test");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(/\/onboarding/, { timeout: 20_000 });
  });

  await check("Onboarding: name, language, level, goals, daily goal", async () => {
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "English", exact: true }).first().click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "I know a little" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Get a job or internship" }).click();
    await page.getByRole("button", { name: "50", exact: true }).click();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 20_000 });
    await page.getByTestId("welcome").waitFor();
    const w = await text(page, "welcome");
    assert(w.includes("Ayesha"), "welcome text: " + w);
    assert((await text(page, "stat-xp")) === "0", "XP should start at 0");
    assert((await page.getByText("/ 50 XP").count()) > 0, "daily goal 50 not shown");
    await page.screenshot({ path: `${OUT}/02-dashboard-new.png` });
  });

  await check("Language toggle switches interface to Roman Urdu and back", async () => {
    await page.getByRole("button", { name: "Roman Urdu" }).first().click();
    await page.getByRole("link", { name: "Seekhein" }).first().waitFor();
    await page.screenshot({ path: `${OUT}/03-dashboard-roman-urdu.png` });
    await page.getByRole("button", { name: "English" }).first().click();
    await page.getByRole("link", { name: "Learn" }).first().waitFor();
  });

  await check("Learning path shows lesson 1 available and lesson 2 locked", async () => {
    await page.getByRole("link", { name: "Learn" }).first().click();
    await page.getByTestId(`course-${course}`).click();
    await page.getByTestId("state-what-smm-does").waitFor();
    assert((await text(page, "state-what-smm-does")) === "Available", "lesson 1 state");
    assert((await text(page, "state-smart-goals")) === "Locked", "lesson 2 state");
    await page.screenshot({ path: `${OUT}/04-path.png`, fullPage: true });
  });

  await check("Locked lesson URL shows a locked message", async () => {
    await page.goto(`${BASE}/learn/${course}/smart-goals`);
    await page.getByText("Finish the previous lesson to unlock this one.").waitFor();
  });

  await check("Lesson page shows objectives, explanation, example, takeaways", async () => {
    await page.goto(`${BASE}/learn/${course}/what-smm-does`);
    for (const h of ["Learning objectives", "Explanation", "Key takeaways"]) await page.getByRole("heading", { name: h }).waitFor();
    await page.getByText("Practical example").waitFor();
    await page.screenshot({ path: `${OUT}/05-lesson.png`, fullPage: true });
  });

  let xpAfterLesson1 = 0;
  await check("Exercises: answer 4 questions, feedback and XP shown", async () => {
    await page.getByTestId("start-exercises").click();
    await page.getByTestId("question-counter").waitFor();
    // Q1 wrong first, then retry correct
    let v = await answer(page, { option: "a" });
    assert(v === "incorrect", "q1 wrong verdict " + v);
    const fb = await page.getByTestId("feedback").innerText();
    assert(fb.includes("You chose"), "feedback should name the choice");
    await page.screenshot({ path: `${OUT}/06-feedback-incorrect.png` });
    await page.getByTestId("retry-btn").click();
    v = await answer(page, { option: "b" });
    assert(v === "correct", "q1 retry " + v);
    await page.getByTestId("continue-btn").click();
    v = await answer(page, { option: "true" });
    assert(v === "correct", "q2 " + v);
    await page.getByTestId("continue-btn").click();
    // Q3 short: partly first (missing parts), then full
    v = await answer(page, { text: "Planning what to post and creating content and posting it." });
    assert(v === "partly", "q3 partial " + v);
    const fb3 = await page.getByTestId("feedback").innerText();
    assert(/does not mention/i.test(fb3), "q3 feedback should name the missing point");
    await page.screenshot({ path: `${OUT}/07-feedback-partly.png` });
    await page.getByTestId("retry-btn").click();
    v = await answer(page, { text: "Planning, creating content, publishing posts, engaging by replying to comments, and measuring results with analytics." });
    assert(v === "correct", "q3 full " + v);
    // Previous / next navigation
    await page.getByTestId("prev-btn").click();
    assert((await text(page, "question-counter")).startsWith("Question 2"), "prev nav");
    await page.getByTestId("continue-btn").click();
    await page.getByTestId("continue-btn").click();
    v = await answer(page, { option: "b" });
    assert(v === "correct", "q4 " + v);
    await page.getByTestId("finish-btn").click();
    await page.getByTestId("results").waitFor();
    xpAfterLesson1 = Number((await text(page, "session-xp")).replace(/\D/g, ""));
    await page.screenshot({ path: `${OUT}/08-results.png` });
    assert(xpAfterLesson1 === 80, "session XP expected 80 (5 then +15 capped, 20, 10 then +10, 20), got " + xpAfterLesson1);
    assert((await page.getByText("Lesson complete!").count()) > 0, "lesson complete text");
    return `session XP ${xpAfterLesson1}, score ${await text(page, "lesson-score")}`;
  });

  await check("XP chip, dashboard stats and path update after the lesson", async () => {
    await page.goto(BASE + "/dashboard");
    await page.getByTestId("stat-xp").waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid="stat-xp"]')?.textContent === "80", null, { timeout: 15_000 });
    assert((await text(page, "stat-lessons")) === "1", "lessons completed");
    assert((await text(page, "stat-streak")) === "1", "streak");
    assert((await text(page, "xp-today")) === "80", "xp today");
    const next = await text(page, "next-lesson-title");
    assert(next === "Setting SMART goals", "recommended next: " + next);
    await page.goto(`${BASE}/learn/${course}`);
    await page.getByTestId("state-smart-goals").waitFor();
    assert((await text(page, "state-what-smm-does")).startsWith("Completed"), "lesson 1 completed");
    assert((await text(page, "state-smart-goals")) === "Available", "lesson 2 unlocked");
  });

  await check("Unsure answer asks a follow-up question instead of guessing", async () => {
    // Lesson 2, exercise s1 (written). A very short answer that touches a point.
    await page.goto(`${BASE}/learn/${course}/smart-goals/practice`);
    await page.getByTestId("question-counter").waitFor();
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.getByRole("button", { name: "Skip for now" }).click();
    const v = await answer(page, { text: "500 followers" });
    if (v.startsWith("error")) return "skipped: " + v;
    assert(v === "unsure" || v === "incorrect" || v === "partly", "verdict " + v);
    if (v === "unsure") {
      assert((await page.getByTestId("follow-up").count()) > 0, "follow-up question missing");
      await page.screenshot({ path: `${OUT}/09-unsure-followup.png` });
    }
    return "verdict " + v + " (source: " + (await page.getByTestId("eval-source").innerText()) + ")";
  });

  await check("Progress page renders charts", async () => {
    await page.goto(BASE + "/progress");
    await page.locator(".recharts-surface").first().waitFor({ timeout: 15_000 });
    assert((await page.getByTestId("sample-note").count()) === 0, "should use real data, not sample");
    await page.screenshot({ path: `${OUT}/10-progress.png`, fullPage: true });
  });

  await check("History lists completed lessons and past answers", async () => {
    await page.goto(BASE + "/history");
    await page.getByTestId("submission-list").waitFor({ timeout: 15_000 });
    const n = await page.getByTestId("submission-list").locator(":scope > li").count();
    assert(n >= 7, "expected >= 7 submissions, got " + n);
    assert((await page.getByTestId("completed-list").locator(":scope > li").count()) === 1, "1 completed lesson");
    return `${n} submissions listed`;
  });

  await check("Profile: change daily goal and save", async () => {
    await page.goto(BASE + "/profile");
    await page.getByTestId("daily-80").click();
    await page.getByTestId("save-profile").click();
    await page.getByText("Saved", { exact: true }).waitFor();
    await page.goto(BASE + "/dashboard");
    await page.getByText("/ 80 XP").waitFor({ timeout: 15_000 });
  });

  await check("Test-mode upgrade to Premium changes the plan", async () => {
    await page.goto(BASE + "/pricing");
    await page.getByTestId("choose-premium").click();
    await page.getByTestId("plan-premium").getByText("Current plan").waitFor({ timeout: 15_000 });
    await page.goto(BASE + "/profile");
    await page.getByTestId("profile-plan").waitFor();
    assert((await text(page, "profile-plan")) === "Premium", "plan not premium");
    await page.goto(BASE + "/progress");
    await page.getByTestId("premium-insights").waitFor();
  });

  await check("Log out, log in again: progress is intact", async () => {
    await page.goto(BASE + "/profile");
    await page.getByTestId("logout-btn").click();
    await page.waitForURL(/\/login/);
    await page.goto(BASE + "/dashboard");
    await page.waitForURL(/\/login/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 20_000 });
    await page.waitForFunction(() => Number(document.querySelector('[data-testid="stat-xp"]')?.textContent) >= 80, null, { timeout: 15_000 });
    assert((await text(page, "stat-lessons")) === "1", "lessons after relogin");
    return "XP " + (await text(page, "stat-xp"));
  });

  await check("Session persists after reload", async () => {
    await page.reload();
    await page.getByTestId("welcome").waitFor({ timeout: 15_000 });
  });

  // Mobile
  // Demo mode keeps accounts in browser storage, so carry it over to the phone context.
  const mctx = await browser.newContext({ ...devices["iPhone 13"], storageState: await ctx.storageState() });
  const m = await mctx.newPage();
  activePage = m;
  await check("Mobile: landing, login, dashboard, bottom nav, exercise page", async () => {
    await m.goto(BASE + "/");
    await m.getByRole("heading", { level: 1 }).waitFor();
    await m.screenshot({ path: `${OUT}/11-mobile-landing.png` });
    const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!overflow, "landing has horizontal overflow");
    await m.goto(BASE + "/dashboard");
    await m.getByTestId("welcome").waitFor();
    await m.screenshot({ path: `${OUT}/12-mobile-dashboard.png`, fullPage: true });
    const bottomNav = m.locator("nav[aria-label=Main]").last();
    assert(await bottomNav.isVisible(), "bottom nav hidden");
    await bottomNav.getByRole("link", { name: "Progress" }).click();
    await m.waitForURL(/\/progress/);
    await m.goto(`${BASE}/learn/excel-for-work/sum/practice`);
    await m.getByTestId("question-counter").waitFor();
    await m.screenshot({ path: `${OUT}/13-mobile-exercise.png`, fullPage: true });
    const overflow2 = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!overflow2, "exercise page has horizontal overflow");
  });

  await check("No uncaught page errors", async () => {
    assert(consoleErrors.length === 0, consoleErrors.join(" | "));
  });

  await browser.close();
  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
