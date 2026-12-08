# SkillSathi: feature-gap audit and revised roadmap (v2.1, approved)

Date: 6 December 2026. Audited version: `main` at `a4bdee9`, live in production.
Builds on `docs/phase-0-baseline.md`. No code, data or settings have been changed.

**Status:** v2 was approved by the project team on 6 December 2026 and replaces all earlier roadmaps. v2.1 adds the 14 final corrections in Part I. Progress on every requirement is tracked in `docs/traceability.md`.

v2 reconciles the earlier audit with the full improvement scope (75 requirements in 8 groups) and the 9 decisions from the project team. Every requirement appears in the traceability table in Part C and is assigned to a phase in Part F.

---

## Part A. Decisions recorded

| # | Decision | Effect on the plan |
|---|---|---|
| D1 | Baseline is the current 4 courses, 26 lessons and 76 questions | All features read courses from `content/index.ts` and the database. Nothing assumes a fixed number of courses |
| D2 | Admin-issued Premium demo codes; payments clearly labelled as test mode | The open test upgrade is replaced by codes (Phase 1B) |
| D3 | Verify email verification and give exact Supabase steps | Phase 1B, with the dashboard steps in Part G |
| D4 | Ask Sathi tutor is required | Phase 5 |
| D5 | Real payments out of scope unless sandbox credentials appear | Listed as BLOCKED, not planned |
| D6 | Excel and Social Media content expansions approved | Phase 3 |
| D7 | Formula evaluator must check the learning requirement and generalisation, not just the number | Phase 3 design, section F3.2 |
| D8 | Keep the hybrid grading and its evidence | Grading logic is unchanged; only the evidence it records is extended |
| D9 | Keep actual course-model cost separate from estimated commercial cost | Two cost fields on every AI log (Phase 1A), plus a cost analysis (Phase 8) |

---

## Part B. Course content check (unchanged from v1)

All four advertised courses are real, not samples:
- Every lesson has objectives, an explanation, an example, takeaways and questions in English and Roman Urdu.
- Missing Roman Urdu: 0. Placeholder text: 0.
- Every question has an explanation.
- The courses are seeded in Supabase with matching counts.

| Course | Lessons | Questions | Finding |
|---|---|---|---|
| Freelancing Basics | 7 | 21 | Full |
| Canva for Small Businesses | 6 | 17 | Full |
| Social Media Management | 10 | 29 | Partly thin: 3 lessons have 1 question and 40 to 65 words |
| Excel for Work | 3 | 9 | Thinnest: one module, about 80 words per lesson |

---

## Part C. Requirement traceability (all 75 requirements)

Status: **WORKING** = existing and working · **INCOMPLETE** = existing but incomplete · **IMPROVE** = existing but needs improvement · **NEW** · **UNVERIFIED** · **BLOCKED**.

### A. Authentication, security and reliability

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| A1 | Complete and verify email verification | INCOMPLETE / UNVERIFIED | Code step, `verifyEmailCode` and the confirmed-only triggers are live. The Supabase dashboard steps are unconfirmed, and there are 0 unconfirmed users | 1B |
| A2 | Forgot password and secure reset | NEW | No `resetPasswordForEmail` or `updateUser` anywhere in `src` | 1B |
| A3 | Resend verification and error handling | WORKING, UNVERIFIED end to end | `resendEmailCode`, a 60-second cooldown, `friendlyAuthError` (rate limit, bad code). The login path re-sends to unconfirmed users. Needs a real email test | 1B (test only) |
| A4 | Atomic AI quota | IMPROVE | `api/grade` checks the limit, then `record_submission` adds to the count later | 1A |
| A5 | Burst rate limiting | NEW | No per-minute limit on any AI route | 1A |
| A6 | Correct model and cost logging | IMPROVE | `aiCost.ts` defaults to the name "gpt-4o-mini" at USD 0.60 per million tokens; marking actually uses qwen | 1A |
| A7 | Security headers | NEW | Only HSTS on the live site | 1A |
| A8 | T22: n8n failure handling | UNVERIFIED | A fallback is in the code; the test has never been run | 1A |
| A9 | Privacy policy and terms | NEW | No `/privacy` or `/terms` routes | 1B |
| A10 | Fix remaining verified security issues | IMPROVE | From Phase 0: open test upgrade, missing headers, leaked-password protection off, 6 unindexed foreign keys | 1A / 1B |
| A11 | Admin-issued Premium demo codes | NEW | `api/plan` switches the plan for anyone while `NEXT_PUBLIC_ALLOW_TEST_UPGRADE=true` | 1B |

### B. Visual design and user experience

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| B1 | Bright, cohesive, distinctive colour scheme | IMPROVE | Existing jade, gold, cream and coral tokens in `globals.css` `@theme` | 2 |
| B2 | Light, dark and system modes | NEW | 0 `dark:` styles. Chart colours are hard-coded in `ProgressView.tsx` | 2 |
| B3 | Mobile, tablet and desktop | Mobile WORKING; tablet and desktop UNVERIFIED | QA at iPhone 13 size passed; no tablet runs recorded | 2 |
| B4 | Original mascots for all four courses | NEW | Only `Logo.tsx` and the lucide course icons | 2 |
| B5 | Lesson illustrations, diagrams and visual examples | INCOMPLETE | Only `SampleSheet` (Excel tables). Other lessons are text only | 3 |
| B6 | Better learning roadmap, dashboard and navigation | IMPROVE | `LearningPath.tsx`, `Dashboard.tsx`, `AppShell.tsx` exist. Navigation must grow for new areas (notebook, saved, flashcards, avatar, events) | 2 |
| B7 | Animations, loading states, celebrations, accessibility | INCOMPLETE | 25 transitions or animations, 1 reduced-motion rule, about 150 aria attributes, 13 status or alert regions. No celebration on completion | 2 |

### C. Learning tools

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| C1 | Personal notebook while studying | NEW | None | 4 |
| C2 | Autosave, organisation, search, links to sections | NEW | Lesson sections in `LessonView.tsx` have no `id` link targets | 3 (links) + 4 |
| C3 | Star sections, formulas, definitions, examples | NEW | None | 4 |
| C4 | Saved-content area | NEW | None | 4 |
| C5 | Send the learner to the right section after a wrong answer | NEW | Questions don't record which section they test | 3 (mapping) + 4 |
| C6 | Return to the original question | NEW | None | 4 |
| C7 | Spaced-repetition flashcards inside Mistake Gym | NEW (Gym is WORKING) | `MistakeGym.tsx` has no flashcards | 4 |
| C8 | Learner-made flashcards from notes or saved sections | NEW | None | 4 |
| C9 | Downloadable lessons for offline reading and practice | NEW | No web app manifest, no service worker | 4 |
| C10 | Say that AI marking needs internet | NEW | None | 4 |

### D. Personalised learning

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| D1 | Optional starting skill check | NEW | None | 6 |
| D2 | Skill mastery indicators and progress bars | NEW (extends WORKING module mastery) | `masteryByModule` in `lib/path.ts`. `exercises.meta` exists but is unused | 3 (tags and calculation) + 6 (screens) |
| D3 | Weekly targets on top of the daily XP goal | NEW (daily goal WORKING) | `user_statistics.daily_goal` and the Dashboard ring | 6 |
| D4 | Personalised daily missions | NEW | None | 6 |
| D5 | Better learning history: filters, retry, activity | IMPROVE | `HistoryView.tsx` has no filters and no retry | 6 |
| D6 | Next-step suggestions from weaknesses, goals and activity | IMPROVE | Dashboard "recommended next" plus `weakAreas`; doesn't use goals or skills | 6 |
| D7 | Better progress dashboard from real data | IMPROVE | Real data, with clearly labelled sample charts when a learner has 0 answers. Will add skills, weekly view and missions | 6 |

