// Freelancing Lab browser walkthrough (desktop full journey + phone checks). node ui6-freelance.mjs
// Signs up, opens the Lab from the Freelancing course, builds a profile with portfolio,
// creates and publishes a gig, searches and filters jobs, saves one, applies with a proposal
// that uses the profile's portfolio, waits for the simulated client reply, checks that data
// survives a reload, and asks Sathi. Settings: BASE_URL, QA_PASSWORD, CHROME, SHOTS,
// EXPECT_MENTOR=1 (staging: Sathi must answer). Never run against production.
import { chromium, devices } from "playwright-core";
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
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const text = async (page, sel) => ((await page.textContent(sel).catch(() => "")) ?? "").replace(/\s+/g, " ").trim();
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    rec(name, false, "threw: " + String(e.message ?? e).split("\n")[0].slice(0, 900));
  }
};

async function signup(page, name) {
  const email = `qa-fl-${Date.now()}-${Math.floor(Math.random() * 1e4)}@gmail.com`;
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.fill('input[name="fullName"]', name);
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
  return email;
}

const COVER = `Hi Bilal, Chai Junction's Instagram needs one consistent style that your staff can edit on a phone, and that's exactly the kind of Canva work I enjoy.

My plan:
- 15 editable Canva templates in your deep green and warm yellow, with the kettle logo
- Posts and stories for daily specials, weekend deals, reviews, opening hours and event nights
- A one-page guide on fonts and colours so every post stays consistent

I recently built a 15-template café feed in Canva for a practice project; the staff now post daily specials in minutes (attached).

Could you share 2 or 3 posts you like so I can match the cosy look before I start?`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
try {
  // ------------------------------------------------------------------ desktop: full journey
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (process.env.DEBUG_CONSOLE) page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 900)));
    await signup(page, "Sana Malik");

    let propUrl = "";
    await step("FL-entry", async () => {
      await page.goto(SITE + "/learn/freelancing-basics", { waitUntil: "networkidle" });
      const tab = await page.$('[data-testid="tab-freelance-lab"]');
      await tab.click();
      await page.waitForSelector('[data-testid="fl-welcome"]');
      await page.waitForSelector('[data-testid="journey"]');
      await page.screenshot({ path: `${SHOTS}/fl-01-dashboard-empty.png`, fullPage: true });
      rec("FL-entry", page.url().endsWith("/freelance"), `course tab opens the Lab: ${page.url()}`);
    });

    await step("FL-profile", async () => {
      await page.click('[data-testid="dash-create-profile"]');
      await page.waitForSelector('[data-testid="profile-setup"]');
      await page.click('[data-testid="avatar-a7"]');
      await page.click('[data-testid="setup-next"]');
      await page.click('[data-testid="setup-cat-graphics-design"]');
      await page.click('[data-testid="setup-sub-social-media-design"]');
      await page.click('[data-testid="setup-next"]');
      await page.fill('[data-testid="setup-title"]', "Canva Designer for Cafés and Small Restaurants");
      await page.click('[data-testid="setup-next"]');
      await page.fill('[data-testid="setup-rate"]', "8");
      await page.selectOption('[data-testid="setup-city"]', "Islamabad");
      await page.click('[data-testid="setup-finish"]');
      await page.waitForSelector('[data-testid="profile-view"]');
      // overview
      await page.click('[data-testid="edit-overview"]');
      await page.fill(
        '[data-testid="ed-overview"]',
        "I design Instagram posts and Canva templates for cafés and small restaurants, so your feed looks consistent and your staff can post daily specials in minutes.\n\nI have built 3 café and food feeds in Canva, including a 15-template system for a café in Islamabad.\n\n- Editable Canva templates\n- Posts, stories and menu boards\n- Captions in English and Roman Urdu\n\nSend me a message with your page link and I'll suggest a first week of posts.",
      );
      const tipsShown = (await page.$$('[data-testid="live-tips"] li')).length;
      await page.click('[data-testid="editor-save"]');
      await page.waitForSelector('[data-testid="editor-overview"]', { state: "detached" });
      // skills
      await page.click('[data-testid="edit-skills"]');
      for (const s of ["Canva", "Social Media Design", "Typography", "Adobe Photoshop", "Menu Design"]) {
        await page.fill('[data-testid="skill-search"]', s);
        await page.press('[data-testid="skill-search"]', "Enter");
      }
      await page.click('[data-testid="editor-save"]');
      await page.waitForSelector('[data-testid="editor-skills"]', { state: "detached" });
      // two portfolio projects
      for (const [art, title, desc] of [
        ["ig-chai-grid", "Instagram feed for a café", "Built a consistent green and yellow Instagram feed with 15 editable Canva templates, so café staff could post daily specials themselves. Posting went from twice a month to daily."],
        ["menu-cafe", "Café drinks board and menu", "Redesigned a crowded café drinks menu into a clear board with sections and highlighted best sellers. Practice project for a class assignment."],
      ]) {
        await page.click('[data-testid="add-portfolio"]');
        await page.click(`[data-testid="art-${art}"]`);
        await page.fill('[data-testid="pf-title"]', title);
        await page.fill('[data-testid="pf-desc"]', desc);
        await page.click('[data-testid="editor-save"]');
        await page.waitForSelector('[data-testid="editor-portfolio"]', { state: "detached" });
      }
      await page.waitForTimeout(600);
      const xpToast = await page.$('[data-testid="toast-xp"]');
      await page.screenshot({ path: `${SHOTS}/fl-02-profile.png`, fullPage: true });
      const pct = await text(page, '[data-testid="profile-completeness"]');
      const items = (await page.$$('[data-testid="portfolio-item"]')).length;
      const skills = await text(page, '[data-testid="profile-skills"]');
      rec("FL-profile", items === 2 && /Canva/.test(skills) && tipsShown > 0, `completeness card: "${pct.slice(0, 40)}"; portfolio: ${items}; skills: ${skills.slice(0, 60)}; live tips while editing: ${tipsShown}; XP toast: ${!!xpToast}`);
    });

    let gigTitle = "I will design 10 engaging Instagram posts for your café or restaurant";
    await step("FL-gig", async () => {
      await page.click('[data-testid="flnav-gigs"]');
      await page.click('[data-testid="new-gig"]');
      await page.waitForSelector('[data-testid="gig-overview"]');
      // try to continue empty: should be blocked
      await page.click('[data-testid="save-continue"]');
      const blocked = await page.isVisible('[data-testid="gig-overview"]');
      await page.fill('[data-testid="g-title"]', gigTitle);
      await page.selectOption('[data-testid="g-cat"]', "graphics-design");
      await page.selectOption('[data-testid="g-sub"]', "social-media-design");
      for (let i = 0; i < 4; i++) await page.click('[data-testid="g-tag-idea"] >> nth=0');
      await page.fill(
        '[data-testid="g-desc"]',
        "Struggling to keep your café's Instagram consistent? I design scroll-stopping posts in your brand colours that bring customers through the door.\n\nWhat you get:\n- Custom Instagram posts in your brand style\n- Editable Canva templates your staff can update on a phone\n- Captions with local hashtags\n\nWhy work with me: I have designed feeds for two cafés, and both now post daily without a designer.\n\nMessage me before ordering so we can talk about your menu and style.",
      );
      await page.screenshot({ path: `${SHOTS}/fl-03-gig-overview.png`, fullPage: true });
      await page.click('[data-testid="save-continue"]');
      await page.waitForSelector('[data-testid="gig-pricing"]');
      const pk = [
        ["basic", "Starter", "3 Instagram posts in your brand style", "15", [0, 1]],
        ["standard", "Growth", "6 posts plus 3 stories and captions", "35", [0, 1, 2, 5]],
        ["premium", "Complete Feed", "10 posts, 5 stories and editable Canva templates", "70", [0, 1, 2, 4, 5, 7]],
      ];
      for (const [id, name, desc, price, feats] of pk) {
        await page.fill(`[data-testid="pk-${id}-name"]`, name);
        await page.fill(`[data-testid="pk-${id}-desc"]`, desc);
        await page.fill(`[data-testid="pk-${id}-price"]`, price);
        for (const f of feats) await page.check(`[data-testid="pk-${id}-f-${f}"]`);
      }
      await page.selectOption('[data-testid="pk-premium-days"]', "6");
      await page.screenshot({ path: `${SHOTS}/fl-04-gig-pricing.png`, fullPage: true });
      await page.click('[data-testid="save-continue"]');
      await page.waitForSelector('[data-testid="gig-gallery"]');
      for (const a of ["ig-chai-grid", "menu-cafe", "brand-kit"]) await page.click(`[data-testid="g-art-${a}"]`);
      await page.screenshot({ path: `${SHOTS}/fl-05-gig-gallery.png`, fullPage: true });
      await page.click('[data-testid="save-continue"]');
      await page.waitForSelector('[data-testid="gig-faqs"]');
      const faqs = [
        ["What do you need from me?", "Your logo, brand colours, menu items and any photos you'd like used. I can source stock photos if needed."],
        ["Can I edit the designs later?", "Yes. The Complete Feed package includes editable Canva templates so your staff can change text and photos on a phone."],
        ["Do you offer rush delivery?", "Yes, message me before ordering and I can usually deliver the Starter package within 24 hours."],
      ];
      for (let i = 0; i < faqs.length; i++) {
        await page.click('[data-testid="add-faq"]');
        await page.fill(`[data-testid="faq-q-${i}"]`, faqs[i][0]);
        await page.fill(`[data-testid="faq-a-${i}"]`, faqs[i][1]);
      }
      await page.click('[data-testid="add-req"]');
      await page.fill('[data-testid="req-0"]', "Please share your logo, brand colours and 2 or 3 Instagram accounts whose style you like.");
      await page.click('[data-testid="add-req"]');
      await page.fill('[data-testid="req-1"]', "Which menu items or offers should the posts feature?");
      await page.click('[data-testid="save-continue"]');
      await page.waitForSelector('[data-testid="gig-publish"]');
      const score = await text(page, '[data-testid="gig-publish"]');
      await page.screenshot({ path: `${SHOTS}/fl-06-gig-publish.png`, fullPage: true });
      await page.click('[data-testid="publish-btn"]');
      await page.waitForSelector('[data-testid="gig-published"]');
      await page.click('[data-testid="view-live-gig"]');
      await page.waitForSelector('[data-testid="gig-page"]');
      await page.click('[data-testid="pkg-tab-premium"]');
      const price = await text(page, '[data-testid="pkg-price"]');
      const title = await text(page, '[data-testid="gig-title"]');
      await page.screenshot({ path: `${SHOTS}/fl-07-gig-page.png`, fullPage: true });
      rec("FL-gig", blocked && price === "$70" && title === gigTitle, `empty step blocked: ${blocked}; publish screen: "${score.slice(0, 60)}"; premium price ${price}; live title matches: ${title === gigTitle}`);
    });

    const SLUG = "canva-templates-cafe";
    await step("FL-jobs", async () => {
      await page.click('[data-testid="flnav-jobs"]');
      await page.waitForSelector('[data-testid="job-list"]');
      const all = (await page.$$('[data-testid="job-card"]')).length;
      await page.screenshot({ path: `${SHOTS}/fl-08-jobs.png`, fullPage: true });
      await page.fill('[data-testid="job-search"]', "Canva");
      await page.click('[data-testid="job-search-btn"]');
      await page.waitForTimeout(400);
      const searched = (await page.$$('[data-testid="job-card"]')).length;
      await page.check('[data-testid="f-beginner"]');
      await page.waitForTimeout(300);
      const filtered = (await page.$$('[data-testid="job-card"]')).length;
      await page.uncheck('[data-testid="f-beginner"]');
      await page.fill('[data-testid="job-search"]', "");
      await page.click('[data-testid="job-search-btn"]');
      await page.waitForTimeout(300);
      await page.click(`[data-testid="save-${SLUG}"]`);
      await page.click('[data-testid="tab-saved"]');
      await page.waitForTimeout(300);
      const saved = (await page.$$('[data-testid="job-card"]')).length;
      rec("FL-jobs", all >= 15 && searched >= 1 && searched < all && filtered <= searched && saved === 1, `jobs: ${all}; "Canva": ${searched}; + beginner filter: ${filtered}; saved tab: ${saved}`);
    });

    let proposalUrl = "";
    await step("FL-apply", async () => {
      await page.goto(SITE + `/freelance/jobs/${SLUG}`, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="job-detail"]');
      const fit = await text(page, '[data-testid="job-fit"]');
      await page.screenshot({ path: `${SHOTS}/fl-09-job.png`, fullPage: true });
      await page.click('[data-testid="apply-now"]');
      await page.waitForSelector('[data-testid="proposal-strength"]');
      await page.click('[data-testid="send-proposal"]');
      const blocked = !(await page.isVisible('[data-testid="confirm-send"]'));
      await page.fill('[data-testid="bid"]', "55");
      await page.selectOption('[data-testid="timeline"]', "lt1w");
      await page.fill('[data-testid="cover-letter"]', COVER);
      await page.fill('[data-testid="answer-0"]', "Yes. I built a 15-template café feed in Canva in our green and yellow brand style, and a drinks menu board. Both are attached from my portfolio.");
      const attachable = (await page.$$('[data-testid="attach-list"] button')).length;
      await page.click('[data-testid="attach-list"] button >> nth=0');
      await page.waitForTimeout(300);
      const strength = await text(page, '[data-testid="proposal-strength"]');
      const keys = await text(page, '[data-testid="key-points"]');
      await page.screenshot({ path: `${SHOTS}/fl-10-apply.png`, fullPage: true });
      await page.click('[data-testid="send-proposal"]');
      await page.waitForSelector('[data-testid="confirm-send"]');
      await page.click('[data-testid="confirm-send-btn"]');
      await page.waitForURL(/\/freelance\/proposals\/[0-9a-f-]{36}$/);
      proposalUrl = page.url();
      const waiting = await page.isVisible('[data-testid="waiting"]');
      await page.screenshot({ path: `${SHOTS}/fl-11-proposal-waiting.png`, fullPage: true });
      rec("FL-apply", blocked && attachable === 2 && waiting, `fit card: "${fit.slice(0, 50)}"; empty send blocked: ${blocked}; portfolio to attach: ${attachable}; strength: "${strength.slice(0, 40)}"; key points: "${keys.slice(0, 80)}"; waiting for client: ${waiting}`);
    });

    await step("FL-reply", async () => {
      await page.waitForSelector('[data-testid="reply-message"]', { timeout: 75000 });
      const msg = await text(page, '[data-testid="reply-message"]');
      const why = await text(page, '[data-testid="why-outcome"]');
      const status = await text(page, "h1 + p + * , [data-testid='client-reply']");
      await page.screenshot({ path: `${SHOTS}/fl-12-proposal-reply.png`, fullPage: true });
      propUrl = page.url();
      rec("FL-reply", msg.length > 40 && why.length > 40, `client reply: "${msg.slice(0, 140)}"; why: "${why.slice(0, 120)}"; ${status ? "" : ""}`);
    });

    await step("FL-persist", async () => {
      const wait = async (sel, label) => {
        try {
          await page.waitForSelector(sel, { timeout: 30000 });
        } catch {
          const body = (await page.evaluate(() => document.body.innerText).catch(() => "")).replace(/\s+/g, " ").slice(0, 600);
          throw new Error(`${label}: ${sel} not found at ${page.url()}; page shows: ${body}`);
        }
      };
      await page.reload({ waitUntil: "load" });
      await wait('[data-testid="reply-message"]', "proposal after reload");
      await page.goto(SITE + "/freelance", { waitUntil: "load" });
      await wait('[data-testid="recent-proposals"]', "dashboard");
      const gigs = (await page.$$('[data-testid="dash-gigs"] li')).length;
      const saved = (await page.$$('[data-testid="dash-saved"] li')).length;
      const props = (await page.$$('[data-testid="recent-proposals"] li')).length;
      const journey = await text(page, '[data-testid="journey"]');
      await page.screenshot({ path: `${SHOTS}/fl-13-dashboard.png`, fullPage: true });
      await page.goto(SITE + "/freelance/proposals", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="proposal-list"]');
      await page.screenshot({ path: `${SHOTS}/fl-14-proposals.png`, fullPage: true });
      await page.goto(SITE + "/dashboard", { waitUntil: "networkidle" });
      const tile = await page.isVisible('[data-testid="dash-freelance-lab"]');
      rec("FL-persist", gigs === 1 && saved === 1 && props === 1 && tile, `after reload: gigs ${gigs}, saved ${saved}, proposals ${props}; journey "${journey.slice(0, 50)}"; home tile: ${tile}`);
    });

    await step("FL-sathi", async () => {
      await page.goto(SITE + `/freelance/jobs/${SLUG}`, { waitUntil: "networkidle" });
      await page.click('[data-testid="explain-job"]');
      await page.waitForSelector('[data-testid="sathi-panel"]');
      await page.click('[data-testid="sathi-send"]');
      if (EXPECT_MENTOR) {
        await page.waitForSelector('[data-testid="sathi-reply"]', { timeout: 60000 });
        const reply = await text(page, '[data-testid="sathi-reply"]');
        const grounded = /chai junction|bilal|café|cafe|canva|template/i.test(reply);
        await page.screenshot({ path: `${SHOTS}/fl-15-sathi.png`, fullPage: false });
        rec("FL-sathi", reply.length > 80 && grounded, `job-aware reply: ${grounded}; reply: "${reply.slice(0, 900)}"`);
        // AI review of the submitted proposal
        await page.keyboard.press("Escape");
        await page.goto(proposalUrl, { waitUntil: "networkidle" });
        await page.click('[data-testid="get-review"]');
        await page.waitForSelector('[data-testid="sathi-review-text"]', { timeout: 60000 });
        const review = await text(page, '[data-testid="sathi-review-text"]');
        await page.reload({ waitUntil: "networkidle" });
        const kept = await page.isVisible('[data-testid="sathi-review-text"]');
        rec("FL-sathi-review", review.length > 80 && kept, `review saved on the proposal: ${kept}; review: "${review.slice(0, 900)}"`);
      } else {
        await page.waitForSelector('[data-testid="sathi-reply"], [data-testid="sathi-error"]', { timeout: 30000 });
        const err = await text(page, '[data-testid="sathi-error"]');
        await page.screenshot({ path: `${SHOTS}/fl-15-sathi.png`, fullPage: false });
        rec("FL-sathi", /offline|Sathi/i.test(err), `demo mode: Sathi offline message shown: "${err.slice(0, 100)}"`);
      }
    });

    await step("FL-contract", async () => {
      if (!propUrl) return rec("FL-contract", false, "no proposal page");
      await page.goto(propUrl, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="reply-message"]', { timeout: 30000 });
      if (!(await page.$('[data-testid="start-contract"]'))) return rec("FL-contract", true, "client said no this time, so no contract to open (normal outcome)");
      await page.click('[data-testid="start-contract"]');
      await page.waitForSelector('[data-testid="contract-workspace"]', { timeout: 30000 });
      const answer = "For example, last month I designed 12 Instagram posts for a Lahore bakery and engagement rose 30%. My plan: first I'll review your brief and brand colours, then share a draft on day 2 and revise based on your feedback. I'll message you early if anything changes so the deadline is safe.";
      for (const el of await page.$$('[data-testid^="iv-"]')) await el.fill(answer);
      await page.click('[data-testid="submit-interview"]');
      await page.waitForSelector('[data-testid="offer-step"], [data-testid="contract-notes"]', { timeout: 30000 });
      if (!(await page.$('[data-testid="offer-step"]'))) return rec("FL-contract", false, "interview not passed: " + (await text(page, '[data-testid="contract-notes"]')).slice(0, 200));
      let chat = "skipped";
      if (EXPECT_MENTOR) {
        const before = (await page.$$('[data-testid="client-chat"] .bg-slate-100')).length;
        await page.fill('[data-testid="client-chat"] input', "Hi! Which colours and fonts should the posts use?");
        await page.press('[data-testid="client-chat"] input', "Enter");
        await page.waitForFunction((n) => document.querySelectorAll('[data-testid="client-chat"] .bg-slate-100').length > n, before, { timeout: 90000 });
        const bubbles = await page.$$('[data-testid="client-chat"] .bg-slate-100');
        chat = ((await bubbles[bubbles.length - 1].textContent()) ?? "").slice(0, 200);
      }
      await page.click('[data-testid="accept-offer"]');
      for (let round = 0; round < 4; round++) {
        await page.waitForSelector('[data-testid="deliver-step"], [data-testid="revision-step"], [data-testid="completed-step"]', { timeout: 30000 });
        if (await page.$('[data-testid="completed-step"]')) break;
        if (await page.$('[data-testid="revision-step"]')) {
          const req = await text(page, '[data-testid="revision-step"] blockquote');
          const extra = /also do|while you're at it/i.test(req);
          await page.click(extra ? '[data-testid="rev-paid_addon"]' : '[data-testid="rev-do_it"]');
          await page.fill('[data-testid="rev-text"]', extra ? "Thank you! The extra pieces are outside the original scope, so I can send a custom offer for $40." : "Thank you, sure! I'll have it to you by tomorrow.");
          await page.click('[data-testid="send-revision"]');
          await page.waitForSelector('[data-testid="revision-step"]', { state: "detached", timeout: 30000 });
          continue;
        }
        for (const box of await page.$$('[data-testid="deliver-step"] input[type="checkbox"]')) if (!(await box.isChecked())) await box.check();
        const mine = await page.$('[data-testid="attach-work"] input[type="radio"]');
        if (mine) await mine.check();
        else await page.click('[data-testid="deliver-step"] button[aria-pressed]');
        await page.fill('[data-testid="delivery-note"]', "Here is the delivered work, attached as PNG files. To use them, upload to your page in this order. Let me know any changes or feedback.");
        await page.click('[data-testid="send-delivery"]');
        await page.waitForSelector('[data-testid="deliver-step"]', { state: "detached", timeout: 30000 });
      }
      await page.waitForSelector('[data-testid="completed-step"]', { timeout: 30000 });
      const rating = await text(page, '[data-testid="contract-rating"]');
      const earn = await text(page, '[data-testid="earnings-breakdown"]');
      await page.screenshot({ path: `${SHOTS}/fl-16-contract-done.png`, fullPage: true });
      await page.goto(SITE + "/freelance/contracts", { waitUntil: "networkidle" });
      const total = await text(page, '[data-testid="earned-total"]');
      rec("FL-contract", Number(rating) >= 1 && /Rs/.test(earn) && /Rs/.test(total), `rating ${rating}; earnings "${earn.replace(/\s+/g, " ").slice(0, 120)}"; dashboard "${total.replace(/\s+/g, " ")}"; client chat: "${chat}"`);
    });

    rec("FL-js-desktop", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "page errors: none");
    await ctx.close();
  }

  // ------------------------------------------------------------------ phone: key pages fit and work
  {
    const ctx = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await signup(page, "Hamza Ali");
    await step("FL-phone", async () => {
      const out = [];
      await page.goto(SITE + "/freelance", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="journey"]');
      out.push(["dashboard", await fits(page)]);
      await page.goto(SITE + "/freelance/profile", { waitUntil: "networkidle" });
      await page.click('[data-testid="avatar-a5"]');
      await page.click('[data-testid="setup-next"]');
      await page.click('[data-testid="setup-cat-data"]');
      await page.click('[data-testid="setup-sub-excel"]');
      await page.click('[data-testid="setup-next"]');
      await page.fill('[data-testid="setup-title"]', "Excel Dashboards and Data Cleaning for E-commerce");
      await page.click('[data-testid="setup-next"]');
      await page.fill('[data-testid="setup-rate"]', "10");
      await page.selectOption('[data-testid="setup-city"]', "Karachi");
      await page.click('[data-testid="setup-finish"]');
      await page.waitForSelector('[data-testid="profile-view"]');
      out.push(["profile", await fits(page)]);
      await page.screenshot({ path: `${SHOTS}/fl-phone-profile.png`, fullPage: true });
      await page.goto(SITE + "/freelance/jobs", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="job-list"]');
      out.push(["jobs", await fits(page)]);
      await page.screenshot({ path: `${SHOTS}/fl-phone-jobs.png`, fullPage: true });
      await page.click('[data-testid="job-link"] >> nth=0');
      await page.waitForSelector('[data-testid="job-detail"]');
      out.push(["job", await fits(page)]);
      await page.screenshot({ path: `${SHOTS}/fl-phone-job.png`, fullPage: true });
      await page.goto(SITE + "/freelance/gigs/new", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="gig-overview"]');
      out.push(["gig editor", await fits(page)]);
      await page.goto(SITE + "/freelance/jobs/excel-analyst-ecommerce-sales/apply", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="go-profile"], [data-testid="proposal-strength"]');
      out.push(["apply", await fits(page)]);
      const gated = await page.isVisible('[data-testid="go-profile"]');
      rec("FL-phone", out.every(([, ok]) => ok) && gated, `${out.map(([n, ok]) => `${n} fits: ${ok}`).join("; ")}; apply asks to finish profile first: ${gated}`);
    });
    rec("FL-js-phone", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "page errors: none");
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failed) process.exit(1);
