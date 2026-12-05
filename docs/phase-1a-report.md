# Phase 1A report: test foundation, reliability and AI evidence

Date: 6 December 2026. Branch: `phase-1a` (local; not pushed, not merged, not deployed).
Production database, production app and the live n8n grading workflow are **unchanged**.

## 1. Features implemented

| Feature | Requirement | Result |
|---|---|---|
| Automated test foundation: Vitest unit tests, a disposable local Supabase-compatible stack, integration tests, browser smoke test, GitHub Actions CI | H7, H8 | 42 unit + 42 integration tests pass; browser smoke 13/13 |
| Atomic AI quota with request reservations; in-flight requests count | A4, I2 | Tested under real concurrency |
| Idempotent reserve, commit and release with crash and timeout recovery | I3 | Tested |
| Burst limit (6 AI requests a minute) and app-wide daily cap (2,000, set in env) | A5, F12 | Tested, including concurrency |
| Correct model name; actual cost (course-provided, USD 0) kept apart from a commercial estimate | A6, D9 | Tested; admin page shows both |
| Grading evidence: prompt version, rules fired, forced or capped, AI's own verdict, n8n execution ID, token counts | F7, F9 | Tested with the mock and with the real course model on a staging workflow |
| Admin records their own verdict and a note when resolving a review | F8 | Tested in database and browser |
| Security headers (CSP and five others) | A7 | Served and 0 CSP violations in dev mode; production-build check pending |
| Foreign-key indexes flagged by Supabase | A10 | Tested |
| T22 n8n failure handling, in a controlled environment | A8, I7 | Tested (5 failure types) |
| Unlabelled 120-answer evaluation bank with a fixed held-out set | F10 (part 1) | Ready for labelling |

## 2. Files

**New**
- `supabase/migrations/20261206000001_phase1a_reliability.sql`
- `src/config/ai.ts`, `src/lib/server/aiGuard.ts`
- `n8n/src/grade_prepare.js`, `n8n/src/grade_finalize.js` (grade-v3.1), `n8n/src/grade_prepare.v3.js`, `n8n/src/grade_finalize.v3.js` (copies of live grade-v3, for comparison tests)
- `tests/stack/shim.sql`, `tests/stack/stack.ts`, `tests/stubs/server-only.ts`, `tests/fixtures/grading-regression-48.json`
- `tests/unit/*.test.ts` (5 files), `tests/integration/*` (4 files), `tests/e2e/local-smoke.ts`, `tests/e2e/regression/*.mjs` (old T01 to T30 scripts, now with no hard-coded password and a guard against running on production by accident)
- `vitest.config.ts`, `vitest.integration.config.ts`, `.github/workflows/ci.yml`
- `eval/build-answer-bank.py`, `eval/answer-bank-v1.csv`, `eval/answer-bank-v1.design.json`, `eval/LABELLING.md`
- `docs/traceability.md`, this report

**Changed**
- `src/app/api/grade/route.ts`: reserve, release on failure, commit with evidence; optional `requestId`
- `src/lib/server/n8n.ts`: reads optional evidence; timeout adjustable for tests
- `src/lib/server/aiCost.ts`: two costs, real or estimated token counts, correct model
- `src/services/evaluationService.ts`: sends a request ID per submit
- `src/components/exercise/Practice.tsx`: retry button also after rate limit or a guard error
- `src/lib/types.ts`: new response codes and `retryAfterS`
- `src/app/(app)/admin/page.tsx`, `src/app/(app)/admin/actions.ts`: both costs; verdict and note on review
- `next.config.ts`: security headers
- `scripts/mock-n8n.ts`: can start inside tests; returns grade-v3.1 evidence; new test markers
- `package.json`: test scripts; dev dependencies `vitest`, `pg`, `@types/pg`, `playwright-core`
- `README.md`, `.gitignore`, `docs/phase-0-baseline.md`, `docs/phase-0b-gap-audit-and-roadmap.md` (v2.1)

## 3. Database migration (not applied to production)

`20261206000001_phase1a_reliability.sql` is non-destructive. It adds:
- the `ai_reservations` table, with RLS (admins only) and indexes
- new counter columns `tutor_count`, `generated_count` and `coach_count`
- new nullable evidence and cost columns on `ai_evaluation_logs`
- `kind`, `admin_verdict` and `admin_note` on `review_queue`
- 6 foreign-key indexes
- the functions `reserve_ai_call`, `commit_ai_call`, `release_ai_call`, `expire_ai_reservations` and `ai_usage_count` (service role only)
- an hourly cron job

