# SkillSathi requirement tracker

Updated: 8 December 2026. Phase 1A preview tests **run and passed**: 39 of 39 checks on the `phase-1a` preview against staging (GitHub Actions run [48018274469](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48018274469), commit `a464853`). Earlier run 48016330599 passed every check it reached; it stopped at T14 for a missing setting, fixed in `a464853`. Earlier: 6 December 2026, Phase 1A finalisation. Branch `phase-1a` pushed to GitHub (head `d0f5f41`), CI green, preview deployed on a staging database. Not merged; production unchanged.
Source of requirements: `docs/phase-0b-gap-audit-and-roadmap.md` (v2.1).

Status key (correction I14: compiling is not completion):
- **Tested**: built, and its acceptance tests were actually run and passed.
- **Implemented**: built, but some acceptance tests are still outstanding (reason given).
- **Partial**: some of the requirement is built and tested; the rest is listed.
- **Blocked**: needs something from outside (named).
- **Outstanding**: not started yet; the phase is shown.
- **Preserved**: already working, deliberately left unchanged and covered by regression tests.

Where tests ran: **U** = unit tests (`npm test`), **I** = integration tests on the local stack (`npm run test:integration`), **CI** = the same suites on GitHub Actions with Postgres 17, **S** = staging Supabase (Postgres 17), **P** = deployed Vercel preview (production build), **B** = browser test on the local stack (`tests/e2e/local-smoke.ts`), **N** = n8n run against the real course model.

## A. Authentication, security and reliability

| ID | Requirement | Status | Evidence |
|---|---|---|---|
| A1 | Email verification complete and verified | **Blocked** (your approval and SMTP password) | Read-only check 8 Dec: all 13 production sign-ups in 30 days were confirmed instantly, so "Confirm email" is **off on production**. App side ready. Steps and templates: `docs/phase-1b-report.md` |
| A2 | Forgot password and reset | **Tested** (U, P); real-inbox check M2 pending | Preview run [48025332144](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48025332144): link on log-in, page fits a phone, neutral message, wrong code refused with the new-password step kept hidden. | Code-based reset at `/reset-password`, link on log-in, neutral message, other devices logged out. `docs/phase-1b-report.md` |
| A3 | Resend verification, error handling | Outstanding (1B, test only) | Code exists; real-inbox check M1 waits for email sending (A1) |
| A4 | Atomic AI quota | **Tested** (I, CI, S, B, P) | 10 simultaneous reservations with 1 answer left: exactly 1 reserved. 5 simultaneous answers through `/api/grade`: exactly 1 marked, 4 refused, usage 20/20. **Preview (P):** learner at 19 of 20, 5 answers at once: exactly 1 marked, 4 refused `limit_reached`; then T17 refused at 20 of 20 |
| A5 | Burst rate limiting | **Tested** (I, CI, S, B, P) | 7th request in a minute refused with a wait time; 10 at once with a limit of 6 lets exactly 6 through; failed requests count; bilingual message shown in the browser. **Preview (P):** 6 marked, 7th refused `rate_limited` with a wait time. Duplicate request id sent twice at once: marked once, resend refused `duplicate` |
| A6 | Correct model and cost logging | **Tested** (U, I, B, P) | Model `qwen36-35b-a3b`; `actual_cost` = 0 (course-provided) and `commercial_cost_est` > 0 stored per call; admin shows both. **Preview (P):** all 75 AI answers in the two runs logged with `commercial_cost_est` |
| A7 | Security headers | **Tested** (P) | All 7 headers on the production build; CSP limited to the staging Supabase project on the preview. Real-browser check 18/18 (4 pages × 3 widths, plus language tag and console). The first preview found the Vercel review toolbar blocked by CSP; allowed on previews only (`11b939c`) |
| A8 | T22: n8n failure handling | **Tested** (I, CI) | HTTP 500, plain text, wrong shape, timeout and unreachable: friendly bilingual message, no quota, no XP, no submission, reservation released, failure logged. Run on the local stack, not the live workflow (I7) |
| A9 | Privacy policy and terms | Outstanding (1B) | |
| A10 | Remaining security issues | **Partial** | Done: headers (P), FK indexes (I, S), AI guard functions not callable by learners or visitors (I, S), failure logs scrubbed of keys, tokens, emails and answers (I). Left: open test upgrade (1B), leaked-password protection (manual, 1B), **n8n run history stores the plain API key and learner answers** (found in finalisation; needs your decision) |
| A11 | Admin-issued Premium demo codes | Outstanding (1B) | |