### E. Gamification and recognition

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| E1 | Customisable profile avatars | NEW | None | 6 |
| E2 | Outfits and accessories unlocked by real achievements | NEW | None | 6 |
| E3 | Limited-time seasonal events | NEW | None | 6 |
| E4 | Pakistani-inspired avatar accessories | NEW | None | 6 |
| E5 | Badges and reward collections | NEW | None | 6 |
| E6 | Use existing XP, streaks and leagues | WORKING; preserve | `record_submission`, `weekly_leaderboard` | 6 (reuse only) |
| E7 | Keep certificates; improve their look only if needed | WORKING; small IMPROVE | `issue_certificate`, `/certificate/[id]` | 6 (look only) |
| E8 | Rewards checked on the server; no duplicate awards | NEW | No reward system yet | 6 |

### F. Advanced AI

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| F1 | Context-aware bilingual Ask Sathi tutor | NEW | None | 5 |
| F2 | Simpler explanations, step-by-step hints, Pakistani examples | NEW | None | 5 |
| F3 | Answers grounded in the curriculum | NEW | None | 5 |
| F4 | AI practice questions aimed at weak skills | NEW | None | 5 |
| F5 | Check generated questions before showing them | NEW | None | 5 |
| F6 | Personal AI learning coach | NEW | None | 5 |
| F7 | Keep the hybrid grading | WORKING; preserve | n8n `1xU84EtfgAE42RMG`: rule checks, one rubric, rule caps. 45/48 correct | 1A (evidence only) |
| F8 | Extend admin review only where needed | IMPROVE | `resolveReview` stores status and resolver but not the admin's own verdict | 1A |
| F9 | AI quality monitoring, prompt versions, grading evidence | INCOMPLETE | Logs hold status, model, tokens, cost and latency only | 1A (logging) + 5 (screens) |
| F10 | At least 100 independently labelled answers, plus a separate held-out set | INCOMPLETE; partly BLOCKED | 48 cases, all written and labelled by me. Independent labels need people (Part G) | 1A (start) + 5 (run) |
| F11 | Test bilingual answers, ambiguous answers, prompt injection, malformed replies and tutor quality | INCOMPLETE | Ambiguous answers ("unsure") and malformed-reply handling exist. Prompt injection and tutor quality are untested | 5 |
| F12 | Limits and cost controls on every new AI feature | NEW (marking limits WORKING) | `usage_counters.ai_marked_count` covers marking only | 1A (shared framework) + 5 |

### G. Realistic practical learning

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| G1 | Interactive Excel simulator | IMPROVE | `SampleSheet.tsx` is read-only. `evalFormula` matches text, not results | 3 |
| G2 | Safe formula evaluation, clickable cells, calculated results | NEW (inside G1) | None | 3 |
| G3 | Simulated social media workspace | NEW | None | 7 |
| G4 | Content calendars, caption writing, post previews, customer replies | NEW | None | 7 |
| G5 | Freelancing and Canva simulations | NEW | None | 7 |
| G6 | Optional timed challenges with personal bests | NEW | None | 7 |
| G7 | End-of-course final projects (boss challenges) | NEW | None | 7 |
| G8 | Curriculum-aligned rubrics and useful feedback | IMPROVE | Rubrics exist for the 12 AI-marked questions; new tasks need them too | 3 + 7 |
| G9 | Keep earned certificates and current completion rules | WORKING; a constraint on every phase | `issue_certificate` checks lesson completion | All |

### H. Automation and production readiness

| ID | Requirement | Status | Evidence | Phase |
|---|---|---|---|---|
| H1 | Personalised learning reminders | NEW; BLOCKED on an email sending credential in n8n | None | 8 |
| H2 | Reminders for unfinished lessons, weekly targets and due flashcards | NEW | None | 8 |
| H3 | Notification settings, frequency limits, opt-out | NEW | None | 8 |
| H4 | Weekly personal learner report (separate from the admin report) | NEW | Only the admin weekly report exists | 8 |
| H5 | Welcome email for verified users | NEW | Confirmed missing: no app emails at all | 8 |
| H6 | Admin dashboard: AI quality, usage, cost, latency | INCOMPLETE | Usage and estimated cost are shown; quality and latency are not | 1A (data) + 5 (screens) |
| H7 | Unit tests and GitHub Actions CI | INCOMPLETE | `scripts/test-*.ts` need secrets; no CI | 1A, then every phase |
| H8 | Full regression and end-to-end tests | INCOMPLETE | T01 to T30 were run with Playwright scripts kept outside the repo | 1A (move into repo) + every phase + 8 |
| H9 | Usability testing with real users | NEW; needs real participants | None | 8 (protocol written in Phase 2) |
| H10 | Commercial cost analysis | NEW | None | 8 (cost data from 1A) |
| H11 | Architecture and workflow docs, screenshots, demo script | INCOMPLETE | `README.md`, `n8n/README` and these audit docs | Each phase adds to it; 8 finalises |

**Totals:** 75 requirements (A 11, B 7, C 10, D 7, E 8, F 12, G 9, H 11). Every row has a status and a phase. Blocked dependencies: H1 email credential, F10 human labellers, and real payments.

---

## Part D. Data model plan

This is one plan for the whole roadmap, so later phases don't add duplicate tables. Every new table has RLS ("own rows only", plus admin read where needed) and is created by a non-destructive migration. Existing rows are never rewritten.

**Reused, with extra columns only**

| Existing table or field | Added | Used by |
|---|---|---|
| `exercises.meta` (jsonb, unused) | `skills[]`, `section` (link target in the lesson), `sim` (simulation settings), `hidden_sheets` (for the Excel generalisation test) | C5, D2, G1 to G7 |
| `exercise_submissions` | `mode` ('lesson', 'gym', 'diagnostic', 'challenge', 'boss', 'generated'), default 'lesson' | D1, G6, G7, F4. XP rules depend on the mode |
| `user_statistics` | `weekly_goal_days` (3 to 7, default 5) | D3 |
| `profiles` | `avatar` (jsonb), `notify_prefs` (jsonb), `terms_accepted_at`. Set only through validated functions | E1, H3, A9 |
| `usage_counters` | `tutor_count`, `generated_count`, `coach_count` | F12 |
| `ai_evaluation_logs` | `feature`, `prompt_version`, `verdict`, `rules` (jsonb), `n8n_execution_id`, `actual_cost`, `commercial_cost_est`, `input_tokens`, `output_tokens`. All nullable, so old rows stay valid | A6, F9, H6 |
| `review_queue` | `kind` ('submission', 'generated_question', 'tutor_flag'), `generated_question_id`, `admin_verdict`, `admin_note` | F5, F8, F10 |

**New tables (10)**