`record_submission` is replaced by a version that keeps the same first 15 parameters, so the app currently in production keeps working before the new code is deployed (tested).

It has been applied only to the local test stack (Postgres 16 with every earlier migration). Production runs Postgres 17; the functions used (`hashtextextended`, `make_interval`, advisory locks) exist in both.

## 4. API routes and n8n

- `POST /api/grade`: new optional `requestId` (UUID). New responses:
  - `rate_limited` (429, with `retryAfterS`)
  - `ai_unavailable` (503, daily cap reached)
  - `duplicate` (409)
  - `guard_error` (500)

  All carry English and Roman Urdu messages.
- **New n8n workflow `SkillSathi - Grade answer (v3.1 STAGING)`** (`NFFlJyCiKwsCqAKs`, webhook `skillsathi-grade-staging`):
  - It is a copy of the live grading workflow. Prompt, rubrics, model and credentials are the same; it only adds evidence.
  - It is active so it can be tested, but **the app does not use it**.
- **Live grading workflow `1xU84EtfgAE42RMG`:** not changed.
- **Test-set workflow `pZZalI8t5Cupq14c`:** now reports the exact percentage (2 decimals) and evidence counts. It points at the live webhook again.

## 5. Tests executed (actual results)

| Suite | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass, 0 errors |
| Unit (`npm test`) | **42/42 passed** |
| Integration on local stack (`npm run test:integration`) | **42/42 passed** (25 database, 17 API) |
| Browser smoke, local stack, dev mode, 390 px and 1280 px | **13/13 passed** |
| Grading regression, live workflow (grade-v3), real model | **46/48 = 95.83%** (baseline 45/48 = 93.75%) |
| Grading regression, staging workflow (grade-v3.1), real model | **46/48 = 95.83%**, same two misses as live; 48/48 responses carried grade-v3.1 evidence |
| grade-v3 vs grade-v3.1 code, same inputs | 336/336 identical verdicts and feedback |

The two misses in both runs, where an answer the team expected to be "partly" was marked "incorrect":
- s3: "Post a reel, a carousel and a story this week…"
- f3: "Hello, I can design 12 Instagram posts…"

**Not run:**
- the production build (Google Fonts is blocked in this workspace; Vercel's preview build will do it)
- GitHub Actions (needs the branch pushed)
- the migration on a Postgres 17 Supabase project

## 6. How to see it working

- Locally:
  - `npm run test:all`
  - for the browser test, see the header of `tests/e2e/local-smoke.ts`
- On a preview deployment, after the manual steps below:
  1. Answer an AI question.
  2. Answer 6 more within a minute. The 7th shows the "please wait" message.
  3. On the admin page, see the actual and commercial cost tiles, and resolve a review with a verdict.

## 7. Remaining issues and limitations

- **Content bug found by the new tests (pre-existing, not fixed):** for `smm-1-3-q3`, the lesson's own example answer is marked "partly". The location word list misses Karachi areas such as Shahrah-e-Faisal. Planned for Phase 3.
- **Avoidable AI calls (pre-existing):** n8n calls the AI even when a rule has already decided the answer is too short or unclear. That happened for 12 of the 48 test answers. A proposal comes in Phase 5.
- **Token counts are estimates:** they come from prompt and reply length (n8n's chain node doesn't expose real token usage) and are flagged `tokens_estimated = true`.
- **CSP allows inline scripts:** it still uses `'unsafe-inline'` for scripts (needed by Next.js without per-request nonces).
- **Old regression scripts:** they still sign up real accounts if pointed at production; a guard now refuses that unless explicitly allowed.
- **Preview deployments can't mark answers yet:** `SUPABASE_SERVICE_ROLE_KEY` and `N8N_API_KEY` are set for Production only in Vercel, so a preview can't do AI marking until preview variables exist. They should point at a staging database, not production.

## 8. Manual actions needed

See the reply that accompanies this report (approval choices for the staging database, pushing the branch, the migration and n8n switch-over, and labelling).

## 9. Recommended commit messages

1. `test: add local Supabase test stack, unit and integration suites, and CI`
2. `feat(ai): atomic AI reservations with burst and daily caps, idempotent commit/release`
3. `feat(ai): log grading evidence and separate actual vs commercial AI cost`
4. `feat(admin): record admin verdict on review; show actual and commercial cost`
5. `feat(security): add CSP and security headers; index flagged foreign keys`
6. `chore(eval): add unlabelled 120-answer evaluation bank with fixed held-out split`
7. `docs: Phase 1A report, traceability tracker, roadmap v2.1`
