# Phase 1B report

Branch `phase-1b` (from the approved `phase-1a`, commit `04163d9`). Tested through the `staging`
branch preview (see "How 1B is tested" below). Production is unchanged.

## Batch 1: wording, email verification check, password reset

### N6. "Jawab durust nahi!"
- `src/lib/i18n.ts`: `incorrect.ur` is now **"Jawab durust nahi!"** (was "Abhi sahi nahi").
  It was the only place the phrase appeared; every verdict display reads it from there.
- English ("Not quite") and the other three verdicts are unchanged. No grading, score or rubric change.
- Tests: `tests/unit/i18n.test.ts` (exact wording, others unchanged) and `tests/e2e/regression/ui4.mjs`
  (a wrong answer in Roman Urdu shows the phrase on a phone screen).

### A2. Forgot password and reset
- **"Forgot password?"** link under the password box on the log-in page.
- **New page `/reset-password`**, three steps, bilingual, same look as sign-up:
  1. Email. The answer is the same whether or not an account exists, so the page can't be used
     to find out who has an account.
  2. Code from the email (6 to 8 digits), with resend after a 60-second wait. A wrong or expired
     code is refused and the next step stays hidden.
  3. New password, typed twice (8 to 72 characters). After saving, every other signed-in device
     is logged out.
- **Why a code and not a link:** it matches the sign-up code step, works when the email is opened
  on a different phone, and a code can only be used once. The new-password step only opens after a
  valid code in the same screen, so a session that is merely logged in can't use this screen to
  change the password.
- Files: `src/lib/authRules.ts` (shared rules, unit tested), `src/services/authService.ts`
  (`requestPasswordReset`, `verifyResetCode`, `setNewPassword`), `src/components/ResetPasswordForm.tsx`,
  `src/app/reset-password/page.tsx`, `src/components/AuthForm.tsx` (link).
- Tests: `tests/unit/authRules.test.ts`; `ui4.mjs` checks the link, the page on a phone, the neutral
  message and that a wrong code is refused. **The full reset with a real code needs a real inbox:**
  manual check M2 below.

### A1 and A3. Email verification check: finding
A read-only check of the live database (8 Dec, no changes):

| Last 30 days on production | Count |
|---|---|
| Sign-ups | 13 |
| Confirmed the instant they signed up | 13 |
| Confirmed later with a code | 0 |
| Never confirmed | 0 |

So **"Confirm email" is off on production**: anyone can sign up with an address they don't own.
The app side is ready (code step, resend with a 60-second wait, no SkillSathi profile until the
email is confirmed, unconfirmed sign-ups deleted after 24 hours). What is missing is the Supabase
setting, and before that, working email sending. Turning on "Confirm email" first would stop every
new sign-up, because the built-in Supabase sender only delivers to the project's team members.

### Batch 1 results
Preview tests on the `staging` branch, run [48025332144](https://github.com/uroojqaiser0086-lgtm/skillsathi/actions/runs/48025332144): **all checks passed**, the full Phase 1A set
(evidence, burst, duplicate, concurrency, T01 to T24, course and feature pages) plus the new
`A2-screen`, `A2-wrong-code`, `N6` and `JS-1B`. Unit tests 50/50. The run first confirmed through
the preview's security header that it talks to the staging database only.

Note from the run before (48022519331): one AI reply out of about 170 that day came back in the
wrong format. The app returned a 502, gave the reserved answer back to the learner, and still
counted it towards the 6-a-minute limit, as designed. The burst test now checks the limiter
rather than the model.

## Manual steps (need your approval for production; you type any password yourself)

Do these **on staging first**, run M1 and M2, then repeat on production after approval.

1. **Authentication → Emails → SMTP Settings:** turn on custom SMTP. Host `smtp.gmail.com`, port `465`,
   your Gmail address as username and sender, sender name `SkillSathi`, and a Google app password
   (Google account → Security → 2-Step Verification → App passwords). You type the password.
2. **Authentication → Emails → Templates → "Confirm signup":**
   - Subject: `Your SkillSathi verification code`
   - Body:
     ```html
     <h2>Welcome to SkillSathi</h2>
     <p>Your verification code is:</p>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Type it on the sign-up screen. It expires in 1 hour.</p>
     <p>Aap ka verification code upar likha hai. Isay sign-up screen par likhein. Yeh 1 ghante mein expire ho jayega.</p>
     <p>If you did not sign up, ignore this email.</p>
     ```
3. **Authentication → Emails → Templates → "Reset password":**
   - Subject: `Your SkillSathi password reset code`
   - Body:
     ```html
     <h2>Reset your SkillSathi password</h2>
     <p>Your reset code is:</p>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Type it on the reset screen. It expires in 1 hour and works once.</p>
     <p>Aap ka reset code upar likha hai. Isay reset screen par likhein. Yeh 1 ghante mein expire ho jayega aur sirf ek dafa chalega.</p>
     <p>If you did not ask for this, ignore this email. Your password stays the same.</p>
     ```
4. **Authentication → Sign In / Providers → Email:**
   - turn on **Confirm email**
   - turn on **Secure password change** (a logged-in session must sign in again before changing
     the password through the API)
5. **Authentication → Attack Protection:** turn on **leaked password protection** (A10).

### Manual checks after the steps
- **M1, verification:** sign up with a real inbox. The email arrives with a code; a wrong code is
  refused; resend works after 60 s; the right code opens onboarding; no profile exists before that.
- **M2, reset:** "Forgot password?" → your email → the code arrives → a wrong code is refused → the
  right code → new password → logged in. The same code a second time is refused. The old password no
  longer works, and another browser that was logged in is logged out.

## How 1B is tested
Vercel previews of branches other than `staging` use the **production** database and the live
grading webhook (the shared variables), so they must not be used for testing. On 8 Dec the five
staging variables were moved from branch `phase-1a` to branch `staging` (scope change only, no
values touched, production variables untouched). Work is pushed to `staging` with `[preview-tests]`
in the commit message; the Preview tests workflow first checks that the preview's code points at the
staging database and stops if it finds the production one.
