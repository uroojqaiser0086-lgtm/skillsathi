# Phase 1A finalisation report

Date: 6 December 2026. Branch `phase-1a` on GitHub, head `d0f5f41` (14 commits on top of `main` = `a4bdee9`).
**Production is unchanged:** Vercel production is still `dpl_5VVZ6hwinzkFfCBec43VXEtPknNQ` (`a4bdee9`); the production database has no Phase 1A migration; the live n8n grading workflow was not edited.

## Results of the 15 finalisation tasks

| # | Task | Result |
|---|---|---|
| 1 | Patches apply to the real baseline | **Done.** All 12 original commits applied with `git am` onto GitHub `main` (`a4bdee9`) with no conflicts. Two finalisation commits followed |
| 2 | Keep production and plan rollback | **Done.** Tag `prod-before-phase-1a`. Vercel instant rollback target recorded. Rollback SQL written and tested on local, CI and staging (see "Rollback") |
| 3 | Push the branch without merging | **Done.** `phase-1a` pushed; `main` untouched |
| 4 | GitHub Actions CI | **Done, green first time.** Type check; 42/42 unit; 45/45 integration on Postgres 17.12. Green again on `d0f5f41` |
| 5 | Isolated staging Supabase on Postgres 17 | **Done.** Reactivated the paused, empty second project (`zyehbngbgboaouvnhves`, Postgres 17.11). Loaded production's migrations and course content: 4 courses, 26 lessons, 76 questions. Columns, policies and grants have identical fingerprints to production; functions are identical once spacing and comments are removed |
| 6 | Migration validated on staging | **Done.** Applied on top of existing learner data in 0.04 s. Data kept (submissions, usage, XP, review queue); old AI logs labelled `marking`. Safe to re-run |
| 7 | Compatibility with the current app and grading | **Done.** The current production app's call to `record_submission` works before, after and after rolling back the migration (S, I, CI). grade-v3.1 vs live grade-v3: 336/336 identical verdicts (U); both 46/48 on the real model (N, Phase 1A) |
| 8 | Preview on staging, no secrets exposed, production untouched | **Partly done.** Preview built and deployed with branch-only settings (staging Supabase address and publishable key, staging n8n address, n8n key marked Sensitive). No production setting changed. **Missing: the staging Supabase secret key**, which only you can copy |
| 9 | Preview connected to the grade-v3.1 staging workflow | **Configured** (`N8N_GRADE_URL` and key set for `phase-1a`). End-to-end call blocked by #8 |
| 10 | Production build, browser regression, headers, end-to-end grading | **Production build:** passed (Vercel). **Headers:** all 7 present (P). **Browser:** 18/18 on public pages at 390, 820 and 1440 px (P), after fixing the one real issue it found (below). **Signed-in regression and end-to-end grading on the preview:** not run yet, blocked by #8 and the staging "Confirm email" setting |
| 11 | Quotas, concurrency, duplicates, rate limits, expiry, recovery | **Done** on local Postgres 16 (I), CI Postgres 17 (CI) and staging Supabase Postgres 17 (S: 13/13 checks, run inside a rolled-back transaction). Concurrency itself was tested locally and in CI (10 parallel database connections; 5 parallel API calls); the staging tool runs one connection at a time. The same checks on the preview are ready (`tests/e2e/preview-phase1a.mjs`) but blocked by #8 |
| 12 | Sensitive functions not callable by unauthorised users | **Done** on staging, the real Supabase permission model: `anon` and `authenticated` cannot run any of the 6 Phase 1A functions or touch `ai_reservations`. Supabase security scan shows only the same 4 pre-existing warnings as production, and nothing from Phase 1A |
| 13 | Logs and evidence expose no credentials or unnecessary personal data | **App side fixed and tested:** n8n failure replies kept in the error log are now scrubbed of our keys, login tokens, other API keys and emails. The learner's answer is not stored there (I, CI). Evidence fields hold rule names, version, execution ID and sizes only. **New finding on the n8n side, not fixed:** n8n's run history keeps the full request for every grading call, including the plain `X-Api-Key` value and the learner's answer, for both the live and staging workflows. Anyone with access to that n8n instance can read the key |
| 14 | Tracker review | **Done.** One wrong entry corrected (the regression scripts *were* already moved and parameterised). Three hidden problems in them fixed (missing package, `qa.mjs` blocked by the new per-minute limit, not run since moving). Statuses updated with where each test ran |
| 15 | Evaluation dataset and reviewer instructions | **Done.** `eval/answer-bank-v1.labeller-A.csv` and `…labeller-B.csv` (same 120 answers, different order, 36 held out) and `eval/LABELLING.md` |

## What the preview found

The first preview build showed one CSP violation per page. Vercel adds its review toolbar (`vercel.live`) to preview deployments only, and the new policy blocked it. Fixed in `11b939c` by allowing Vercel's documented toolbar sources when `VERCEL_ENV=preview` only. Production stays strict. Re-test: 18/18, 0 violations, 0 console errors.

## Rollback

- **App:** in Vercel, promote `dpl_5VVZ6hwinzkFfCBec43VXEtPknNQ` (instant rollback), or redeploy tag `prod-before-phase-1a`.
- **Database:** usually nothing to do, because the previous app works on the migrated schema (tested). To remove Phase 1A completely, run `supabase/rollback/20261206000001_phase1a_reliability.down.sql`. It was tested on staging, where it restored `record_submission` to production's exact version and kept all learner data. It deletes the reservation history and the evidence columns.
- **n8n:** the live workflow is unchanged. The staging copy can simply be switched off.

## Deployment readiness

| Area | Ready? |
|---|---|
| Code, unit, integration and CI | Yes |
| Migration on Postgres 17 Supabase, including rollback | Yes |
| Production build and security headers | Yes |
| Signed-in regression and end-to-end grading on the preview | **Not yet:** needs the staging secret key and "Confirm email" off on staging |
| n8n run history exposing the API key | **Needs your decision before or alongside go-live** |

## Remaining blockers (your actions)

1. Add the staging Supabase secret key to Vercel (Preview, branch `phase-1a`, Sensitive). Turn **Confirm email** off on the staging project.
2. Decide on the n8n run history: turn on execution data redaction for the grading workflows (or stop saving successful runs), then create a new API key and update n8n and Vercel.
3. After the preview tests pass, approve the go-live steps separately: production migration, merge to `main`, switch the live grading workflow to grade-v3.1.
4. Two reviewers label the answer bank.

## Recommended commit message for the finalisation work

`Phase 1A finalisation: CI on Postgres 17, tested rollback, log redaction, preview-only CSP for Vercel toolbar, regression script fixes, staging validation`
