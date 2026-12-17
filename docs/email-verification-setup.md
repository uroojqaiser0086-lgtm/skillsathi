# Email verification setup (17 Dec 2026)

## What was wrong

Sign-up never sent a verification email. In **both** Supabase projects the Auth setting
**"Confirm email" is off**, so every new account is confirmed the moment it is created
(`email_confirmed_at` equals `created_at` for every user, and `confirmation_sent_at` is empty).
Staging was switched off on 8 Dec so QA accounts could be made; production has never had it on.

The app side was already built: after sign-up the learner sees "Check your email" and types the
6-digit code (with **Resend**, a 60-second cooldown, and clear messages for wrong or expired
codes). It only shows when Supabase says the account still needs confirming.

## What changed in the app (staging)

- A confirmation **link** (from the email) now lands on `/onboarding?verified=1`, which shows
  "Your email is verified. Welcome to SkillSathi!".
- An expired, used or broken link goes to `/login?error=verify`, which explains the problem in
  English or Roman Urdu and offers **Send a new verification email**.
- Logging in with an unverified email still sends a fresh code and asks for it.
- Existing accounts are untouched: they are already confirmed, so nothing changes for them.

## Steps for the group (Supabase dashboard)

Do these for **staging first** (project `zyehbngbgboaouvnhves`), test, then repeat for
**production** (project `wlrgjhhzytosiysrckmn`) after the group approves.

1. **Authentication → Sign In / Providers → Email**
   - Turn **Confirm email** ON.
   - Email OTP length: **6**. Email OTP expiry: **600** seconds (shared with password reset, see password-reset-setup.md).
   - Save.
2. **Authentication → URL Configuration**
   - Site URL:
     - staging: `https://skillsathi-git-staging-skillsaathi1.vercel.app`
     - production: `https://skillsathi-seven.vercel.app`
   - Redirect URLs (add both lines in each project):
     - `<the site URL above>/auth/callback**`
     - `<the site URL above>/auth/confirm**`
   - Save.
3. **Authentication → Emails → SMTP Settings**: custom SMTP must stay ON
   (smtp.gmail.com, port 465, user `skillsathi.team@gmail.com`, sender name SkillSathi). Without
   custom SMTP Supabase only sends a few emails an hour, and only to team addresses.
4. **Authentication → Emails → Templates → Confirm signup**
   - Subject: `Your SkillSathi verification code`
   - Body (paste as the whole message):

     ```html
     <h2>Welcome to SkillSathi!</h2>
     <p>Your verification code is:</p>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Type it on the sign-up page, or click the button below. The code expires in 10 minutes.</p>
     <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/onboarding">Verify my email</a></p>
     <p>If you didn't sign up for SkillSathi, you can ignore this email.</p>
     ```
   - Save.
5. **Test with a real inbox** (each person, their own email):
   - Sign up on the site. The page should say "Check your email".
   - The email arrives from SkillSathi (check spam). Type the code: you land on the welcome
     steps. Or click **Verify my email**: you land on the welcome steps with "Your email is
     verified".
   - Click the same link again: the login page says the link is invalid or expired and offers a
     new email.
   - Log in with an account you never verified: a new code is sent and the code screen opens.

Note for marking day: with Confirm email ON, the instructors' new accounts need a real inbox.
The test accounts on the cover page should be created and verified before hand-in.
