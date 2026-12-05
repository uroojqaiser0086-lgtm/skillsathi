# SkillSathi: Phase 0 baseline audit

Date: 6 December 2026
Audited version: GitHub `main` at commit `a4bdee9` (Vercel production deployment `dpl_5VVZ6hwinzkFfCBec43VXEtPknNQ`, state READY)
Live site: https://skillsathi-seven.vercel.app
Supabase project: `wlrgjhhzytosiysrckmn` (ap-south-1)
n8n: n8n.devplusops.com

No code, data or settings were changed during this audit.

---

## 1. Correction to the project brief

The brief says the app has 2 courses, 13 lessons and 38 questions. The repository and the live database both show more:

| Course | Modules | Lessons | Questions |
|---|---|---|---|
| Social Media Management for Beginners | 6 | 10 | 29 |
| Excel for Work | 1 | 3 | 9 |
| Freelancing Basics: Fiverr and Upwork | 3 | 7 | 21 |
| Canva for Small Businesses | 2 | 6 | 17 |
| **Total** | **12** | **26** | **76** |

AI-marked (open answer) questions: 12 (x1 to x3, s1 to s3, f1 to f3, c1 to c3). The rest are marked by code.

Supabase's table summary still shows 2 courses and 38 questions because its row counts are stale estimates. Exact `count(*)` queries return the numbers above.

---

## 2. Stack as found

- Next.js 15 (App Router), React 19, Tailwind CSS 4, Recharts, lucide-react. About 8,400 lines of TypeScript across `src/` and `content/`.
- Supabase Postgres 17 with Auth, 14 tables, 8 security-definer functions, 2 triggers on `auth.users`, 1 cron job.
- n8n: 3 active workflows (grading, weekly report, certificate post) and 3 inactive test/legacy ones.
- AI model: course-provided `qwen36-35b-a3b`, called only from n8n.
- Vercel: auto-deploys from GitHub `main`. Production env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable), `N8N_GRADE_URL`, `NEXT_PUBLIC_ALLOW_TEST_UPGRADE=true`, and two secret values, `SUPABASE_SERVICE_ROLE_KEY` and `N8N_API_KEY`.

---

## 3. Feature inventory

Status key: **Works** (checked in this audit or in earlier recorded tests), **Partial** (exists but has a gap), **Missing**.

### Learning
| Feature | Status | Notes |
|---|---|---|
| 4 bilingual courses (English and Roman Urdu) | Works | Content in `content/courses/*.ts`, seeded to Supabase |
| Learning path with locked lessons | Works | Each lesson unlocks after the previous one |
| Lessons with reading and practice | Works | MCQ, true/false and open answers |
| AI marking of open answers | Works | Rule checks in code, then qwen with one rubric, then rules cap the verdict. 94% on a 48-answer test set (45/48) |
| Mistake Gym | Works | Re-practise wrong answers |
| Onboarding (goals, level, language) | Works | |
| Personalised recommendation | Partial | Dashboard shows a "recommended next" card. It is simple rule logic, not tailored practice |
| Spaced repetition, audio, explainers | Missing | |

### Motivation
| Feature | Status | Notes |
|---|---|---|
| XP and daily streaks | Works | Streak day uses Asia/Karachi time |
| Weekly league and leaderboard | Works | Shows display name, XP and lessons only, no emails |
| Certificates with public page and AI share text | Works | Certificate page is public by design |
| Daily XP goal (20/30/50/80 XP) | Works | `user_statistics.daily_goal`, Dashboard ring, set in onboarding and profile. (Corrected after the gap audit: first version wrongly said missing) |
| Weekly target, badges, streak freeze | Missing | |

### Progress and history
| Feature | Status | Notes |
|---|---|---|
| Progress page with mastery chart | Works | |
| Premium insights (verdict mix, score trend, topic table) | Works | Shown only to Premium |
| Answer history | Works | |

### Accounts and plans
| Feature | Status | Notes |
|---|---|---|
| Sign-up and log-in | Works | |
| Email verification code at sign-up | Partial | App code and database triggers are live. The Supabase dashboard steps (custom SMTP, email template, "Confirm email") have not been confirmed as done. There are 0 unconfirmed users, which suggests confirmation may still be switched off |
| Delete unverified sign-ups after 24 hours | Works | Cron job `delete-unverified-signups` runs hourly |
| Free (20 AI answers a month) and Premium (300) | Works | Limit checked on the server before marking |
| Payments | Missing | Premium is a free test switch. `NEXT_PUBLIC_ALLOW_TEST_UPGRADE=true` in production means any user can turn on Premium |

### Admin
| Feature | Status | Notes |
|---|---|---|
| Admin dashboard (users, usage, AI cost estimate) | Works | |
| Review queue for unsure AI marks | Works | Admin can resolve items |
| Weekly AI report from n8n | Works | Saved to `admin_reports` |

### Interface
| Feature | Status | Notes |
|---|---|---|
| Mobile layout | Works | Tested earlier at iPhone 13 size |
| Tablet and desktop layout | Partial | Responsive classes exist but no recorded tablet test |
| Dark theme | **Missing** | No `dark:` styles anywhere. Chart colours are hard-coded for light backgrounds |
| Language toggle | Works | |
| `<html lang>` matches language | Partial | Always `en`, even in Roman Urdu mode |
| Loading, empty and error states | Partial | Present on most pages (13 status/alert regions, an error page, a 404 page). Not checked page by page yet |

