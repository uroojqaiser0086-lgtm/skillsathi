# Marketing Lab: Facebook Ads Manager simulation

Added 9 December 2026 on branch `marketing-lab` (from `phase-1b`). Tested on staging only.
Production is unchanged.

## What it is

The Social Media Management course now has two tabs:

- **Learn:** the existing lessons, quizzes and AI feedback.
- **Practice in Marketing Lab:** realistic simulations. The first one is **Facebook Ads Manager**.

Learners pick a fictional business, then build a campaign at the three Ads Manager levels:
- **Campaign:** name and objective.
- **Ad set:** conversion location, budget and schedule in PKR, audience and placements.
- **Ad:** creative, text, button and link.

Then they review it, launch the simulation, read a results dashboard with an analysis, edit the
campaign and run it again. The **Sathi Marketing Mentor** (AI) is available on every step.

**Safety.** Nothing is ever published:
- There is no connection to Meta or any ad account, and no money is spent.
- Businesses, web addresses (`.example`) and results are fictional.
- Every results screen is labelled as simulated.
- The footer says the simulation is not made by or connected to Meta.

## Where things are

| Part | Files |
|---|---|
| Content (data only) | `content/lab/`: `index.ts` (platform registry), `businesses.ts` (7 businesses), `challenges.ts` (8 challenges), `facebookAds.ts` (objectives, cities, interests, behaviours, placements, buttons) |
| Engine (pure code, same in browser and server) | `src/lib/lab/`: `fbConfig.ts` (defaults, cleaning, validation), `simulate.ts`, `copyCheck.ts`, `analyse.ts`, `runLab.ts`, `mentorContext.ts` |
| Server routes | `src/app/api/lab/runs/route.ts`, `src/app/api/lab/mentor/route.ts`, `src/lib/server/mentor.ts` |
| Screens | `src/app/(app)/learn/[course]/lab/` and `src/components/lab/` (`LabHub`, `CourseTabs`, `MentorPanel`, `fb/AdsManager`, `fb/Steps`, `fb/AdPreview`, `fb/Results`) |
| Database | `supabase/migrations/20261209000001_marketing_lab.sql` (+ rollback) |
| n8n | workflow `SkillSathi - Marketing Mentor (STAGING)` (`Mb1zIqmx6QbsC4ad`), exported to `n8n/8_SkillSathi_Marketing_Mentor_STAGING.json`; prompt in `n8n/src/mentor_prompt.txt` |

**Adding a platform later** (Instagram and others will come in separate briefs):
1. Add its id to `LabPlatformId` in `content/lab/types.ts`.
2. Register it in `content/lab/index.ts` and add its challenges.
3. Add its simulator under `src/components/lab/<platform>/` and allow it in the `[platform]` page.
4. Add its id to the `lab_runs.platform` check.

The Lab home, history, XP and Mentor plumbing are shared.

## How the simulation works

`simulate()` is deterministic: the same campaign always gives the same numbers, on the phone and
on the server. A small seeded variation (±5 to 10%) makes different campaigns feel real. The metrics
are linked:

| Metric | How it's worked out |
|---|---|
| Amount spent | Total budget, or less if the audience is too small to deliver it (at most about 2.5 views per person a day) |
| CPM | Business base CPM × objective × audience narrowness × placement mix (Advantage+ is 7% cheaper) |
| Impressions | Spend ÷ CPM × 1,000 |
| Reach | Audience × (1 − e^(−impressions ÷ audience)), so people saturate |
| Frequency | Impressions ÷ reach. Above 3, fatigue lowers CTR |
| CTR | Objective base × audience fit × creative × copy × button fit × placements × fatigue × learning |
| Link clicks, CPC | Impressions × CTR; spend ÷ clicks |
| Conversions, rate | Clicks × conversion rate (audience, destination, offer in copy, objective, instant form boost) |
| CPA, ROAS | Spend ÷ conversions; revenue ÷ spend (revenue = orders × average order, or leads × lead value) |
| Reach in target market | Reach × share of people in the business's cities, ages and gender |
| Campaign quality | Weighted geometric mean of the 8 factors, curved, 0 to 100 |

The 8 factors, each from 0 to 1:
- **Objective fit:** compared with the business's best objectives.
- **Audience fit:** location precision and coverage, age overlap, gender, interests and behaviours, compared with the business's ideal customer.
- **Creative:** quality × shape fit for the placements.
- **Ad text:** rule checks.
- **Budget and schedule:** daily amount and number of days.
- **Destination:** including a wrong or broken link.
- **Button fit.**
- **Placements.**

All numbers are clearly simulated and are not Meta data.

**Calibration (8 Dec).** A well-built campaign scores about 92 for quality, an untargeted one
about 66 and a poorly matched one about 25. ROAS for a good fashion campaign is about 5, against
about 2 when untargeted. The targets were set so that:
- beginner challenges are met by most sensible setups;
- intermediate ones need good targeting and creative;
- advanced ones need nearly everything right, including creative shape, placements and duration.

## Challenges, XP and progress

| Level | Challenges | XP |
|---|---|---|
| Beginner (always open) | Free practice (any business, 10 XP once per business); Khoya Bakers quality 75+; Smoky Tikka House 120,000 reach in the target market within PKR 15,000; Campus Coders 150 registrations within PKR 12,000 | 25 each |
| Intermediate (after 2 beginner goals) | Lawn & Co. ROAS 4.0 within PKR 50,000; Noor Skin CPA ≤ PKR 600 with 70+ purchases within PKR 60,000 | 40 each |
| Advanced (after 1 intermediate goal) | StepUp Shoes 48+ purchases and ROAS 9.5 within PKR 25,000; ByteHub 240+ leads at ≤ PKR 120 within PKR 30,000 | 60 each |