## B. Visual design and user experience
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| B1 to B7 | Colours, themes, responsive checks, mascots, illustrations, navigation, motion | Outstanding (2, 3) | |
| (A-list note) | `<html lang>` follows the language | **Tested** (B) | Phase 0 said it was always "en"; the browser test shows `ur-Latn` for Roman Urdu and `en` for English (set after load). Phase 0 finding corrected |

## C. Learning tools
| ID | Requirement | Status |
|---|---|---|
| C1 to C10 | Notebook, bookmarks, saved area, section links, flashcards, offline | Outstanding (3, 4) |

## D. Personalised learning
| ID | Requirement | Status |
|---|---|---|
| D1 to D7 | Skill check, skill bars, weekly targets, missions, history, suggestions, dashboard | Outstanding (3, 6) |

## E. Gamification
| ID | Requirement | Status |
|---|---|---|
| E1 to E5, E8 | Avatars, items, events, badges, server-side rewards | Outstanding (6) |
| E6 | Keep XP, streaks, leagues | **Preserved** (I) | `record_submission` keeps the same XP and streak rules; regression test confirms XP is not double-awarded |
| E7 | Keep certificates | Preserved | Not touched in 1A |

## F. Advanced AI
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| F1 to F6 | Tutor, hints, grounding, generated questions, validation, coach | Outstanding (5, 6) | |
| F7 | Keep hybrid grading | **Preserved** (U, N) | grade-v3.1 gives identical verdicts and feedback to live grade-v3 for 48 answers × 7 AI replies (336 comparisons, U). Real model: see F9 |
| F8 | Admin review extended where needed | **Tested** (I, B) | Admin verdict and note stored on resolve; learners cannot write them; invalid verdicts rejected |
| F9 | Quality monitoring, prompt versions, evidence | **Partial** | Evidence logging tested (U, I, B, N: 48/48 staging replies carried `grade-v3.1` evidence). **End-to-end on the preview (P):** 75 of 75 AI answers stored with prompt version `grade-v3.1`, n8n execution id and cost estimate; T23 test set 23/24 (95.83%). Live workflow still on grade-v3 until approval. Quality screens: Phase 5 |
| F10 | 100+ independently labelled answers, held-out set | **Blocked** (people) | Needs two team members to label; answer bank planned for the end of 1A, see Phase 1A report |
| F11 | Bilingual, ambiguous, injection, malformed, tutor-quality evaluation | **Partial** | Malformed replies tested (U, I). Others: Phase 5 |
| F12 | Limits and cost controls on every AI feature | **Partial** (I) | Shared guard built and tested (monthly per feature, burst, daily cap, in-flight counting). New features plug into it in Phase 5 |

## G. Practical learning
| ID | Requirement | Status |
|---|---|---|
| G1 to G8 | Excel simulator, simulations, challenges, final projects | Outstanding (3, 7), except the Social Media part of G3/G4 below |
| G3/G4 (part) | Social media practice: **Marketing Lab, Facebook Ads Manager simulation** (added 9 Dec by request, ahead of Phase 7) | **Tested** (U, I, B, P): staging preview run [48333510077](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48333510077), all Lab checks passed on desktop and phone. Details: `docs/marketing-lab.md` |
| G9 | Keep certificates and completion rules | Preserved |

