# SkillSathi

Practical digital skills for university students and fresh graduates in Pakistan.
Short lessons, XP, streaks and a daily goal, practical exercises, and feedback that
names the exact mistake. English and Roman Urdu.

Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide,
Recharts and Supabase (Auth, Postgres, RLS). AI marking is done by your existing
n8n workflow, called only from the server.

---

## 1. Run locally

```bash
npm install
cp .env.example .env.local   # fill in values (see section 2)
npm run dev                  # http://localhost:3000
```

With no Supabase values the app runs in **demo mode**: a yellow banner says so, accounts
and progress live in that browser only, and all marking is simulated. Use this only to
look around. The public site must run with Supabase.

## 2. Environment variables

| Name | Where | What |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Supabase Project Settings > API > Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | anon / publishable key (safe in the browser, RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | service_role / secret key. Used by `/api/grade`, `/api/plan`. Never prefix with `NEXT_PUBLIC_` |
| `N8N_GRADE_URL` | **server only** | your n8n marking webhook URL (production URL, not the test URL) |
| `N8N_API_KEY` | **server only** | the key n8n checks in the `X-Api-Key` header |
| `NEXT_PUBLIC_ALLOW_TEST_UPGRADE` | optional | `false` hides the test-mode Premium button and disables `/api/plan` |

On Vercel: Project > Settings > Environment Variables, add the same names, then redeploy.

## 3. Supabase setup (SQL editor)

1. Create a Supabase project.
2. SQL Editor > New query > paste **all** of `supabase/migrations/20261104000001_schema.sql` > Run.
   This creates the tables, the learner view, the sign-up trigger, the functions and RLS.
3. New query > paste **all** of `supabase/seed.sql` > Run. This loads 2 courses, 7 modules,
   13 lessons and 38 exercises. You can run it again any time; it updates by slug.
4. Authentication > Sign In / Providers > Email:
   - For a class demo where strangers sign up, **turn off "Confirm email"**. Supabase's
     built-in mailer only sends a few emails per hour, so confirmation links can fail to arrive.
   - If you keep confirmation on: Authentication > URL Configuration > set **Site URL** to your
     Vercel URL and add `https://<your-app>.vercel.app/auth/callback` to Redirect URLs.
5. Make yourself admin (after you sign up in the app):
   ```sql
   update public.profiles set is_admin = true where email = 'you@example.com';
   ```
   Then `/admin` shows usage per user, recent errors and the open review queue.

After editing course content in `/content`, run `npm run seed:generate` and run the new
`supabase/seed.sql` again.

## 4. n8n

The website never marks x1-x3 or s1-s3 itself. `/api/grade` (server) sends:

```
POST <N8N_GRADE_URL>
X-Api-Key: <N8N_API_KEY>
Content-Type: application/json

{ "lesson_id": "<exercise slug, e.g. s1>", "answer": "<learner text>" }
```

and expects, within 45 seconds:

```json
{ "verdict": "correct|partly|incorrect|unsure", "conf": 0.82,
  "shown": [["mistake in English", "Roman Urdu"]],
  "fix":   [["how to fix in English", "Roman Urdu"]],
  "follow": ["follow-up question in English", "Roman Urdu"] }
```

`follow` may be `null`. Anything else (timeout, HTTP error, not JSON, wrong shape) shows
"We could not mark this, please try again", is **not** counted against the monthly limit,
and is written to `error_log` (visible on `/admin`).

Things to set in n8n (the code does not change the workflow):

- **Required before this is secure:** switch the marking Webhook node to **Header Auth** with
  header name `X-Api-Key` and the same value as `N8N_API_KEY`. Until then anyone with the URL can call it.
- Use the workflow's **production** webhook URL and keep the workflow **active**.
- The question text for x1-x3 is in `content/courses/excel.ts` and for s1-s3 in
  `content/courses/social-media.ts`. Check it matches the rubric your workflow uses for each `lesson_id`.
- Follow-up answers: when the verdict is `unsure`, the learner replies and the app sends the
  original answer plus the reply (separated by a blank line) to the same `lesson_id`.
- Optional: if the response also includes `model` (text), `tokens` (number) and `cost`
  (number, USD), they are stored in `ai_evaluation_logs`. Otherwise the app stores an estimate
  (about 4 characters per token, `AI_PRICE_PER_MTOK_USD`, default 0.60) so `/admin` can show cost per user.
- n8n sometimes wraps the item in an array (`[ {...} ]`); the app accepts that too, and a
  `conf` given as a percent (e.g. `82`) is read as 0.82.

### The n8n workflows

Importable files are in `n8n/`. They use a **Header Auth** credential (header `X-Api-Key`, value =
`N8N_API_KEY`) and an OpenAI-compatible credential for the course model (`qwen36-35b-a3b`).

| File | Trigger | What it does |
| --- | --- | --- |
| `1_SkillSathi_Grade_answer.json` | Webhook `POST /webhook/skillsathi-grade` | Live marking for x1-x3 and s1-s3. A code step picks the rubric and runs rule checks (too short to judge, range names the sheet does not have, missing Lahore condition, not an IF, `>` instead of `>=`, and so on). The model marks against that one rubric, then the rules can cap the verdict. Scored 92-96% on the 24-answer test set. |
| `2_SkillSathi_Weekly_report.json` | Schedule, Mondays 9:00 (Asia/Karachi) | Calls `GET /api/n8n/weekly-stats`, has the model write a short report, posts it to `POST /api/n8n/weekly-report`. Shown on `/admin`. |
| `3_SkillSathi_Certificate_post.json` | Webhook `POST /webhook/skillsathi-share` | Writes a LinkedIn post and a Roman Urdu WhatsApp message for a new certificate. Falls back to a template if it fails. |
| `4_SkillSathi_AI_test_set_A10.json` | Manual | Sends the 24 test answers to the live grading webhook and scores them. |
| `5_SkillSathi_Prompt_comparison.json` | Manual | Old vs rewritten prompt on the same model (54% vs 50%): shows a prompt change alone did not fix accuracy. |
| `6_SkillSathi_Grade_answer_old_v1.json` | (off) | The first grading workflow, kept for comparison. |

The app finds the share webhook by swapping the last part of `N8N_GRADE_URL` for
`skillsathi-share`; set `N8N_SHARE_URL` to override. The two `/api/n8n/*` routes only accept
requests with the right `X-Api-Key`.

All other exercises use the simulated evaluator. It is rule-based, not AI, and every result
it gives is labelled "Simulated marking" in the app and saved with `evaluation_source = demo`.
If `N8N_GRADE_URL` or `N8N_API_KEY` is missing, x1-x3 and s1-s3 also fall back to it, and the
app labels them as simulated, not AI-marked.

## 5. Tests

All need the app running (`npm run build && npm start`, or `npm run dev`).

```bash
BASE_URL=http://localhost:3000 npm run test:e2e         # browser journey, demo or Supabase mode
BASE_URL=http://localhost:3000 npm run test:isolation   # Phase 2: accounts, RLS, isolation (Supabase)
BASE_URL=http://localhost:3000 npm run test:grade       # 24 sample answers -> expected vs actual table
npm run test:grade -- --direct                          # same 24 answers straight to n8n
```

`test:isolation` and `test:grade` read Supabase keys from `.env.local`, create throwaway users
and delete them afterwards. They need "Confirm email" off.

`test:grade` writes `test-results/grade-report.md` with the pass rate, ready to copy into a report.

To test the route's failure handling without real n8n, there is a **mock** (rule-based, not AI):

```bash
MOCK_N8N_KEY=test-key PORT=5679 npm run mock:n8n
N8N_GRADE_URL=http://localhost:5679/webhook/grade N8N_API_KEY=test-key npm start
BASE_URL=http://localhost:3000 MOCK_URL=http://localhost:5679 npm run test:n8n-route
```

## 6. Folder structure

```
content/                 Course content (English + Roman Urdu), separate from UI
  courses/social-media.ts, courses/excel.ts, index.ts, types.ts
src/config/              plans.ts (limits, prices), scoring.ts (XP), marking.ts (n8n slugs, timeout)
src/services/            authService, courseService, progressService, evaluationService, usageService
  demo/store.ts          browser-only storage for demo mode
src/lib/                 i18n, dates/streaks, learning-path rules, Supabase clients
  server/                demo evaluator, n8n client, request auth (server only)
src/app/                 pages: / pricing login signup onboarding
  (app)/                 signed-in pages: dashboard learn progress history profile admin
  api/grade, api/plan    server routes
  auth/callback          email confirmation landing
src/components/          UI: AppShell (sidebar, nav), LessonView, LearningPath, exercise/*, charts ...
src/middleware.ts        refreshes the session, redirects signed-out users to /login
supabase/migrations/     schema + RLS + functions (SQL)
supabase/seed.sql        generated from /content
scripts/                 seed generator, tests, mock n8n
```

## 7. How data is protected

- Course tables are readable by signed-in users only. Learners read exercises through the
  `learner_exercises` view and column grants; `correct_answer`, `evaluation_criteria` and
  `explanation` are not readable from the browser.
- Each learner can read only their own rows. Learners cannot insert or edit submissions,
  progress, XP, streaks, lesson counts, usage, plan or `is_admin`. Those writes happen in
  `record_submission()` (callable only by the service role, from `/api/grade`),
  `complete_lesson()` (checks the learner really answered every exercise), and `/api/plan`.
- Learners may update only their name, language, level, goals, onboarding date and daily goal.
- `review_queue`, `error_log` and `/admin` are admin only.
- XP per exercise is capped at the best verdict earned on it, so re-answering cannot farm XP.

Plans and limits live in `src/config/plans.ts`. "Premium" is a test-mode switch that only
changes `profiles.plan`; no payment is taken.

## Testing (added in Phase 1A)

| Command | What it runs | Needs |
|---|---|---|
| `npm run typecheck` | TypeScript check | nothing |
| `npm test` | 42 unit tests: content checks, code-marked questions, n8n grading code (old vs new), n8n response parsing, AI costs | nothing |
| `npm run test:integration` | 42 tests against a throwaway local stack: every migration on a fresh Postgres, PostgREST, mock n8n. Covers quotas, concurrency, rate limits, recovery, privileges, and the n8n failure test T22 | Postgres binaries in `/usr/lib/postgresql/<version>/bin`; PostgREST is downloaded on first run |
| `npm run stack` | Starts the local stack by hand and prints the env values to run `next dev` against it | same |
| `tests/e2e/local-smoke.ts` | Browser test against the local stack (see the file header) | Chrome, plus `next dev` on the local stack |

GitHub Actions (`.github/workflows/ci.yml`) runs the type check, unit tests and integration tests on every push. None of these touch the production Supabase project or the live n8n workflow.