| Table | Purpose | Why existing tables can't hold it |
|---|---|---|
| `upgrade_codes` | Premium demo codes: code hash, uses left, expiry, who redeemed | Nothing tracks codes |
| `notebook_items` | Notes and bookmarks in one table (`kind` = note or bookmark), with lesson and section link, folder, text and search index | One table for both, so search and the saved area work across them |
| `flashcards` | System cards and learner-made cards, with their review schedule in the same row (box, due date, last result) | One table instead of separate "cards" and "reviews" tables |
| `user_awards` | Ledger of badges, unlocked avatar items, claimed missions and event rewards. Unique on (user, award key), which prevents duplicates | Rewards need a permanent record that can't be repeated |
| `challenge_runs` | Timed challenge runs: start and finish times set by the server, score, personal best | Submissions don't record server-timed runs |
| `generated_questions` | AI-made questions: skill, content, status of each validation step, approved or rejected | These are shared across learners and must be checked before use, so they can't go in `exercises` until approved |
| `learner_reports` | Saved AI coach notes and weekly learner reports (`kind`) | Avoids repeat AI calls; one table for both |
| `notification_log` | Every reminder or email sent, used for frequency limits and as an audit trail | Needed to enforce limits |
| `ai_reservations` | One row per AI request: user, feature, idempotency key, status (reserved, committed, released, expired), expiry time. Used to count requests still in progress for limits, and to recover crashed or timed-out requests (correction I2, I3) | Logs record only finished calls, so they can't see requests still in progress |
| `tutor_messages` | Ask Sathi conversations per lesson (kept for 30 days), used for context, quality checks and flags | Nothing stores conversations |

No new tables are needed for missions, seasonal events, skills or recommendations. Their rules live in code (`content/events.ts`, `lib/missions.ts`, `lib/skills.ts`), progress is worked out from existing activity, and only the awards are stored, in `user_awards`.

---

## Part E. AI features, limits and cost controls

The AI model used everywhere is the course-provided `qwen36-35b-a3b`, called only through n8n. Nothing from the AI side is exposed in the browser.

| Feature | AI calls | Free plan | Premium | Other controls |
|---|---|---|---|---|
| Answer marking (existing) | 1 per open answer | 20 a month | 300 a month | Unchanged |
| Ask Sathi tutor | 1 per message | 30 messages a month | 300 a month | Max 6 AI calls a minute across all features; up to 1,200 characters per message; lesson context only |
| Practice questions made by AI | Batches of 5 per skill, made once and shared by all learners | Up to 10 served a day (from the approved bank) | Up to 40 a day | Made only when the bank for a skill runs low; each costs 1 generation call and is checked in code first |
| AI coach note | Up to 1 a day per learner, saved and reused | 1 a day | 1 a day | Made only on days the learner opens the app |
| Weekly learner report | 1 a week per learner who was active that week | Yes | Yes | Inactive learners get a report built only from data, with no AI call |

**Request reservations (corrections I2, I3):** every AI call first reserves a slot in `ai_reservations`, inside a database lock. The monthly limit, the per-minute limit and the daily cap all count requests still in progress, not just finished ones. Reserving and releasing can safely be repeated with the same request key. A reservation that is never finished (server crash, abandoned request, timeout) expires after 2 minutes and stops counting, without using the learner's quota.

**Global safeguard:** a daily cap on AI calls across the whole app, set by the admin. If it is reached, AI features show a friendly bilingual message and the code-marked practice keeps working.

**Costs (decision D9):** every AI log stores:
- the token counts reported by the model when available, otherwise an estimate
- `actual_cost`: the cost the project really pays, recorded as course-provided
- `commercial_cost_est`: what the same tokens would cost from a comparable paid hosting service, at a price that can be changed in settings

The admin page shows the two side by side. The Phase 8 cost analysis looks up and cites current prices; none are assumed now. It counts every AI call a feature makes, including generation, validation checks, retries, coach notes and reports, not just the calls a learner sees (correction I6).

---

## Part F. Phased roadmap

The phases are ordered by dependency. Testing starts in Phase 1A and grows with every phase. Every phase ends with the report items set in Phase 0, plus screenshots in light and dark mode once Phase 2 is done. Nothing goes to production, and no migration that changes data is applied, without your approval.

### Phase 1A: Test foundation, reliability and AI evidence
Priority: **Critical**. Complexity: **Medium**. Depends on: nothing.

**Included**
- **Test foundation (H7, H8):**
  - Vitest unit tests that need no secrets, covering the evaluators, `lib/path.ts`, scoring, and a content check (Roman Urdu present, explanations present, no placeholder text).
  - Move the T01 to T30 Playwright scripts into `tests/e2e/`.
  - A GitHub Actions workflow running `tsc`, the unit tests and the content check on every push.
- **Atomic quota (A4):** a `reserve_ai_call(feature)` function that checks and adds to the count in one statement, with a release step if marking fails.
- **Burst limit (A5):** 6 AI calls a minute per user, worked out from the logs.
- **Global daily AI cap (F12).**
- **Correct model and costs (A6, D9):** the extra log columns, real token counts from n8n where it reports them, and `actual_cost` alongside `commercial_cost_est`.
- **Grading evidence (F7, F9):** the n8n Finalize step returns `prompt_version`, the rules that fired, whether it forced or capped the verdict, and the execution ID. `record_submission` accepts these as optional parameters, so the call works with or without them.
- **Admin review (F8):** an admin verdict and note when resolving a review, which gives the AI-versus-human agreement rate.
- **Security headers (A7):** CSP and the other standard headers. Also `<html lang="ur-Latn">` in Roman Urdu mode, and the 6 foreign-key indexes.
- **T22 (A8):** switch the n8n workflow off, test, then switch it back on.
- **Evaluation set, part 1 (F10):** an answer bank of at least 120 varied answers (English, Roman Urdu, mixed, ambiguous, prompt-injection attempts, off-topic, empty) across all 12 AI-marked questions, with no labels. It goes to the team for blind labelling. The set is split into a tuning set and a held-out set before anyone tunes prompts.

**Excluded because it already works:** the grading logic and rubrics, the monthly limits per plan, RLS and grants (all passed in Phase 0).

**Files to reuse:** `api/grade/route.ts`, `lib/server/aiCost.ts`, `lib/server/n8n.ts`, `admin/actions.ts`, `admin/page.tsx`, `next.config.ts`, `AppProvider.tsx`, `scripts/test-*.ts`. New: `tests/`, `.github/workflows/ci.yml`, `vitest.config.ts`.

**Database:** migration `…_reliability.sql` (log columns, usage columns, review columns, `reserve_ai_call`, `release_ai_call`, an optional-evidence version of `record_submission`, indexes).

**n8n:** Grade workflow: the Finalize step returns `meta`, and token usage is passed through. Descriptions are corrected. No change to the prompts or rubrics.

**AI cost:** none added. Limits can only reduce use.

**Acceptance tests:**
- With 1 answer left, 5 simultaneous AI requests produce exactly 1 marking. A failed n8n call uses no quota.
- The 7th call within a minute is refused with a bilingual message.
- New logs have all evidence fields; old rows are unchanged.
- The 48-answer test set still scores at least 94%.
- T22: with n8n off, the learner sees the friendly message, keeps their quota and loses no XP.
- The live site sends all the security headers, and Supabase, n8n and fonts still load.
- CI passes on `main`. A deliberately broken evaluator makes CI fail.

**Manual actions:**
- Approve the migration.
- Approve the GitHub login code so the CI workflow can be pushed.
- Two team members label the answer bank independently, without seeing each other's labels.