## H. Automation and production readiness
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| H1 to H5 | Reminders, settings, learner reports, welcome email | Outstanding (8); email part Blocked (credential) | In-app part does not need email (I10) |
| H6 | Admin AI quality, usage, cost, latency | **Partial** (B) | Actual and commercial cost shown and tested. Quality and latency screens: Phase 5 |
| H7 | Unit tests and CI | **Tested** (CI) | GitHub Actions on `phase-1a`: type check, 42/42 unit, 45/45 integration on Postgres 17.12. Green on `fc217c0` and `d0f5f41` |
| H8 | Regression and end-to-end tests | **Tested** (B, P) | Local browser smoke 13/13; preview public-page browser check 18/18. The T01 to T30 scripts in `tests/e2e/regression/` now run on GitHub Actions (`.github/workflows/preview-tests.yml`, staging only, no secrets) against the `phase-1a` preview: **every check passed** in run [48018274469](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48018274469) (T01 to T10, T12 to T14, T17, T18, T20, T21, T23, T24, the JS-error check and the course, lesson and feature pages). Started by a commit message containing `[preview-tests]` |
| H9, H10 | Usability testing, cost analysis | Outstanding (2, 8) | |
| H11 | Documentation | Partial | `docs/` updated each phase |

## N. Additional requirements (approved 8 Dec 2026, roadmap Part J)

| ID | Requirement | Phase | Status | Evidence |
|---|---|---|---|---|
| N1 | Admin user management: search, detail, plan, demo codes, suspend/reactivate, review queue, audit log, admin-only API | 1B | Outstanding | Admin page lists users only; no search, detail, suspension or audit |
| N2 | Unique usernames, live availability check, 3 to 5 suggestions, safe step for existing users | 1B | Outstanding | No username field exists |
| N3 | Course selection in onboarding, from the database, editable later | 1B | Outstanding | Onboarding has no course step |
| N4 | Comfort level per selected course, no rewards from it | 1B | Outstanding | Only one global `skill_level` exists |
| N5 | Overview plus per-course dashboard tabs | 6 | Outstanding | Dashboard has a single view |
| N6 | Incorrect verdict in Roman Urdu reads "Jawab durust nahi!" | 1B | **Done** (U, P: run [48025332144](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48025332144)) | `i18n.ts` `incorrect.ur` changed; unit test and browser test `ui4.mjs` |
| N7 | Seven themes plus System, picker with preview, saved per user | 2 | Outstanding | No theme system yet |
| N8 | Sathi plus 4 course variants with 5 poses (Phase 2); personal mascot editor that replaces the avatar builder (Phase 6) | 2, 6 | Outstanding | Only `Logo.tsx` and course icons |

