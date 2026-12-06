// QA for the new Freelancing and Canva courses on a phone-sized screen.
import { chromium, devices } from "playwright-core";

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

async function doLesson(page, path, written) {
  await page.goto(SITE + path, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="question-text"]', { timeout: 20000 });
  let aiFeedback = null;
  for (let q = 0; q < 10; q++) {
    const opts = await page.$$('[data-testid^="option-"]');
    if (opts.length) {
      for (let k = 0; k < opts.length; k++) {
        await (await page.$$('[data-testid^="option-"]'))[k].click();
        await page.click('[data-testid="check-btn"]');
        await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"]', { timeout: 60000 });
        if (await page.$('[data-testid="continue-btn"], [data-testid="finish-btn"]')) break;
        await page.click('[data-testid="retry-btn"]');
      }
    } else {
      await page.fill('[data-testid="answer-input"]', written);
      await page.click('[data-testid="check-btn"]');
      await page.waitForSelector('[data-testid="continue-btn"], [data-testid="finish-btn"], [data-testid="retry-btn"], [data-testid="grade-error"]', { timeout: 60000 });
      aiFeedback = (await page.textContent("main")).replace(/\s+/g, " ");
      await page.screenshot({ path: "shots/written.png", fullPage: true });
    }
    if (await page.$('[data-testid="finish-btn"]')) { await page.click('[data-testid="finish-btn"]'); await page.waitForTimeout(2500); break; }
    if (await page.$('[data-testid="continue-btn"]')) { await page.click('[data-testid="continue-btn"]'); await page.waitForTimeout(400); continue; }
    break;
  }
  return aiFeedback;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Landing lists 4 courses
  await page.goto(SITE + "/", { waitUntil: "networkidle" });
  const home = (await page.textContent("body")).replace(/\s+/g, " ");
  rec("Landing", /Freelancing Basics/.test(home) && /Canva for Small Businesses/.test(home) && (await fits(page)), `freelancing listed: ${/Freelancing Basics/.test(home)}; canva listed: ${/Canva for Small Businesses/.test(home)}`);

  const email = `qa-course-${Date.now()}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', "Course Tester");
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

  await page.goto(SITE + "/learn", { waitUntil: "networkidle" });
  const learn = (await page.textContent("main")).replace(/\s+/g, " ");
  rec("Learn page", /Freelancing Basics/.test(learn) && /Canva for Small Businesses/.test(learn) && (await fits(page)), `4 courses shown: ${["Social Media", "Excel for Work", "Freelancing", "Canva"].every((c) => learn.includes(c))}`);

  for (const slug of ["freelancing-basics", "canva-small-business"]) {
    await page.goto(`${SITE}/learn/${slug}`, { waitUntil: "networkidle" });
    const t = (await page.textContent("main")).replace(/\s+/g, " ");
    const fit = await fits(page);
    await page.screenshot({ path: `shots/${slug}.png`, fullPage: true });
    rec(`Course page ${slug}`, fit && t.length > 200, `fits phone: ${fit}; text: "${t.slice(0, 120)}"`);
  }

  // Lesson reading page
  await page.goto(`${SITE}/learn/freelancing-basics/how-freelancing-works`, { waitUntil: "networkidle" });
  const lessonText = (await page.textContent("main")).replace(/\s+/g, " ");
  rec("Lesson page", /Fiverr keeps 20%/.test(lessonText) && (await fits(page)), "lesson 1 content shows, fits phone");

  // Freelancing: finish lessons 1-2, then AI-marked f1 in lesson 3
  await doLesson(page, "/learn/freelancing-basics/how-freelancing-works/practice", "");
  await doLesson(page, "/learn/freelancing-basics/choose-your-niche/practice", "");
  const fb = await doLesson(page, "/learn/freelancing-basics/gig-title-description/practice",
    "I will design 10 Instagram posts for your clothing brand. You get 10 ready-to-post Canva designs in 3 days with 2 revisions. I have made posts for 3 boutiques in Lahore.");
  rec("Freelancing AI marking (f1)", !!fb && /Marked by AI \(n8n\)/.test(fb), `feedback: "${(fb ?? "none").slice(0, 260)}"`);

  // Canva: finish lessons 1-3 (choice), then AI-marked c1 is lesson 3 of module 2 path order -> canva-tour, design-principles, instagram-posts
  await doLesson(page, "/learn/canva-small-business/canva-tour/practice", "");
  await doLesson(page, "/learn/canva-small-business/design-principles/practice", "");
  const cb = await doLesson(page, "/learn/canva-small-business/instagram-posts/practice", "chai");
  rec("Canva AI marking (c1, too-short answer)", !!cb && /Marked by AI \(n8n\)/.test(cb) && /too short|chhota|Not sure|unsure/i.test(cb), `feedback: "${(cb ?? "none").slice(0, 260)}"`);

  console.log("JS errors:", errors.length ? errors.slice(0, 3).join(" | ") : "none");
  console.log("EMAIL", email);
  await browser.close();
})().catch((e) => { console.error("RUN ERROR", e.message); process.exit(1); });
