# Freelancing Lab (phase 1): Fiverr and Upwork simulation

Requested 10 December 2026. Phase 1 builds 4 of the 12 planned Freelancing Lab features as one
connected workspace. Everything is fictional and simulated: no real Fiverr or Upwork accounts,
clients, listings or payments. Built and tested on the `staging` branch and staging services only.

## Where it lives

- **Learners:** `/freelance`. You get there from the Freelancing Basics course ("Practice in Freelancing Lab" tab) or from the "Freelancing Lab" card on the SkillSathi home page.
- **Layout:** the Lab has its own full-width workspace, without the SkillSathi sidebar, so it feels like a marketplace.
  - The top bar holds Find work, My gigs, Proposals, Profile, job search, Ask Sathi, XP and the account menu.
  - A yellow strip on every page says the Lab is a practice simulation.

| Page | Path |
|---|---|
| Dashboard (journey, numbers, recent proposals, recommended jobs, gigs, saved jobs, coming next) | `/freelance` |
| Profile (first-time setup, then the profile with edit buttons per section) | `/freelance/profile` |
| My gigs (active, paused, drafts) | `/freelance/gigs` |
| Gig editor (5 steps) | `/freelance/gigs/new`, `/freelance/gigs/[id]/edit` |
| Gig page as buyers see it | `/freelance/gigs/[id]` |
| Job board (search, filters, best matches, most recent, saved) | `/freelance/jobs` |
| Job page | `/freelance/jobs/[slug]` |
| Submit a proposal | `/freelance/jobs/[slug]/apply` |
| My proposals and one proposal | `/freelance/proposals`, `/freelance/proposals/[id]` |

## The four features

1. **Freelancer profile builder.**
   - **Setup:** a first-time wizard covers name and avatar, niche, title, experience, USD rate and city.
   - **Profile page:** laid out like a real freelancer profile. Every section opens an editor:
     - overview
     - skills (suggested from the niche, or type your own)
     - languages
     - portfolio projects with sample images
     - education
     - certificates
   - **Completeness:** an 11-part score out of 100.
   - **Sathi's checks:** rules only, instant and free. They flag vague words, generic titles, a missing niche, too few skills, no proof or call to action, rates outside the usual range, thin portfolio descriptions, and more.
   - **XP:** 30 XP once the profile reaches 80%.
2. **Fiverr gig simulator.**
   - **Steps:** Overview, Pricing, Gallery, FAQ & Requirements, Publish.
     - **Overview:** "I will" title, category and subcategory, up to 5 tags, description.
     - **Pricing:** Basic, Standard and Premium in a Fiverr-style table, with name, description, delivery, revisions, deliverables and price.
     - **Gallery:** 3 images, with a preview of the search card.
   - **Blocking errors:** these stop you continuing or publishing. They include prices that don't go up from package to package, and contact details in the description.
   - **Tips:** price guidance by subcategory, package gaps, identical packages, unlimited revisions, image relevance and FAQ quality.
   - **Publish:** shows the full gig page as a preview; publishing is simulated. Published gigs appear on the dashboard and in My gigs.
   - **XP:** 25 XP per gig, for up to 3 gigs.
3. **Upwork job marketplace.**
   - **Jobs:** 18 fictional, detailed job posts from Pakistani and international clients.
     - Each covers the description, deliverables, nice-to-haves, screening questions, budget, duration, level and proposals count.
     - Each has a full client profile: rating, spend, hire rate, location and background.
     - They range from beginner-friendly to advanced and cover 7 categories.
   - **Finding work:** search, filters, Best matches ranked by fit with the learner's profile, Most recent, and Saved jobs.
   - **Job page:** a "Your fit" card.
4. **Upwork proposal simulator.**
   - **Form:** bid with a simulated 10% fee and the PKR equivalent, timeline, cover letter, screening answers, and portfolio projects attached from the profile.
   - **Proposal strength:** a live score on 7 weighted criteria against the actual job post: relevance, requirements, personalisation, tone, clarity, experience/portfolio, and pricing/timeline.
     - It includes a checklist of what this client asked for and a "fix first" note.
   - **Sending:** after a confirmation, the server rescores the proposal and decides a simulated outcome: interested, more info, shortlisted or not selected.
     - The client's reply appears after 20 to 60 seconds, with "Why it went this way" reasons.
     - One live proposal per job; you can withdraw and apply again.
   - **XP:** 10 XP for the first proposal per job, plus 5 if it scores 50 or more, or 10 if it scores 70 or more.

## How the outcome works (simulated)

- **Fit** combines four things:
  - proposal score (60%)
  - profile quality (15%)
  - experience match with the job (15%)
  - portfolio relevance (10%)