## L. Marketing Lab (requested 9 Dec 2026; Facebook Ads Manager only)
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| L1 | Learn / Practice in Marketing Lab tabs in Social Media Management | **Tested** (B, P) | `CourseTabs`, ui5 |
| L2 | Choose a fictional business with background, products, PKR prices, audience, objective | **Tested** (U, B, P) | 7 businesses in `content/lab/businesses.ts` |
| L3 | Campaign level: name, objective (Awareness, Traffic, Engagement, Leads, Sales) with explanations; campaign vs ad set vs ad explained | **Tested** (B, P) | `Steps.tsx` |
| L4 | Audience: Pakistani cities, age, gender, interests, behaviours, languages; live size meter and effect on results | **Tested** (U, B, P) | `audienceSize`, `audienceFit`, `marketReach` |
| L5 | Daily or lifetime budget in PKR, start and end dates, duration, guidance | **Tested** (U, B, P) | `validateConfig`, `budgetFit` |
| L6 | Placements: Facebook and Instagram Feed, Stories, Reels (Advantage+ or manual) | **Tested** (U, B, P) | `placementShares`, `byPlacement` |
| L7 | Ad: name, primary text, headline, description, button, link, creatives; copy feedback | **Tested** (U, B, P) | `CreativeArt`, `checkCopy`, Mentor review |
| L8 | Review screen and Launch Simulation; never publishes or spends | **Tested** (I, B, P) | `ReviewStep`, server route never calls any ad platform |
| L9 | Dashboard: spent, reach, impressions, frequency, clicks, CTR, CPC, conversions, conversion rate, CPA, ROAS; linked, scenario-based, labelled simulated | **Tested** (U, B, P) | `simulate.ts`, 29 unit tests |
| L10 | Analysis (worked, didn't, audience, budget, ad, next) and edit-and-re-run with comparison | **Tested** (U, B, P) | `analyse.ts`, ui5 re-run check |
| L11 | Sathi Marketing Mentor, context-aware, on every step, guides not decides, Roman Urdu support, n8n + course model | **Tested** (I, P): real replies on staging, run [48333510077](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48333510077) | `mentorContext.ts`, workflow `Mb1zIqmx6QbsC4ad` |
| L12 | XP, streak, daily goal, league, levels (beginner to advanced), challenges, history | **Tested** (U, I, B, P) | `record_lab_run`, `challengeUnlocked`, Lab history |
| L13 | Modular for future platforms; desktop and mobile | **Tested** (B, P) | platform registry; ui5 desktop + phone |

## FL. Freelancing Lab, phase 1 (requested 10 Dec 2026; 4 of 12 features)
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| FL1 | Professional, Fiverr/Upwork-inspired design, SkillSathi-branded; own workspace and top navigation; desktop first, responsive | Built (B) | `/freelance/*`, `FreelanceShell`, design kit `components/freelance/ui.tsx`; ui6 desktop + phone |
| FL2 | Profile builder: avatar, title, niche, overview, skills, languages, experience, USD rate, city, portfolio with sample images, education, certificates; edit; preview; completeness; Sathi checks | Built (U, I, B) | `profile/*`, `profileCheck.ts`, route `api/freelance/profile` |
| FL3 | Fiverr gig simulator: overview, 3 packages, gallery, FAQs + requirements, preview, publish; saved and shown on the dashboard; Sathi feedback | Built (U, I, B) | `gigs/*`, `gigCheck.ts`, route `api/freelance/gigs` |
| FL4 | Upwork job marketplace: 18 fictional jobs with full client details; search; filters (category, skills match, budget, level, type, location, beginner); job pages; save and saved list | Built (U, I, B) | `content/freelance/jobs.ts`, `jobs/*`, route `api/freelance/saved` |
| FL5 | Proposal simulator: bid and fee, timeline, cover letter, screening answers, portfolio from profile; scoring on 7 criteria against the job; mixed simulated outcomes; history and status | Built (U, I, B) | `proposalCheck.ts`, `outcome.ts`, `record_freelance_proposal`, `proposals/*` |
| FL6 | One connected ecosystem (profile and portfolio reused in proposals; gigs, saved jobs, proposals on the dashboard; journey) | Built (B) | `FreelanceProvider`, dashboard journey, ui6 FL-persist |
| FL7 | Sathi in the Lab: page-aware, sees the learner's actual work, English and Roman Urdu, AI review of submitted proposals | Built (I); real AI run pending on staging | `mentorContext.ts`, route `api/freelance/mentor`, workflow `GNPDwC4rh3i5HdpO` |
| FL8 | Ready for the 8 later features (client chat, interviews, negotiation, workspace, delivery, earnings, reviews, challenges) | Built | `freelance_messages`, ids shared across tables, "Coming next" panel |
| FL9 | XP, streak, daily goal and league through the existing system; each milestone pays once | Built (I, U) | `freelance_xp`, `award_freelance_xp`, league union, home daily goal |
| FL10 | Everything fictional; nothing posted or paid; staging only | Built | simulation strip on every page; staging DB, n8n and Vercel only |

## XL. Excel Analytics Lab (Batch 1 of the advanced expansion, requested 10 Dec 2026)
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| XL1 | Spreadsheet: editable cells, headers, formula bar, name box, range selection, sheets, undo/redo, copy/paste (formulas shift; paste values), fill handle, formatting (Rs, $, %, date), sort, filter, conditional formatting, find and replace, remove duplicates, insert/delete rows, highlighted task cells, autosave, reset | Built (B) | `components/excel/Spreadsheet.tsx`, `useWorkbook.ts`, `Dialogs.tsx`; ui7 |
| XL2 | Safe, real formula engine (no eval): about 80 functions incl. SUMIFS, XLOOKUP, IFERROR, text and date; cross-sheet refs; circular-reference detection | Built (U) | `lib/excel/engine.ts`, `tests/unit/excelEngine.test.ts` |
| XL3 | Upload .xlsx/.csv, download .xlsx/.csv | Built | `components/excel/xlsxIO.ts` (exceljs, MIT); charts not written into .xlsx |
| XL4 | Charts (column, bar, line, pie) and PivotTable summary (labelled educational equivalent writing live SUMIFS) | Built (U, B) | `ChartView.tsx`, `tools.ts pivotCells` |
| XL5 | Curriculum in 3 levels: B1–B5, I1–I5, A1–A3 with labels, prerequisites, time, objectives, progress | Built (U) | `content/excel-lab/*`, `ExcelLabHub.tsx` |
| XL6 | Seeded datasets for fictional Pakistani businesses with injected problems; new dataset per attempt; reproducible answer keys | Built (U) | `lib/excel/datasets.ts` |
| XL7 | Challenges A–E and 10-step capstone with rubric, improve and resubmit, download | Built (U) | `challenges.ts`, `capstone.ts`, `ExerciseWorkspace.tsx` |
| XL8 | Deterministic checking; hardcoded numbers rejected (perturbation test); server re-grades | Built (U, B) | `lib/excel/checks.ts`, route `api/excel/submit` |
| XL9 | Sathi Excel Mentor: sees task, formulas, last check and past mistakes; progressive hints; insight review | Built; real AI run pending | `mentorContext.ts`, route `api/excel/mentor`, workflow `l0fBZzP9gGt15GVG` |
| XL10 | XP once per exercise, streak, daily goal, league | Built (migration `practice_labs` applied on staging) | `record_practice_attempt`, league union, home daily goal |

## DS. Design Studio (Batch 2: Canva practice)
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| DS1 | Original editor: text, drag, resize, rotate, shapes, graphics, photos (samples + upload), colours, fonts, layers, lock/hide, undo/redo, snapping guides, align, page sizes and resize, multi-page, autosave, PNG and PDF export | Built (B) | `components/design/Editor.tsx`, `useDesign.ts`, `exportDesign.ts`; ui8 |
| DS2 | Curriculum in 3 levels (D1–D9) with labels, prerequisites, time, objectives, progress | Built (U) | `content/design-lab/lessons.ts`, `DesignHub.tsx` |
| DS3 | What's Wrong With This Design (spot + fix, random flaws per brief) | Built (U, B) | `W1`, `layouts.ts` flaws |
| DS4 | Daily rotating brief, same for everyone, changes at midnight PKT, reproducible, XP once a day; server only accepts today's (or yesterday's) | Built (U) | `dailyExercise`, `lib/design/server.ts` |
| DS5 | Challenges A–E (fix, brand on a budget, speed brief with timer, accessibility, client revisions) | Built (U) | `challenges.ts` |
| DS6 | Hybrid assessment: deterministic checks (contrast WCAG, size, margins, alignment, hierarchy, fonts, colours, overlap, clutter, content, brand) + AI critique | Built (U) | `lib/design/checks.ts`, route `api/design/submit` |
| DS7 | Vision investigated honestly: model confirmed to read images by a test; page JPEG sent only when `DESIGN_MENTOR_VISION=1`; each reply says whether Sathi saw an image or a description | Built | workflow `xOX8PXydUyk0vOS6`, route `api/design/mentor` |
| DS8 | Capstone branding package (logo, post, story, business card) with rubric, rationale, resubmit, PDF export | Built (U) | `CAP` in `challenges.ts` |
| DS9 | XP, streak, daily goal, league through practice tables; course tab and home card | Built | `practice_xp` (lab canva), Dashboard, CourseTabs |