### Phase 1B: Accounts, plans and legal pages
Priority: **Critical**. Complexity: **Low to medium**. Depends on: 1A (CI).

**Included**
- **Email verification (A1, A3):** check it end to end with a real inbox and fix any gaps.
- **Forgot password (A2):** a "Forgot password?" link, a code or link sent by email, and a new-password screen. Error messages match the existing style and are bilingual.
- **Demo codes (A11, D2):**
  - Admins create codes on the admin page.
  - Learners enter a code on the pricing page.
  - Codes are stored hashed and can't be reused past their limit.
  - The open test upgrade is switched off.
  - Pricing screens carry a "Test mode: no real payments" label.
- **Privacy policy and terms (A9):** bilingual `/privacy` and `/terms` pages, links in the footer and on sign-up, and the date of agreement recorded. Written for a student project, not legal advice; for the team to review.
- **Leaked-password protection (A10):** a manual setting.

**Excluded because it already works:** the sign-up code step, resend with cooldown, and deleting unverified sign-ups after 24 hours.

**Files:** `AuthForm.tsx`, `authService.ts`, `auth/callback/route.ts`, new `reset-password` page, `api/plan/route.ts` (replaced by `api/redeem`), `PricingCards.tsx`, `PricingPage.tsx`, `admin/page.tsx`, new `privacy` and `terms` pages, `PublicNav.tsx`.

**Database:** `upgrade_codes`, `profiles.terms_accepted_at`, and a `redeem_upgrade_code` function.

**n8n:** none. **AI cost:** none.

**Acceptance tests:**
- A new sign-up gets a code and has no profile until it is entered. A wrong code shows an error, and resend works after the cooldown.
- Password reset works end to end, the link can't be used twice, and an old session can't change the password.
- A code works up to its use limit; an expired code is refused; a non-admin can't create codes.
- `/api/plan` no longer upgrades anyone.
- Both legal pages work in both languages and on mobile.

**Manual actions:** the Supabase dashboard steps in Part G, then reviewing the legal text.

### Phase 2: Design system, themes, navigation and mascots
Priority: **High**. Complexity: **Medium to high**. Depends on: 1A. Done before the new feature screens, so each is built once in the final style.

**Included**
- **Colours (B1):** a refreshed bright palette that keeps the jade and gold identity, as theme tokens.
- **Themes (B2):** light, dark and system, with a toggle in the header and on the profile page, no flash of the wrong theme on load, and charts that read their colours from the theme.
- **Responsive checks (B3):** test at 360, 768, 1024 and 1440 pixels wide and fix what breaks.
- **Navigation and dashboard (B6):**
  - a bottom tab bar on mobile with a "More" menu, ready for the new sections
  - a refreshed learning path with course progress
  - dashboard sections arranged so later phases can slot in
- **Motion and accessibility (B7):**
  - small shared helpers for loading skeletons, empty states and retry
  - a lesson-complete celebration made with plain CSS, with no extra library, respecting reduced-motion settings
  - checked against WCAG AA
- **Mascots (B4):**
  - four original SVG mascots with Pakistani touches, one per course, for example a parrot for Social Media and a camel for Freelancing
  - each has 3 moods (happy, thinking, celebrating), used in lessons, feedback and empty states
  - all original drawings, not based on any existing character
- **Usability test protocol (H9 preparation):** written now, so testing can run in Phase 8.

**Excluded:** page logic. Only presentation changes.

**Files:** `globals.css`, `layout.tsx`, `ui.tsx`, `AppShell.tsx`, `PublicNav.tsx`, `Dashboard.tsx`, `LearningPath.tsx`, `ProgressView.tsx`, `SampleSheet.tsx`, `FeedbackPanel.tsx`, `CourseIcon.tsx` (mascots join it), new `components/mascots/`, `ThemeToggle.tsx`.

**Database, n8n, AI cost:** none. The theme choice is saved in the browser.

**Acceptance tests:**
- Screenshots of every page in both themes at the 4 widths, with no text below AA contrast.
- Nothing is lost when switching theme or language.
- Celebrations don't play when reduced motion is on.
- An automated accessibility check reports no serious issues on the main pages.

**Manual actions:** approve the colour and mascot designs (shown as a design for review) before they are applied across the app.

### Phase 3: Content depth, lesson structure and the Excel simulator
Priority: **High**. Complexity: **High**. Depends on: 2. Later features need its section links and skill tags.

**Included**

*F3.1 Lesson structure (C2, C5, D2):*
- Every lesson section gets a fixed link target.
- Every question is tagged with `meta.section` (the section it tests) and `meta.skills`.
- A shared `lib/skills.ts` works out mastery per skill, with unit tests. The screens for it come in Phase 6.

*F3.2 Excel simulator (G1, G2, D7):*
- **Formula engine:** a small, safe formula reader, never JavaScript `eval`, with limits on length and nesting. It handles cell references, ranges, operators, SUM, SUMIF, COUNTIF, AVERAGE, IF and XLOOKUP.
- **Clickable sheet:** tapping a cell inserts its reference, and results are calculated live.
- **"Correct" requires all of the following.** Any failed check turns into specific feedback, and correct-number-but-wrong-method gives "partly" with an explanation.
  1. The formula is readable and safe.
  2. It uses the function or functions the task is teaching.
  3. It uses cell references, not typed-in numbers, where the task needs them.
  4. It covers the right range and criteria.
  5. It gives the right result on the visible sheet.
  6. It gives the right result on 2 hidden versions of the sheet with changed values (and sorted rows where relevant), which shows the formula works in general.

  For example, `=52000` fails checks 3 and 6, and a correct total written with `+` instead of `SUM` fails check 2 when the lesson is about SUM.
- **Unclear cases:** answers that pass every check but are written in an unusual way stay "unsure" with a follow-up question, as now.

*F3.3 Content (D6 decision; B5; G8):*
- A new Excel module, "Organise and summarise data", with lessons on COUNTIF and AVERAGE, sort and filter, and XLOOKUP. Each has sheets, hidden test sheets and 3 to 4 questions.
- The 3 thin Social Media lessons brought up to about 120 words and 3 to 4 questions each.
- About 2 SVG diagrams per course, where a picture teaches better than text: for example a SMART goal ladder, a content calendar grid, SUMIF explained step by step, the Fiverr fee breakdown, and design hierarchy.
- New AI-marked questions only where needed, each with a rubric.

**Excluded:** the existing questions, accepted answers and rubrics (they still pass); certificate rules (new lessons are added after existing ones, so learners who completed a course keep their certificate).

**Files:** all `content/courses/*.ts`, `content/types.ts`, `scripts/generate-seed.ts`, `LessonView.tsx`, `SampleSheet.tsx`, `ExerciseInputs.tsx`, `FeedbackPanel.tsx`, `demoEvaluator.ts`, new `lib/formula/`, `lib/skills.ts`, `components/diagrams/`.

**Database:** content rows only (new lessons and questions; `meta` tags on existing questions, changing no answers). No schema change.

**n8n:** the certificate-post Excel topic list; rubrics for any new AI-marked question.

**AI cost:** none for the formula engine. Expected to lower AI use, since fewer "unsure" answers lead to follow-ups.