- **Chance of a positive reply** = fit² × competition × price factor, between 2% and 75%. Competition goes from 0.85 for fewer than 5 proposals to 0.38 for 50 or more.
- **Repeatable:** a seeded random draw makes the same proposal always get the same outcome.
- **Calibration** (lawn-brand job, about 32 competitors):

  | Proposal | Positive replies | Rejected |
  |---|---|---|
  | Strong | about 48% | about 35% |
  | Generic | about 30% | about 50% |
  | Weak | about 1.5% | about 85% |

  Not every good proposal wins.

## Sathi in the Lab

- **On every page:** the "Ask Sathi" panel knows the page and sends the learner's own work with each question:
  - saved profile, or unsaved edits on the profile page
  - the gig being edited
  - the job
  - the proposal draft
- **Rule results go too:** scores and missing points, so answers are specific.
- **Proposal review:** "Get Sathi's review" on a submitted proposal gives structured AI feedback (what works, what the client still needed, one change) and saves it on the proposal.
- **Outcome stays hidden:** Sathi is never told the outcome before the reply is shown.
- **AI allowance:** Sathi uses the same monthly allowance as the Marketing Mentor (feature `tutor`: 30 a month on Free, 300 on Premium), with the same rate limits and refunds on failure.
- **Workflow:** `SkillSathi - Freelancing Mentor (STAGING)` (`GNPDwC4rh3i5HdpO`).
  - prompt `fl-mentor-v1`, course model, temperature 0.4, 700 tokens
  - header key, no run history
  - Source: `n8n/src/fl_mentor_*` and `fl_mentor_workflow.sdk.ts`
- **App setting:** `N8N_FREELANCE_MENTOR_URL`.

## Data (migration `20261210000001_freelancing_lab.sql`, staging only)

- **Tables:** `freelance_profiles`, `freelance_gigs`, `freelance_saved_jobs`, `freelance_proposals`, `freelance_messages` (client replies now, chat threads later), `freelance_xp` (each milestone once).
- **Access:** learners can only read their own rows (RLS). All writes go through `/api/freelance/*` using the service role, which cleans, size-limits, rescores and awards XP.
- **Functions (server only):** `award_freelance_xp`, `record_freelance_proposal`.
- **League:** the weekly league counts Freelancing Lab XP.
- **Rollback:** `supabase/rollback/20261210000001_freelancing_lab.down.sql`.

## Ready for the next 8 features

- **Proposals:** have ids and a message table, ready for client conversations, interviews and negotiation.
- **Gigs:** can receive enquiries through `freelance_messages.gig_id`.
- **Profile:** has a "Work history" area for completed projects, earnings and reviews.
- **Dashboard:** lists the eight coming activities.

## Tests

- **Unit:** `tests/unit/freelance.test.ts`, 17 tests. Covers content, profile, gig and proposal checks, outcome calibration and Sathi context.
- **Integration:** `tests/integration/freelance.route.test.ts`, 23 tests on the local stack. Covers:
  - persistence and cleaning
  - XP paid once per milestone (3 gigs max)
  - another learner's gig can't be touched, even with its id
  - one live proposal per job; withdraw
  - league, and Sathi context and review
  - quota refunded on AI failure

  The rollback test has a Freelancing Lab block.
- **Browser:** `tests/e2e/regression/ui6-freelance.mjs`.
  - **Desktop:** full journey from the course tab, through profile, portfolio, gig and job search, to proposal, client reply, reload and Sathi.
  - **Phone:** the key pages fit the screen, and apply is gated until the profile is complete.
  - Passed 11 of 11 locally in demo mode. On staging it runs with the real Sathi (`EXPECT_MENTOR=1`) in the Preview tests workflow.

## Not in phase 1

- Real image upload: the app has no file storage yet, so sample images stand in.
- Replying to clients.
- Orders.
- The other 8 features.

## Phase 2 (Batch 3, 11 Dec 2026)

- **Contracts.** A positive client reply opens a contract: interview (4 questions, rule-scored, 50% to be hired), the client's offer (accept, up to two counter-offers judged on reason and tone, or keep your rate by dropping a deliverable; the client has a hidden maximum), work and delivery (scope checklist, sample, delivery note), one revision (in-scope or out-of-scope; the right call is "do it" or "paid add-on"), then payment and a review. Rating, review text and earnings are calculated on the server from these decisions.
- **Client chat.** A separate AI persona (n8n `SkillSathi - Freelance Client (STAGING)`) answers questions in character. It cannot change prices, ratings or payment. 12 messages per contract; counts against the monthly AI allowance. Not available in demo mode.
- **Earnings.** USD and PKR with a labelled simulated 10% platform fee, $2 withdrawal fee and Rs 280 per USD.
- **Safety.** Six fictional scam listings sit among real-looking jobs. Report gives XP once when right; applying is refused with the warning signs.
- **Readiness report** at `/freelance/readiness`.
- **Practice drills** F1-F4 at `/freelance-practice`.
- Needs the staging migration `20261211000002_labs_phase3.sql` (tables `freelance_contracts`, `freelance_safety`, new XP kinds).