How XP works:
- A run that meets every goal earns the challenge XP. A run that doesn't earns 5 XP for trying.
- XP per challenge never exceeds the challenge XP. The database adds only the difference, under a per-learner lock, so five launches at once still pay out once.
- Lab XP counts towards total XP, the streak (Pakistan time), the dashboard daily goal and the weekly league.
- Each learner's runs are listed on the Lab home. Any run can be reopened, and its results are recomputed rather than saved again.

## Sathi Marketing Mentor

- **Context.** The app sends one question plus a plain-text context built on the server from the learner's own data:
  - the business brief, the challenge and the current step;
  - every setting, the live audience estimate, errors and ad copy tips;
  - on the results screen, the results recomputed by the server.
  - The last 6 messages go too, so follow-up questions make sense.
- **Prompt (`mentor-v1`).**
  - Guide, don't decide.
  - Quote the learner's own numbers.
  - Explain metrics with their formula.
  - Keep answers to about 150 words.
  - Never call the results real.
  - Stay on topic.
  - Answer in Roman Urdu when the app is set to Roman Urdu.
- **Limits.** Mentor questions count as the roadmap's "tutor" AI feature: Free 30 a month, Premium 300 a month (`tutorPerMonth` in `src/config/plans.ts`). They share the 6-a-minute limit and the daily cap with marking. A failed answer gives the question back and is logged.
- **Logging and history.** Every answer is logged in `ai_evaluation_logs` (feature `tutor`) with prompt version, run id and both costs. The n8n workflow stores no run history.

## Data protection

- `lab_runs` has row-level security: a learner can read only their own runs (admins can read all).
- Learners can't insert runs or call `record_lab_run`; only the server can.
- The server never trusts results sent by the browser. It cleans the campaign (unknown values dropped, numbers clamped, text cut to length), validates it, and simulates it again before saving.

## Tests

- **Unit (`tests/unit/lab.test.ts`, 29 tests):**
  - metrics consistent with each other for all 7 businesses;
  - deterministic results;
  - a good campaign beats a poor one;
  - wrong-city reach doesn't count;
  - narrow audiences cost more;
  - validation at all three levels;
  - input cleaning;
  - copy rules;
  - goals, XP and unlocking;
  - bilingual analysis.
- **Integration (`tests/integration/lab.route.test.ts`, 15 tests, plus a rollback test):**
  - login required;
  - invalid campaigns refused and nothing saved;
  - XP awarded once;
  - 5 XP then the rest;
  - duplicate request ids;
  - 5 launches at once;
  - server-side budget limit;
  - free practice per business;
  - weekly league;
  - learners can't read others' runs, write runs or call the function;
  - Mentor: allowance, failures not charged, logging, results context.
- **Browser (`tests/e2e/regression/ui5-lab.mjs`, desktop and phone):**
  - tabs, Lab home and locks;
  - every Ads Manager step;
  - launch blocked while there are errors;
  - launch and all 11 metrics;
  - goal and XP;
  - edit and re-run with comparison;
  - the Mentor (real AI on staging);
  - history;
  - no page errors;
  - pages fit the phone screen.

## Staging configuration (8 to 9 Dec)

| Where | Change |
|---|---|
| Supabase staging | Migration `marketing_lab` applied |
| n8n | New workflow `Mb1zIqmx6QbsC4ad` (webhook `skillsathi-mentor-staging`, SkillSathi staging key, Course model, no run history), published |
| Vercel, Preview `staging` | `N8N_MENTOR_URL` = staging Mentor webhook (plain value, not secret) |

## Before production (needs approval)

1. Apply the migration to the production database.
2. Make a production copy of the Mentor workflow with the production key, and set `N8N_MENTOR_URL` for Production in Vercel.
3. Merge into `main`.

## Staging test result (9 Dec 2026)

Preview run [48333510077](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48333510077) on the `staging` branch (staging database and staging n8n) passed every check:
the Lab hub, the four campaign steps, results, re-run comparison, Mentor and history, on desktop and on a phone, with no page errors.
The Mentor gave real, context-aware replies: it used the learner's own numbers (CTR 1.35%, 8,057 people reached in Karachi),
pointed to the "Pakistan (all)" location as the cause, and asked the learner which change to try first instead of making it for them.
All earlier checks (sign-up, AI marking, limits, security, Mistake Gym, league, password reset) passed in the same run.

## Marketing Studio (Batch 3, 11 Dec 2026)

`/marketing-studio` adds 9 lessons (persona, SMART goals, content calendar, captions, inbox replies, crisis, A/B test, funnel, fatigue and ROAS), challenges A-E and a capstone campaign report, all on fictional Pakistani businesses with seeded numbers. Written answers are marked by explicit rules and a word range (answers outside it lose 30%), so length never helps. Sathi (n8n `SkillSathi - Activity Mentor (STAGING)`) explains and hints but never marks. The Facebook Ads simulator stays as it was. Needs the staging migration `20261211000002_labs_phase3.sql` (adds the `marketing`, `freelance` and `cross` labs to the practice tables).