## Batch 3: Marketing Studio and Freelancing Lab completion (11 Dec 2026, staging only)

| ID | Requirement | Status | Where |
|---|---|---|---|
| MS1 | Organic planning: persona, SMART goals, content calendar, captions (M1-M4) | Built (U) | `content/marketing-studio/strategy.ts` |
| MS2 | Community management: inbox replies, crisis simulation (M5-M6) | Built (U) | `content/marketing-studio/community.ts` |
| MS3 | Deeper ads: A/B tests, funnels, fatigue/ROAS, retargeting, budget (M7-M9) | Built (U) | `content/marketing-studio/ads.ts` |
| MS4 | Challenges A-E and capstone campaign report | Built (U) | `content/marketing-studio/challenges.ts` |
| MS5 | Rule-based marking, length never rewarded (×0.7 outside word range), seeded variants re-graded on the server | Built (U) | `src/lib/activity/grade.ts`, `/api/activity/submit` |
| MS6 | Sathi for activities (hints, review) via n8n, counts against the monthly allowance | **Tested** (P): real reply on staging, run [48631569642](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48631569642) | workflow `CafsNFLbcWeDrdlS`, `/api/activity/mentor` |
| FL11 | Contract flow: interview → offer/negotiation → work and delivery → revision → payment → review | Built (U) | `src/lib/freelance/contract.ts`, `/api/freelance/contracts`, `/freelance/contracts/[id]` |
| FL12 | AI client persona separate from the mentor; never sets price, rating or payment | **Tested** (P) run [48637175681](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48637175681) | workflow `3LDeETa6MmoSp4jx`, `/api/freelance/client-chat` |
| FL13 | Earnings dashboard in USD and PKR with labelled simulated fees and rate | Built | `/freelance/contracts` |
| FL14 | Rating and review derived from decisions (interview, negotiation, delivery, revision) | Built (U) | `complete()` in `contract.ts` |
| FL15 | Safety: 6 suspicious listings in the job board, Report button, applying is blocked with the lesson | **Tested** (L, P) run [48631569642](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48631569642) | `content/freelance/scams.ts`, `/api/freelance/safety` |
| FL16 | Capstone readiness report from real Lab activity | Built | `src/lib/freelance/readiness.ts`, `/freelance/readiness` |
| FL17 | Freelancing practice drills F1-F4 (pricing and fees, safety, vague brief, scope creep) | Built (U) | `content/freelance/activities.ts`, `/freelance-practice` |
| FL18 | XP once per milestone (interview, contract complete, five-star, safety spot); not farmable | Built; migration `20261211000002` applied to staging 11 Dec | `award_freelance_xp` kinds |

