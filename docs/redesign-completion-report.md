# Curriculum expansion, redesign and personalisation: completion report (staging)

Branch `staging` only. Nothing merged to `main`, no production database, workflow or env changes.

## What was reused, fixed and added

| Area | Status |
| --- | --- |
| Password reset | Fixed in code: `redirectTo`, `/auth/confirm` (token_hash, any device), `/auth/callback` recovery errors, bilingual messages. **Email delivery still needs custom SMTP** (see `docs/password-reset-setup.md`). Not verified end to end. |
| Onboarding | Name → courses loaded from the DB as mascot cards (multi-select) → confidence per course → optional personalisation (skippable). Confidence never gives XP or completion. Editable in Settings; removing a course keeps all work (`active=false`). |
| Global navigation | Sticky nav on every page and lab (Home, Learn, Excel Lab, Design Studio, Marketing Lab, Freelancing Lab, Projects, Weekly, Portfolio; Ask Sathi, light/dark, profile menu). Mobile drawer. Go Back with in-app history and parent fallbacks, hidden on Home. |
| Learn content | 55 lessons in code (`content/learn`): Excel 16 (7 modules), Canva 11 (6), Social Media 14 (6), Freelancing 14 (7). Each has objective, explanation, why it matters, SVG visual, worked example, steps, common mistakes, 2–4 checks, summary and a practice link. |
| Course pages | Learn / Practise / Final Project tabs; learning progress (modules, lessons, completed, remaining, %, current module, Continue); graded practice and certificate kept separate (completion ≠ mastery). |
| Learning ↔ practice | "Learn this concept" drawer on Excel, Design, Marketing and Freelancing activities (work is kept); Mistake Gym links lab mistakes to lessons. |
| Visual design | New palette tokens; home reduced to six sections; course cards with mascots. |
| Themes | Original, Pastel, Minimalist, Vibrant, Bollywood-inspired, Magical Academy; light/dark/system with no flash; saved to the profile. Admin can set the default theme. |
| Mascot and avatars | Original Sathi mascot (6 poses + 4 course variants). Layered SVG avatar builder (Pakistani outfits, hijab, topi, jhumkay, ajrak…), achievement unlocks kept once earned. Shown on home, nav, portfolio, public portfolio and league (own row). |
| Ask Sathi | Global panel + home card. n8n "SkillSathi - Ask Sathi (STAGING)" (published). Only real lessons/pages are linked: the app validates `[[lesson:…]]`/`[[page:…]]` tokens and drops unknown ones. Uses the existing AI reservation, limits and cost logs. |
| Portfolio and CV | Private CV upload (PDF/DOCX ≤ 5 MB, real file-type check, signed links, preview, download, replace, delete, share toggle). CVs are never sent to the AI. |
| Certificates | Real PDF certificates (course and lab capstone) with ID and verify link; capstone completion screen. Eligibility unchanged. |
| Admin Preview | Cookie request + server re-check of `is_admin`; unlocks lessons, ads levels; graded but nothing recorded (no XP, completion, certificates). |
| Admin console | Sidebar sections with real backends and an audit log (see list in commit 53945f2). |

## Database (staging only, applied)

- `20261214000001_onboarding_learn`: `user_courses`, `profiles.preferences`, lab `learn` allowed.
- `20261214000002_cv_files`: private `cvs` bucket, `cv_files`.
- `20261214000003_admin_console`: `admin_audit_log`, `announcements`, `app_settings`, `profiles.suspended`.

Rollbacks are in `supabase/rollback/`.

## n8n and Vercel

- New workflow `iPjgcUPCgp1fCQ4Z` "SkillSathi - Ask Sathi (STAGING)", source in `n8n/src/ask_sathi_workflow.sdk.ts`.
- New preview env (branch `staging`): `N8N_ASK_SATHI_URL`.

## Limitations and manual steps

1. Password reset email needs custom SMTP and the template in `docs/password-reset-setup.md`.
2. League shows avatars only for your own row (other learners' avatars would need the leaderboard function to return them).
3. Avatar unlock flags live in the learner's own preferences, so a technical user could unlock cosmetic items early. No XP or certificates are affected.
4. Freelance proposal XP is still recorded in Admin Preview (other freelance XP is skipped).
5. Production needs the three migrations, the n8n workflow and the env var after approval.