**Acceptance tests:**
- At least 40 formula unit tests, including hard-coded answers, wrong ranges, equivalent correct forms, attempts to break the parser, and hidden-sheet failures.
- All existing Excel test answers keep their verdicts.
- The content check passes and database counts match the files.
- A learner who had completed the old Excel course still has their certificate.
- Every question has a section link and at least 1 skill.

**Manual actions:** review the new lessons' wording, especially the Roman Urdu.

### Phase 4: Notebook, saved items, flashcards and offline use
Priority: **High**. Complexity: **High**. Depends on: 3 (section links).

**Included**
- **Notebook (C1, C2):**
  - a side panel in lessons (a bottom sheet on mobile)
  - autosave with a delay, and safe handling when the same note is edited in two places
  - folders and tags
  - full-text search
  - each note links back to its lesson section
- **Bookmarks and saved area (C3, C4):** star any section, formula, definition or example. A `/saved` page lists notes and bookmarks with filters.
- **Wrong answer to lesson and back (C5, C6):**
  - feedback shows "Review this section", which opens the lesson at that section with the passage highlighted
  - a "Back to question" bar returns the learner to the same question with their answer kept
- **Flashcards (C7, C8):**
  - a "Revise" tab in Mistake Gym, using spaced repetition (boxes at 1, 3, 7 and 14 days)
  - system cards come from takeaways and from questions the learner missed
  - learners can turn any note or bookmark into a card, or write their own
  - due cards are shown on the Dashboard
- **Offline use (C9, C10):**
  - the app can be installed (web app manifest)
  - "Download lesson" saves the lesson and its multiple-choice practice for offline use
  - offline practice is labelled "practice only: no XP", and nothing is synced back, so offline answers can't be used to cheat for XP
  - a clear bilingual notice says live AI marking, the tutor and saving progress need internet
  - downloaded lessons can also be printed to PDF

**Excluded because it already works:** Mistake Gym question workouts, kept as they are, with Revise added next to them.

**Files:** `LessonView.tsx`, `Practice.tsx`, `FeedbackPanel.tsx`, `MistakeGym.tsx`, `Dashboard.tsx`, new `Notebook.tsx`, `SavedView.tsx`, `Flashcards.tsx`, `lib/srs.ts`, `services/notebookService.ts`, `app/manifest.ts`, `public/sw.js`.

**Database:** `notebook_items`, `flashcards`, with RLS and a full-text index.

**Offline answers:** to keep correct answers hidden from the browser when online, the downloaded package contains only questions that are marked by code, and offline marking never earns XP.

**n8n, AI cost:** none.

**Acceptance tests:**
- A note autosaves, survives a page reload and turns up in search.
- User B can't read user A's notes (RLS test).
- A wrong answer leads to the right section, and "Back" returns to the same question with the answer intact.
- Spaced-repetition dates follow the unit-tested schedule.
- A downloaded lesson opens with the network turned off, and offline practice gives no XP.
- Everything works in both themes, both languages and on mobile.

**Manual actions:** none.

### Phase 5: Ask Sathi, AI practice questions, AI coach and AI quality
Priority: **High** (the main AI feature). Complexity: **High**. Depends on: 1A (limits, logging), 3 (sections and skills), 4 (notebook, so tutor answers can be saved).

**Included**
- **Ask Sathi tutor (F1 to F3):**
  - a chat panel in lessons and on feedback screens
  - grounded in the curriculum: n8n receives only the current lesson's sections, the learner's level, their language and the current question (never its correct answer)
  - actions: "Explain simply", "Give me a hint" (3 levels that never reveal the answer), "Pakistani example", and free-form questions
  - every answer cites the lesson section it uses, with a link
  - politely declines questions that are off-topic or not about learning
  - safety checks: the learner's text is passed in as data, not as instructions; a code check blocks any reply that contains the correct answer for the open question; length limits
  - learners can flag a reply, which adds a `tutor_flag` item to the review queue
- **AI practice questions (F4, F5):**
  - n8n makes batches of practice questions for a learner's weakest skills
  - before a question is shown it must pass checks in code: correct format, exactly 1 correct option, no duplicate options, Roman Urdu present, a section that exists, no correct-answer leak in the wording, and no repeat of an existing question
  - then a cheap second AI check confirms the answer key against the lesson text
  - approved questions go into a shared bank; rejected ones are logged
  - admins can review the bank in the existing review queue
  - practice with these questions earns reduced XP and doesn't count towards completion
- **AI coach (F6):** a Dashboard card with 2 to 3 personal suggestions, built from skills, goals, missions and recent activity. Made at most once a day and saved.
- **AI quality (F9, F11, F10 part 2, H6 screens):**
  - an "AI quality" section on the admin page: verdict mix, unsure rate, how often rules capped verdicts, agreement with admin verdicts, response times (median and slowest 5%), actual and commercial cost by feature, and tutor flags
  - a version label on every prompt
  - an expanded n8n test runner covering the labelled tuning set and the held-out set, with results split by language, ambiguous answers, prompt injection and malformed replies
  - a 30-question tutor quality set scored against a rubric: grounded, correct, gives a hint without the answer, right language, Pakistani relevance

**Excluded:** the grading workflow logic (F7) is unchanged.

**Files:** new `AskSathi.tsx`, `api/tutor/route.ts`, `api/practice/generate/route.ts`, `api/coach/route.ts`, `CoachCard.tsx`; `LessonView.tsx`, `FeedbackPanel.tsx`, `MistakeGym.tsx`, `Dashboard.tsx`, `admin/page.tsx`, `lib/server/aiGuard.ts` (shared quota, rate limit and cost wrapper).

**Database:** `tutor_messages`, `generated_questions`, `learner_reports`, and `generated` mode on submissions (using the Phase 1A columns).

**n8n:** new workflows:
- "Ask Sathi tutor"
- "Generate practice questions" (generate, then validate)
- "Coach note"
- "AI eval runner v2", replacing the current test-set workflow, which is kept for history

Each uses the existing course-model credential and the existing app key.

**AI cost:** set by Part E. Worst case per active Premium learner per month: about 300 tutor calls plus 30 coach calls plus their share of shared generation. The admin daily cap limits the total.

**Acceptance tests:**
- Tutor: answers cite a real section; a hint never contains the correct option or formula (100 automated checks); a prompt-injection set fails to change its rules; it replies in the learner's language; the 31st Free message in a month is refused; it works with n8n off by showing a friendly message.
- Generated questions: 0 invalid questions reach learners when broken samples are deliberately fed in.
- Coach: at most 1 AI call a day per user.
- AI marking: at least 90% on the held-out set (the target is reviewed after the first run, and the actual result is reported either way).
- Tutor quality set: average rubric score reported, not assumed.

**Manual actions:** finish labelling the held-out set; approve the new workflows going live.

### Phase 6: Personalisation and gamification
Priority: **Medium to high**. Complexity: **High**. Depends on: 3 (skills), 4 (flashcards for missions), 5 (coach uses the same signals).

**Included**
- **Starting skill check (D1):**
  - optional, offered at onboarding and on each course page
  - 6 to 8 existing questions per course, marked by code, with no AI
  - saved as `diagnostic` mode; sets the starting skill levels and suggestions
  - does **not** unlock lessons, so completion rules stay the same (G9)