## Batch 4: cross-course work (12 Dec 2026, staging only)

| ID | Requirement | Status | Where |
|---|---|---|---|
| CX1 | "Build a Business": one business per learner across Canva, Excel, Social media and Freelancing steps, plus a one-page plan capstone | Built (U, L) | `content/cross/index.ts`, `src/lib/activity/instance.ts`, `/projects` |
| CX2 | Weekly challenges: rotating pool, bonus XP once per week, only this or last week can be submitted | Built (U, L) | `content/activities/index.ts` (`wk-N`), `/weekly`, home card |
| CX3 | Structured feedback with revise-and-resubmit comparison; length never rewarded | Built (U) | activity grader, `previousPercent` in submit; padding test in `tests/unit/batch4.test.ts` |
| CX4 | My Portfolio, private by default, public link `/p/<slug>`, hide items | **Tested** (L, P): public page on staging, run [48631569642](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48631569642) | `/portfolio`, `/api/portfolio`, `src/app/p/[slug]` |
| CX5 | Competency report per skill from best attempts | Built (U) | `src/lib/portfolio/report.ts` |
| CX6 | Capstone achievements incl. "Advanced capstone: all-rounder" | Built (U) | `achievements()` |
| CX7 | Courses shown as Beginner, Intermediate and Advanced levels with real progress | Built (L) | `src/components/CourseLevels.tsx` on each course page |
| CX8 | Admin: genuine lab metrics (attempts, learners, pass rate, capstones, hardest exercises, contracts, safety, public portfolios) | Built, not yet seen with staging data | `src/components/admin/LabMetrics.tsx` |
| CX9 | Paid services investigation with verified prices and sources | Done | `docs/paid-services.md` |

