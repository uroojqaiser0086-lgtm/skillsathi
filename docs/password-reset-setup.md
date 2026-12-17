# Password reset: how it works and what to configure (updated 17 Dec 2026)

## Root cause of "code expired" on a fresh code

The code and the link in the Supabase reset email are **the same one-time token**. The production auth
logs of 17 Dec show the link being opened by other machines seconds after the email was sent, before
the learner typed the code (times UTC):

| Email requested | Link opened by | Learner typed the code | Result |
|---|---|---|---|
| 13:09:26 | 13:09:50, unknown IP, other Chrome version | 13:10:41 | 403 `otp_expired` |
| 13:12:45 | 13:13:07 unknown IP, 13:13:09 Microsoft mail server (`HEAD`) | (link) 13:13:10 | token not found |
| 13:14:40 | 13:15:01, unknown IP | 13:15:02 | 403 `otp_expired` |

The address is on Microsoft 365 (lums.edu.pk), whose link scanning opens links in incoming mail. A Gmail
learner's code worked 106 seconds after it was requested, so codes were **not** expiring at 60 seconds.
The 60-second number on the page was only the wait before asking for another email, and the app showed
"wrong or expired" for every rejected code.

**The fix that matters is the email template: no link that contains the token.**

## What the app does

- Three steps: email, code (`verifyOtp` type `recovery`), new password (`updateUser`).
- Code validity (`RESET_CODE_TTL_S`, 600 s) and resend wait (`RESET_RESEND_S`, 60 s) are separate clocks
  in `src/lib/authRules.ts`. `RESET_CODE_TTL_S` must equal the Supabase setting below.
- Supabase returns `otp_expired` for wrong, replaced, used and expired codes alike. The app uses the time
  the code was sent: under 10 minutes it says "Incorrect verification code", after that "has expired".
- If Supabase refuses a resend, the page shows Supabase's own remaining seconds.

## Supabase dashboard settings (staging and production)

Projects: staging `zyehbngbgboaouvnhves`, production `wlrgjhhzytosiysrckmn`.

1. **Authentication > Emails > Templates > Reset password.** Subject `Your SkillSathi password reset code`.
   Replace the whole body:

   ```html
   <h2>Reset your SkillSathi password</h2>
   <p>Your verification code is:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Type it on the SkillSathi reset page. It works for 10 minutes and only once. A newer code replaces it.</p>
   <p>Aap ka verification code upar hai. Isay SkillSathi ke reset page par likhein. Yeh 10 minute aur sirf ek dafa chalega.</p>
   <p>If you did not ask for this, ignore this email.</p>
   ```

   Do not add `{{ .ConfirmationURL }}` or `{{ .TokenHash }}`: mail scanners open them and use up the code.
2. **Authentication > Sign In / Providers > Email > Email OTP Expiration: `600`.** This one setting is
   shared by sign-up confirmation, email change and magic-link codes, so those also last 10 minutes.
   Change the "expires in" wording in the Confirm signup template to 10 minutes as well.
3. **Authentication > Emails > SMTP Settings:** custom SMTP stays on. Minimum interval per user: 60 seconds.

The sign-up email has the same weakness if its template carries a link: a scanner can confirm the
account first, and the code then looks wrong (logging in still works). Removing that link fixes it too.

## Check after changing the settings

Use a Microsoft 365 address and a Gmail address: request a code, wait 2 minutes, type it, set a new
password, log out and log in with it. In Auth logs there should be no `GET /verify` after `/recover`.