- **Skills screen (D2):** skill bars on the Progress page and per course, each linking to targeted practice.
- **Weekly target (D3):** extends the daily goal: days a week the daily goal is met, with a 7-day strip.
- **Daily missions (D4):** 3 a day, chosen in code from the learner's real state (unfinished lesson, due flashcards, a weak skill, the weekly target). Completion is checked on the server; rewards go to `user_awards`.
- **History (D5):** filters by course, verdict, date and mode; search; "Practise again"; a single timeline of lessons, notes, flashcards and challenges.
- **Suggestions and dashboard (D6, D7):** suggestions ranked by weak skills, goals, due cards and an unfinished lesson. The dashboard adds skills, the weekly target and missions, all from real data.
- **Badges and collections (E5).**
- **Avatar builder (E1, E2, E4):**
  - original layered SVG avatars: face, hair, outfits and accessories
  - Pakistani-inspired items such as an ajrak shawl, Peshawari chappal, Sindhi topi and chunri dupatta
  - items unlock through real achievements
- **Seasonal events (E3):** limited-time events defined in `content/events.ts`, for example a Quaid Day learning sprint in December, a winter streak challenge and Independence Day in August. Progress is worked out from activity in the event dates, with a reward item.
- **Server-side rewards (E8):** every award goes through one function that re-checks the rule and relies on the unique key, so it can't be granted twice. Avatar choices are checked against what the learner has unlocked.
- **Existing systems (E6, E7):** XP, streaks and leagues are reused as inputs only. The certificate design gets a small refresh in the new style, with the same data and links.

**Excluded because it already works:** XP rules, streak logic, the league calculation, and certificate issuing.

**Files:** `Onboarding.tsx`, `ProgressView.tsx`, `Dashboard.tsx`, `HistoryView.tsx`, `ProfileView.tsx`, `CertificateCard.tsx`, `certificate/[id]/page.tsx`, new `lib/missions.ts`, `lib/recommend.ts`, `content/events.ts`, `content/awards.ts`, `components/avatar/`, `BadgesView.tsx`.

**Database:** `user_awards`, `profiles.avatar`, `user_statistics.weekly_goal_days`, `diagnostic` mode, and the `grant_award`, `claim_mission` and `set_avatar` functions.

**n8n, AI cost:** none.

**Acceptance tests:**
- The skill check sets skill levels and doesn't unlock lessons.
- A weekly target is met after 5 goal days (Pakistan time, week starting Monday).
- Calling the claim function twice gives 1 award.
- Equipping a locked item is refused by the server.
- Event progress counts only activity inside the event dates.
- Missions reflect real state for test users.
- History filters return the right rows.

**Manual actions:** approve the avatar item designs.

### Phase 7: Practical simulations, timed challenges and final projects
Priority: **Medium**. Complexity: **High**. Depends on: 3 (simulation settings in `meta`, rubrics), 6 (awards for personal bests and final projects).

**Included**
- **Social media workspace (G3, G4):**
  - a weekly content calendar you drag posts onto, checked against the planning rules in the lesson (content mix, posting gaps)
  - a caption writer with character limits per platform and hashtag rules
  - a generic post preview, deliberately not a copy of any real app's design
  - customer comment and complaint reply scenarios
  - planning tasks are marked by code; captions and replies go through the existing hybrid AI marking and count as AI-marked answers
- **Freelancing (G5):** a gig builder with live preview, a pricing calculator with platform fees and PKR take-home, and a client-message reply scenario.
- **Canva (G5):** a layout fixer: arrange elements, with code checks for visual hierarchy, alignment and a computed colour-contrast ratio. Plus a brand-kit picker. Marked entirely by code.
- **Timed challenges (G6):** optional, per course. The server records start and finish times, and personal bests appear on the profile.
- **Final projects (G7, G8):**
  - one per course, multi-part and realistic, for example a full Excel sales summary, a one-week content plan with captions, or a gig with a proposal
  - marked by rubric through the existing grading workflow (new rubrics, same design)
  - optional, so they don't change course completion or existing certificates
  - finishing one earns a badge and a "with distinction" mark on new certificates

**Excluded:** the existing practice types and the course completion rules.

**Files:** `Practice.tsx`, `ExerciseInputs.tsx`, `demoEvaluator.ts`, new `components/sims/` (one folder per course), `content/courses/*.ts` (simulation tasks and projects), `lib/sims/` checkers.

**Database:** `challenge_runs`; `challenge` and `boss` modes; `start_challenge` and `finish_challenge` functions.

**n8n:** rubrics for the final projects and the AI-marked simulation parts, added to the grading workflow's Prepare step. No new workflow.

**AI cost:** only the AI-marked simulation parts and projects, within the existing marking limits.

**Acceptance tests:**
- Every simulation checker has unit tests.
- A drag-and-drop calendar breaking a lesson rule gets specific feedback.
- A challenge time can't be faked from the browser.
- A final-project rubric reaches at least 85% agreement on a labelled sample.
- A learner without a final project keeps their certificate.

**Manual actions:** label 10 sample final-project answers per course.

### Phase 8: Learner messages, final evaluation and launch documents
Priority: **Medium**. Complexity: **Medium**. Depends on: 4 (flashcards), 5 (reports), 6 (missions and targets).

**Included**
- **Notification settings (H3):** reminder emails on or off, a weekly report toggle, frequency (daily, every 2 days, weekly, never), quiet hours, a hard limit of 1 reminder a day, and a one-click unsubscribe link on every email.
- **Reminders (H1, H2):** for unfinished lessons, a weekly target at risk and due flashcards. Each email carries one personal reminder, chosen in code.
- **Welcome email (H5):** sent once, after verification.
- **Weekly learner report (H4):** stats from data plus a short AI coach paragraph for active learners, saved in `learner_reports`, viewable in the app and sent by email.
- **Final checks (H8):** a full regression run of every test from every phase.
- **Usability testing (H9):** sessions with at least 5 real users using the Phase 2 protocol, reported with findings and fixes.
- **Commercial cost analysis (H10):** cost per active learner per month by plan and feature, using measured tokens from the logs and current, cited prices for comparable paid models, plus a break-even comparison with the PKR 499 Premium price.
- **Final documents (H11):** architecture diagram, data model, n8n workflow docs, prompt registry, screenshots and a demo script.

**Excluded:** the admin weekly report, kept as it is.

**Files:** `ProfileView.tsx` (settings), new `api/n8n/learner-messages/route.ts`, `api/unsubscribe/route.ts`, `docs/`.

**Database:** `notification_log`, `profiles.notify_prefs`.

**n8n:** a new "Learner messages" workflow that runs hourly. It asks the app who is due a message (the app applies preferences, quiet hours and limits), sends the emails, and reports back what was sent.

**AI cost:** 1 call a week per active learner who has reports switched on.

**Acceptance tests:**
- Opting out stops all emails.
- No one gets more than the limit, even if the workflow runs twice.
- Unsubscribe works without logging in, and the link can't be forged (signed token).
- The welcome email is sent exactly once.
- The full regression run passes, with every result recorded as actually run.

**Manual actions:**
- Add an email sending credential in n8n: a Gmail account and app password that you type in yourself.
- Recruit the usability testers and run the sessions.
- Review the cost assumptions.

---

## Part G. Manual actions and blocked dependencies

**Supabase dashboard (Phase 1B).** Follow this order, because turning on confirmation before email sending works would stop sign-ups:
1. **Authentication → Emails → SMTP Settings:** turn on custom SMTP. Use host `smtp.gmail.com`, port `465`, your Gmail address as username and sender, sender name `SkillSathi`, and a Google app password. You type the password yourself.
2. **Authentication → Emails → Templates → "Confirm signup":**
   - Subject: `Your SkillSathi verification code`
   - The body includes `{{ .Token }}` as the code.