## Gap fixes (12 Dec 2026, staging only)

| ID | Requirement | Status | Where |
|---|---|---|---|
| GF1 | Lab work in History (all attempts, improvement) and Mistake Gym (not-yet-passed tasks, repeated mistakes, retry) | **Tested** (L, P) run [48637175681](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48637175681) | `src/components/labs/LabSections.tsx`, `src/services/labHistory.ts` |
| GF2 | Daily challenges for Excel, Marketing and Freelancing (XP once per day, today/yesterday only) | **Tested** (L, P) run [48637175681](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48637175681) | `xl-daily-N`, `mk-daily-N`, `fl-daily-N`; `/excel-lab/daily`, `/daily/[lab]` |
| GF3 | Freelance delivery can attach the learner's own lab work (verified on the server); revision rounds up to the contract's limit | **Tested** (L, P): full contract with real AI client on staging, run [48637175681](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48637175681) |`contract.ts`, `ContractWorkspace.tsx`; e2e `FL-contract` |
| GF4 | Freelancing drills F5-F7 (proposal fix, unhappy client, milestones and off-platform payment) | Built (U) | `content/freelance/activities.ts` |
| GF5 | Capstone certificates (verifiable public page, in portfolio) | Built; migration `20261212000001` applied to staging | `/certificate/lab/[id]`, `issueLabCertificate` |
| GF6 | One marketing path: Ads simulator inside Marketing Studio, Studio progress on the course Lab tab, Sathi sees recent ad runs | **Tested** (L, P) run [48637175681](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48637175681) | `AdsSimulatorSection.tsx`, `StudioProgress.tsx`, activity mentor route |

## Rollback (finalisation)

- Code: tag `prod-before-phase-1a` (= `a4bdee9`) on GitHub; Vercel production deployment `dpl_5VVZ6hwinzkFfCBec43VXEtPknNQ` is the instant-rollback target.
- Database: the pre-1A app works unchanged on the migrated schema (tested on S), so a code rollback needs no database change. Full schema removal: `supabase/rollback/20261206000001_phase1a_reliability.down.sql`, tested (I, CI, S); it restored `record_submission` to production's exact version.

## Issues found by the new tests (not yet fixed)

| Found | Issue | Planned fix |
|---|---|---|
| Phase 1A unit tests | `smm-1-3-q3`: the lesson's own model answer (persona in Shahrah-e-Faisal, Karachi) is marked "partly", because the location keyword list misses several Karachi areas | Phase 3 content batch (tracked in `tests/unit/evaluator.test.ts`) |
| Phase 1A n8n run | The AI model is called even when a rule has already decided the answer is too short or unclear ("gate"). 12 of 48 test answers were gated, so about 25% of those calls were not needed | Skipping the AI call for gated answers is a small saving but changes the workflow shape; proposed for Phase 5 with the AI quality work, after approval |
| Finalisation | n8n stores each webhook request in its run history, including the `X-Api-Key` header value and the learner's answer (live grading, staging grading, live certificate post) | **Staging fixed 8 Dec** (no run data saved for successful, failed or manual runs; checked: a manual test run left no stored execution. Production-mode webhook runs checked 8 Dec: the preview tests sent 75 answers through the staging webhook and n8n stored none of them). Staging webhook now uses its own key (credential *SkillSathi staging key*); production key unchanged. Live workflows: same 4 settings, waiting for approval. Key rotation procedure: `docs/n8n-security-and-key-rotation.md` |
| Finalisation | Production and the repository's migration files differ only in spacing and comments for 4 functions (checked by fingerprint after stripping both) | None needed |
