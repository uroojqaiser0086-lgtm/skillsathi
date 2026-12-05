# SkillSathi requirement tracker

Updated: 6 December 2026, end of Phase 1A (branch `phase-1a`, not merged, not deployed).
Source of requirements: `docs/phase-0b-gap-audit-and-roadmap.md` (v2.1).

Status key (correction I14: compiling is not completion):
- **Tested**: built, and its acceptance tests were actually run and passed.
- **Implemented**: built, but some acceptance tests are still outstanding (reason given).
- **Partial**: some of the requirement is built and tested; the rest is listed.
- **Blocked**: needs something from outside (named).
- **Outstanding**: not started yet; the phase is shown.
- **Preserved**: already working, deliberately left unchanged and covered by regression tests.

Where tests ran: **U** = unit tests (`npm test`), **I** = integration tests on the local stack (`npm run test:integration`), **B** = browser test on the local stack (`tests/e2e/local-smoke.ts`), **N** = n8n run against the real course model.

## A. Authentication, security and reliability

| ID | Requirement | Status | Evidence |
|---|---|---|---|
| A1 | Email verification complete and verified | Outstanding (1B) | Needs the Supabase dashboard steps |
| A2 | Forgot password and reset | Outstanding (1B) | |
| A3 | Resend verification, error handling | Outstanding (1B, test only) | Code exists; real-inbox test planned in 1B |
| A4 | Atomic AI quota | **Tested** (I, B) | 10 simultaneous reservations with 1 answer left: exactly 1 reserved. 5 simultaneous answers through `/api/grade`: exactly 1 marked, 4 refused, usage 20/20 |
| A5 | Burst rate limiting | **Tested** (I, B) | 7th request in a minute refused with a wait time; 10 at once with a limit of 6 lets exactly 6 through; failed requests count; bilingual message shown in the browser |
| A6 | Correct model and cost logging | **Tested** (U, I, B) | Model `qwen36-35b-a3b`; `actual_cost` = 0 (course-provided) and `commercial_cost_est` > 0 stored per call; admin shows both |
| A7 | Security headers | **Partial** (B) | CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP served; 0 CSP violations on 5 pages in dev mode. Still to check on a production build (preview deployment) |
| A8 | T22: n8n failure handling | **Tested** (I) | HTTP 500, plain text, wrong shape, timeout and unreachable: friendly bilingual message, no quota, no XP, no submission, reservation released, failure logged. Run on the local stack, not the live workflow (I7) |
| A9 | Privacy policy and terms | Outstanding (1B) | |
| A10 | Remaining security issues | **Partial** | Done: headers, FK indexes (I), AI guard functions not callable by learners (I). Left: open test upgrade (1B), leaked-password protection (manual, 1B) |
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
| F9 | Quality monitoring, prompt versions, evidence | **Partial** | Evidence logging tested (U, I, B, N: 48/48 staging replies carried `grade-v3.1` evidence). Live workflow still on grade-v3 until approval. Quality screens: Phase 5 |
| F10 | 100+ independently labelled answers, held-out set | **Blocked** (people) | Needs two team members to label; answer bank planned for the end of 1A, see Phase 1A report |
| F11 | Bilingual, ambiguous, injection, malformed, tutor-quality evaluation | **Partial** | Malformed replies tested (U, I). Others: Phase 5 |
| F12 | Limits and cost controls on every AI feature | **Partial** (I) | Shared guard built and tested (monthly per feature, burst, daily cap, in-flight counting). New features plug into it in Phase 5 |

## G. Practical learning
| ID | Requirement | Status |
|---|---|---|
| G1 to G8 | Excel simulator, simulations, challenges, final projects | Outstanding (3, 7) |
| G9 | Keep certificates and completion rules | Preserved |

## H. Automation and production readiness
| ID | Requirement | Status | Evidence |
|---|---|---|---|
| H1 to H5 | Reminders, settings, learner reports, welcome email | Outstanding (8); email part Blocked (credential) | In-app part does not need email (I10) |
| H6 | Admin AI quality, usage, cost, latency | **Partial** (B) | Actual and commercial cost shown and tested. Quality and latency screens: Phase 5 |
| H7 | Unit tests and CI | **Partial** | 42 unit + 42 integration tests pass locally. CI workflow written; not yet run on GitHub (needs the branch pushed) |
| H8 | Regression and end-to-end tests | **Partial** | Local browser smoke (13 checks) passes. Old T01 to T30 scripts still hold a hard-coded test password; moved into the repo in a later 1A follow-up once parameterised |
| H9, H10 | Usability testing, cost analysis | Outstanding (2, 8) | |
| H11 | Documentation | Partial | `docs/` updated each phase |

## Issues found by the new tests (not yet fixed)

| Found | Issue | Planned fix |
|---|---|---|
| Phase 1A unit tests | `smm-1-3-q3`: the lesson's own model answer (persona in Shahrah-e-Faisal, Karachi) is marked "partly", because the location keyword list misses several Karachi areas | Phase 3 content batch (tracked in `tests/unit/evaluator.test.ts`) |
| Phase 1A n8n run | The AI model is called even when a rule has already decided the answer is too short or unclear ("gate"). 12 of 48 test answers were gated, so about 25% of those calls were not needed | Skipping the AI call for gated answers is a small saving but changes the workflow shape; proposed for Phase 5 with the AI quality work, after approval |