3. **Authentication → Emails → Templates → "Reset password":** will be supplied in Phase 1B to match the reset screen.
4. **Authentication → URL Configuration:**
   - Site URL: `https://skillsathi-seven.vercel.app`
   - Add `https://skillsathi-seven.vercel.app/auth/callback` and `/reset-password` to the redirect URLs.
5. **Authentication → Sign In / Providers → Email:** turn on **Confirm email**.
6. **Authentication → Attack Protection:** turn on leaked password protection.

**Blocked dependencies**

| What | Blocks | Needed from |
|---|---|---|
| Email sending credential in n8n | H1, H2, H4 and H5 emails (in-app versions still work) | You |
| Independent human labels | F10, plus the final-project rubric check in G7 | Two team members |
| Payment gateway sandbox credentials | Real payments (D5, out of scope) | Only if they become available |
| Real users for testing | H9 | The team |

---

## Part H. Confirmation

All 75 requirements in the improvement scope (A1 to A11, B1 to B7, C1 to C10, D1 to D7, E1 to E8, F1 to F12, G1 to G9, H1 to H11) are listed in Part C, each with a status and a phase. All 9 decisions are recorded in Part A and reflected in the phases. No requirement has been dropped for being complex; the largest ones are spread across Phases 4 to 8. The data model plan (Part D) shows each piece of storage is needed and doesn't overlap with another. The AI table (Part E) shows the limits and cost controls for every AI feature.

---

## Part I. Final corrections (v2.1)

Approved by the project team before Phase 1A. Each correction is built into the phase named here.

| # | Correction | How the plan handles it | Phase |
|---|---|---|---|
| I1 | The Phase 5 AI coach depends on Phase 6 missions, targets and recommendations | The Phase 5 coach uses only signals that already exist by then: skills (Phase 3), due flashcards and unfinished lessons (Phase 4), the daily goal, recent activity and goals. Phase 6 adds weekly targets, missions and the new recommendation ranking to the coach's input through one shared `lib/learnerSignals.ts`, with a new coach prompt version. No coach code is written twice | 5, 6 |
| I2 | Burst limits and daily caps must count requests still in progress | The `ai_reservations` table, counted inside a database lock (Part E) | 1A |
| I3 | Reserving and releasing quota must be safely repeatable, with recovery | A request key on every AI request. Repeated reserve, commit and release calls give the same result. Expired reservations stop counting, and an hourly cleanup marks them expired | 1A |
| I4 | Offline downloads and answer keys must not give XP, unlock lessons or get round online rules | Offline packages hold only questions marked by code. Offline results are never sent to the server. XP, lesson unlocks, missions, rewards and certificates are decided only by server functions from online submissions. A test confirms that offline activity changes no server state | 4 |
| I5 | Tutor hints must be tested for indirect answer leaks, not just exact matches | Leak tests include paraphrases, partial formulas, eliminating options until one is left, translations of the answer and Roman Urdu wording. Leaks are judged by a separate check plus a human-labelled sample, not by string matching alone | 5 |
| I6 | Cost analysis must include every AI call | Every call, including generation, validation, retry, coach and report calls, is logged with `feature` in `ai_evaluation_logs`, and the cost analysis adds them all up | 1A (logging), 8 |
| I7 | Failure tests must not affect real users | T22 and other failure tests run against a local test stack (local Postgres with the real migrations, a local API layer, and a fake n8n server) and later a separate staging setup, never by switching off the live workflow | 1A onwards |
| I8 | Grading regression baseline is 45/48 | Baseline: 45/48 = 93.75% (reported as 94%). Every report gives exact numerator, denominator and percentage | All |
| I9 | Vercel deploys `main` automatically | Work happens on branches (`phase-1a`, …) and is checked through preview deployments. Nothing is merged into `main`, and no migration is applied to the production database, without approval | All |
| I10 | In-app reminders must work even without email | An in-app notification centre and Dashboard reminders, built from the same reminder logic as the emails. Email becomes an extra delivery channel when credentials exist | 8 (in-app part does not depend on email) |
| I11 | Learners keep earned rewards | `user_awards` rows are never deleted or recalculated away. Retired items and past event rewards stay owned and usable | 6 |
| I12 | Split complex phases into smaller batches | Phases 2 to 8 each run as 2 to 4 batches with their own tests and review; the batch plan is set at the start of each phase | All |
| I13 | Keep a traceability tracker | `docs/traceability.md`, updated at the end of every batch | All |
| I14 | Compiling is not completion | A requirement is marked "Tested" only after its acceptance tests have actually run and passed. Otherwise it stays "Implemented" or "Partial" | All |

---

## Part J. Additional approved requirements (N1 to N8, added 8 December 2026)

Approved by the project team after Phase 1A. They are folded into the existing phases; no
separate roadmap. Classifications come from inspecting the repository (`main` + `phase-1a`)
and the database. Shared rules for all of them: bilingual, responsive, accessible,
theme-compatible, server-side authorisation, RLS so learners see only their own rows, and
**no AI calls** for usernames, themes, mascots or preference management.

### N1. Admin user management (Phase 1B). Status: IMPROVE
**Evidence:** `admin/page.tsx` lists up to 200 users (name, email, plan, sign-up date, AI
usage and cost). There is no search, filter, detail view, suspension, plan management or
audit trail. The review queue already exists and gained admin verdicts in Phase 1A.

**Changes, extending the existing admin page:**
- A Users section with search (name, username, email) and filters (plan, verified,
  account status, selected skill, sign-up date). Results are paged on the server.
- A user detail page `/admin/users/[id]`, read-only, showing:
  - profile, username, verification and account status
  - selected skills with comfort levels
  - per-course progress and completed lessons
  - XP and streak
  - plan, AI usage this month, recent AI logs, review items
- Actions:
  - change the plan to free or premium
  - issue a demo code (A11)
  - suspend or reactivate, which bans or unbans the login and records the status on the
    profile
  - resolve reported AI feedback through the existing review queue
- **No editing of progress, XP, certificates or submissions.**
- Every action goes through one server route, which checks the caller is an admin (server
  side, every request) and writes an `admin_audit_log` row in the same database call.

**Database:**
- `profiles.account_status` ('active' or 'suspended'), `suspended_at`, `suspended_reason`
- a new `admin_audit_log` table (who, action, target, details, time), insert-only, readable
  by admins only

**API:** `GET /api/admin/users`, `GET /api/admin/users/[id]`,
`POST /api/admin/users/[id]/{plan|suspend|reactivate}`, `POST /api/admin/codes`.
Suspended users are refused by `/api/grade` and the other API routes.

**Acceptance tests:**
- A non-admin gets 403 on every admin route when calling the API directly, and RLS blocks
  direct table access.
- Responses never contain tokens, password hashes or keys.
- A suspended user can't sign in or mark answers, and is restored on reactivation.
- Every action writes exactly one audit row.
- There is no route that edits XP, progress or certificates.

### N2. Unique usernames with suggestions (Phase 1B). Status: NEW
**Evidence:** there is no username anywhere. The leaderboard already shows only the learner's
first name, or "Learner" if none is set (`weekly_leaderboard`); that stays, and usernames are not shown there.