---

## 4. Security and data protection checks

Executed checks and their actual results:

| Check | Result |
|---|---|
| Anonymous role can read profiles, submissions, usage, stats, certificates, courses, exercises, AI logs, admin reports | **Pass**: no SELECT grant on any of them |
| Signed-in user can insert or update profiles, submissions, usage, stats, certificates or progress directly | **Pass**: no table-level write grants |
| Signed-in user can change their own `plan` or `is_admin` | **Pass**: column-level UPDATE only on name, goals, onboarding date, language and skill level |
| Signed-in user can read `correct_answer` or `evaluation_criteria` | **Pass**: not in the column grants |
| Cross-user isolation (QA user A, run as `authenticated` with A's JWT) | **Pass**: sees 1 profile (own), 0 other users' submissions, 0 other usage rows, `is_admin()` false |
| RLS enabled on all 14 public tables | **Pass** |
| Service-role key only in server code | **Pass**: only in `src/lib/supabase/server.ts` and API routes. All `src/lib/server/*` files import `server-only` |
| `POST /api/grade` without a token / with a fake token | **Pass**: 401 both times |
| `POST /api/plan`, `POST /api/certificate/share` without a token | **Pass**: 401 |
| `GET /api/n8n/weekly-stats`, `POST /api/n8n/weekly-report` without the n8n key | **Pass**: 401 |
| n8n grading webhook without the key | **Pass**: 403 |
| Protected pages (`/learn`, `/dashboard`, `/admin`, `/gym`, `/leaderboard`) when logged out | **Pass**: 307 redirect |
| Unknown page | **Pass**: 404 |
| Vercel runtime errors, last 7 days | **Pass**: none |
| TypeScript type check (`tsc --noEmit`) | **Pass**: 0 errors |

Supabase advisor warnings:
- Leaked password protection is off (dashboard setting).
- `pg_net` extension sits in the `public` schema.
- Security-definer functions callable by signed-in users: `complete_lesson`, `is_admin`, `issue_certificate`, `weekly_leaderboard`, `get_certificate`. These are intended RPCs. Checked: `complete_lesson`, `is_admin`, `issue_certificate` and `weekly_leaderboard` all act on `auth.uid()`, so a user can't act for someone else. `record_submission` (which takes a user ID) and `delete_unverified_signups` are not callable by users; only the server can run them. `get_certificate` is also callable logged out, which is intended for the public certificate page.
- 6 foreign keys without indexes (performance, low impact at current size).

Security headers on the live site: HSTS only. No Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy or Permissions-Policy.

---

## 5. Live data snapshot

- Users: 10 (6 are QA test accounts)
- Submissions: 81, AI evaluation logs: 30, review queue: 2, certificates: 1, admin reports: 1, error log: 0

---

## 6. Issues found

Ranked by how much they matter for a credible production app.

1. **Anyone can get Premium for free.** The test upgrade switch is on in production. Fine for a demo, but it makes the plan limits meaningless.
2. **No dark theme.** Required by the project rules; needs a theme system, not just extra classes, because chart colours are hard-coded.
3. **Email verification may not be fully on.** Needs the Supabase dashboard steps confirmed.
4. **Quota check is "check, then count".** Two answers sent at the same moment could both pass when a user has 1 answer left. The overshoot is small but the check should be atomic.
5. **No burst rate limit** on `/api/grade`. The monthly quota is the only brake on AI cost.
6. **AI cost estimate uses the wrong model.** `aiCost.ts` defaults to the name `gpt-4o-mini` and USD 0.60 per million tokens, but marking uses the course qwen model. Two n8n workflow descriptions also still say gpt-4o-mini, and the grading workflow's description lists only 6 of its 12 questions.
7. **Repo tests can't run without secrets.** `test-grade`, `test-isolation` and `test-e2e` need Supabase keys or a local server. There is no CI. `test:grade` failed in this audit because no Supabase keys are set in this environment (expected, not a code fault).
8. **Missing security headers** (see section 4).
9. **`<html lang>` is always English.**
10. **Leaked password protection off**, `pg_net` in `public`, 6 unindexed foreign keys.
11. **6 QA accounts** still in the production database.

---

## 7. What could not be verified in this audit

- Supabase Auth settings (SMTP, email templates, "Confirm email", leaked password protection). The Supabase connection here can't read them.
- Full signed-in browser flows on the live site. The audit environment can't reach the site directly; endpoints were tested from a Vercel sandbox, and signed-in flows rely on the earlier recorded QA runs (T01 to T30, 29 of 30 passing).
- Behaviour with n8n switched off (test T22, still open).
- Tablet sizes and dark mode (the latter does not exist yet).

---

## 8. Baseline summary

| Area | Status |
|---|---|
| Core learning, AI marking, XP, streaks, Mistake Gym, league, certificates, history, admin | Built and working |
| Data protection (RLS, grants, server-only secrets, route auth) | Strong, all executed checks passed |
| Monetisation | Plans and limits work; payments missing; free test upgrade open |
| Dark theme | Not started |
| Email verification | Code done, dashboard setup unconfirmed |
| Automated testing and CI | Scripts exist, not runnable without secrets, no CI |
| Production hardening (rate limits, headers, atomic quota) | Gaps listed above |
