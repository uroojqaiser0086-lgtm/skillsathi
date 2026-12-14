# Password reset: what was broken and what to configure

## Root cause

The reset flow called `supabase.auth.resetPasswordForEmail(email)` with no `redirectTo`, and the
Supabase project still uses the **built-in email service**. That service only delivers to members of
the Supabase organisation and is limited to a few emails an hour, so real learners never got the email.
Even when an email did arrive, the link pointed at the Site URL root, which had no recovery handler.

## What the code now does

- `requestPasswordReset` sends `redirectTo = <site>/auth/callback?next=/reset-password?mode=link`.
- `/auth/callback` exchanges the PKCE code (works when the link is opened in the same browser).
- New `/auth/confirm` route verifies a `token_hash` (works on any device, recommended template below).
- `/reset-password` accepts either the 6-digit code or the link, and shows bilingual messages for
  expired or other-browser links (`?error=link`).

## Manual configuration (staging first, then production after approval)

1. **Custom SMTP** (Supabase → Authentication → Emails → SMTP Settings). Without this, emails only
   reach team members. Free options: Resend (3,000 emails/month free, needs a verified domain) or a
   Gmail account with an app password (good enough for a class demo). Type the SMTP password into
   the Supabase dashboard yourself. Never paste it into chat or code.
2. **URL configuration** (Authentication → URL Configuration):
   - Site URL: the deployed URL for that environment.
   - Redirect URLs: add `https://skillsathi-git-staging-skillsaathi1.vercel.app/**`, your production
     domain `/**`, and `http://localhost:3000/**`.
3. **Reset Password email template** (Authentication → Emails → Templates → Reset Password):

   ```html
   <h2>Reset your SkillSathi password</h2>
   <p>Your code is: <strong>{{ .Token }}</strong></p>
   <p>Or open this link on any device:</p>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password?mode=link">Reset password</a></p>
   <p>If you did not ask for this, ignore this email.</p>
   ```
4. Optionally raise the email rate limit (Authentication → Rate Limits) once SMTP is set.

## Status

Not verified end to end. The code paths compile and handle errors, but email delivery depends on the
SMTP step above, which needs a person with dashboard access. Until it is done, do not describe email
recovery as working.