**Rules:**
- 3 to 20 characters: lowercase letters, digits, `.` and `_`
- must start and end with a letter or digit, with no `..` or `__`
- compared without regard to case
- a reserved list (admin, support, skillsathi, sathi, moderator, official, help, root, …)
  plus a short blocked-words list

**Database:**
- `profiles.username`, nullable for existing users, with a unique index on
  `lower(username)` and a check constraint
- a `claim_username(name)` function: validates, then claims safely under the unique index,
  so two people at once can't take the same name
- `username_suggestions()`: built in code from the caller's **own** display name or email
  prefix, cleaned up, with suffixes (`.learns`, `_skills`, two-digit numbers chosen from a
  hash). Returns 3 to 5 names that are actually free. Never shows another user's data.

**API:** `GET /api/username/check?u=` for logged-in users only. The browser waits 400 ms
after typing before checking, and the server allows 30 checks a minute per user, using a
small reusable `api_rate_limits` table.

**Flow:**
- New users pick a username right after verifying their email, before onboarding.
- Existing users are asked once at their next login, with suggestions; nothing else
  changes for them.

**Acceptance tests:**
- `Ayesha` and `ayesha` clash.
- 20 simultaneous claims of the same name give exactly 1 winner.
- Reserved and invalid names are refused with bilingual reasons.
- Suggestions are free, valid and never include someone else's email prefix.
- Existing accounts keep all their data.

### N3. Skill selection in onboarding (Phase 1B). Status: NEW, extending onboarding
**Evidence:** `Onboarding.tsx` has 4 steps (name, language, one overall level, goals plus
daily goal) and no course choice.

**Change:**
- One added step, "What do you want to learn?". Cards are built from the course list in
  the database (name, description, icon or mascot once Phase 2 adds them, objectives), with
  no fixed course count.
- Pick one or more courses.
- Editable later on the profile page.
- Deselecting a course keeps all its progress.

**Database:** a new `user_skills` table (user, course, comfort level, selected, selected_at,
updated_at), unique on (user, course), with RLS for own rows only. Existing language,
goals and daily goal settings are unchanged.

**Acceptance tests:**
- Selections persist.
- Deselect then reselect keeps progress.
- A 5th course added to the database appears with no code change.
- Learner B can't read A's selections.

### N4. Comfort level per skill (Phase 1B). Status: NEW
**Change:** for each selected course, the learner picks Beginner, Intermediate or Advanced,
each with a short English and Roman Urdu explanation. Stored in
`user_skills.comfort_level`.
- The old single `profiles.skill_level` stays for older code and is no longer used for new
  personalisation.
- A comfort level never gives XP, completion, mastery or certificates; this is enforced
  because only server functions award those.

**Used by:** recommendations (Phase 6), tutor explanations (Phase 5), and the starting skill
check (Phase 6), whose result is shown next to the learner's own rating, not overwriting it.

**Acceptance tests:**
- Different levels per course are stored independently.
- Choosing Advanced changes no XP, progress or certificate rows.

### N5. Skill tabs on the dashboard (Phase 6). Status: NEW
**Change:** an Overview tab plus one tab per selected course. On small screens the tabs
become a scrollable row or a picker. Each tab reuses:
- `lib/path.ts` for progress and the next lesson
- `lib/skills.ts` for skill bars (Phase 3)
- Mistake Gym filtered by course
- flashcards, notes and bookmarks filtered by course (Phase 4)
- the course's mascot (Phase 2)
- challenges and badges (Phases 6 and 7)

Parts that belong to a later phase appear only once built; no placeholder screens.

**Database:** none beyond `user_skills`.

**Acceptance tests:**
- Tab numbers match the existing progress page.
- 4 selected courses work at 360 px.
- Changing selections on the profile updates the tabs.

### N6. Roman Urdu wording for incorrect answers (Phase 1B). Status: IMPROVE (tiny)
**Evidence:** "Abhi sahi nahi" appears once, as `incorrect.ur` in `src/lib/i18n.ts`, which
every verdict display uses. It doesn't appear in any n8n workflow or response template.

**Change:** set `incorrect.ur` to **"Jawab durust nahi!"**. No grading, score or rubric
change.

**Acceptance tests:**
- A unit test that `incorrect` in Roman Urdu is exactly "Jawab durust nahi!".
- English "Not quite" and the other three verdicts are unchanged.
- A browser test that a wrong answer in Roman Urdu shows the phrase.

### N7. Personalised themes (Phase 2). Status: NEW, extending B1 and B2
**Change:** the planned theme tokens become named themes:
- Original
- Pastel
- Dark/night
- Minimalist
- Vibrant
- Cinema, with original Bollywood-inspired art: marquee lights, film-strip borders, warm
  gold and maroon; no photos or film stills
- Magical academy, with original art: parchment, stars, a crest of our own; nothing from
  Harry Potter or any other franchise

Plus "System" (follows light or dark). Themes are CSS token sets with small, lightweight SVG
decorations; no page components are duplicated.

**Storage:** `profiles.theme`, with a cookie and local copy so the right theme shows before
the page loads.

**Theme picker:** on the profile page, with a live preview. Charts, sheets, certificates and
later screens all read the same tokens.

**Acceptance tests:**
- Every theme passes WCAG AA contrast.
- No flash of the wrong theme.
- The choice persists across devices.
- Screenshots in English and Roman Urdu at 360, 768 and 1440 px.

### N8. Sathi, course mascots and personal mascots (Phases 2 and 6). Status: NEW, reconciled
**Reconciled with B4 and E1, E2, E4, E8:** there is **one** mascot system.
- **Phase 2:**
  - an original main mascot, **Sathi**
  - four course variants that share Sathi's design, each with a course detail
  - 5 poses each: welcome, explain, think, revise, celebrate
  - used in onboarding, lessons, feedback, loading, empty and completion screens
  - layered SVG
- **Phase 6:** the planned avatar builder **becomes** the personal-mascot editor, using the
  same layered SVG parts (colours, outfits, hairstyles where it fits, accessories including
  Pakistani-inspired ones, backgrounds).
  - Stored in the already-planned `profiles.avatar` column, renamed `profiles.mascot`.
  - Locked items are checked against `user_awards` on the server.
  - Earned items are never taken away (I11).

**Acceptance tests:**
- All art is original.
- Equipping a locked item is refused by the server.
- The setup persists and shows on the profile and dashboard.
- Earned items survive retired events.

### Updated Phase 1B scope

The original 1B items (A1, A2, A3, A9, A11, leaked-password protection) plus N1, N2, N3, N4
and N6. Done in batches:
1. **Batch 1:** N6 wording, the email verification check, password reset.
2. **Batch 2:** usernames (N2), skill selection and comfort levels (N3, N4).
3. **Batch 3:** admin user management (N1) with demo codes (A11), privacy and terms (A9).

New 1B migration content:
- `profiles.username`, `profiles.account_status`, `profiles.suspended_at`,
  `profiles.suspended_reason`, `profiles.terms_accepted_at`
- tables `user_skills`, `admin_audit_log`, `upgrade_codes`, `api_rate_limits`
- functions `claim_username`, `username_suggestions`, `redeem_upgrade_code`
- the admin action functions

Additions to the Part D table list: `user_skills`, `admin_audit_log`, `api_rate_limits`.
