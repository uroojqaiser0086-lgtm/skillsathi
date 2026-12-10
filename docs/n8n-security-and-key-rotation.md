# n8n run-history exposure and API key rotation

Found during Phase 1A finalisation (6 December 2026). Status as of 8 December 2026.

## The problem

n8n saves every run of a workflow in its execution history. For webhook workflows that
includes the full incoming request: headers (including `X-Api-Key`, the shared secret the
app uses to call n8n) and the body (the learner's answer). Anyone who can open that n8n
instance can read them. Affected workflows:

| Workflow | Called by | Stores |
|---|---|---|
| SkillSathi - Grade answer (live, `1xU84EtfgAE42RMG`) | app → webhook | key + learner answer |
| SkillSathi - Grade answer (v3.1 STAGING, `NFFlJyCiKwsCqAKs`) | preview app, test set → webhook | key + test answers |
| SkillSathi - Certificate post (live, `x9CINQ39TBXOEWDc`) | app → webhook | key + learner name and course |
| SkillSathi - Weekly report (`zUMUO3fvMg3K84wC`) | schedule | no key (credentials are not written into run data); aggregate stats only |

Because the key has already been stored in old runs, **rotating it is the only way to make
those stored copies useless.** The MCP connection cannot delete old n8n executions.

## Fix (no change to how grading works)

Set each affected workflow to keep **no run data** for successful, failed and manual runs:

| Setting (Workflow settings in n8n) | Value |
|---|---|
| Save successful production executions | Do not save |
| Save failed production executions | Do not save |
| Save manual executions | Do not save |
| Save execution progress | Do not save |

n8n still gives each run an ID, and grade-v3.1 returns it, so the app keeps it as
evidence. Diagnostics live in the app's own structured logs, which are already scrubbed:
- `ai_evaluation_logs`: prompt version, rules fired, forced or capped, verdict, token
  counts, both costs, latency, execution ID; no key, no answer text
- `error_log`: failure kind, latency, request ID and a scrubbed reply snippet with no keys,
  tokens, emails or answer text (tested)

**Applied:** staging grading workflow (8 Dec 2026).
**Waiting for approval:** live Grade answer and live Certificate post. The live change is
only these four settings; nodes, prompts and rubrics are untouched.

## Key rotation procedure

Never paste a key into chat, a document, a commit or a ticket. Generate each new key
yourself, for example in a password manager, or with `openssl rand -hex 32` on your own
computer. Each key needs at least 32 random characters. Use a different key for staging
and production.

Today the staging grading webhook uses the **same** n8n credential as production
("Header Auth account 155"). So staging is separated first; then production is rotated
without affecting staging.

### Part 1: give staging its own key (no effect on production)

1. **n8n → Credentials → Create credential → Header Auth.**
   - Name: `SkillSathi staging key`
   - Header Name: `X-Api-Key`
   - Value: a new random staging key
   - Save. Tell Claude the credential has been created (name only, not the value).
2. **Claude** switches the staging grading workflow's Webhook node to the new credential
   (`setNodeCredential`) and republishes it. The live workflow is not touched.
3. **Vercel → skillsathi → Settings → Environment Variables:** find `N8N_API_KEY` with
   environment **Preview**, branch **phase-1a**, and edit it.
   - Value: the same staging key
   - Type: Sensitive
   - Save.
4. Redeploy the latest `phase-1a` preview (Deployments → latest phase-1a → ⋯ → Redeploy).
5. **Check:** answer one AI question on the preview. Claude confirms it was marked, and that
   n8n saved no run data.

### Part 2: rotate the production key (needs approval; schedule a quiet time)

Grading and certificate posts check the incoming key with the credential
"Header Auth account 155". The weekly report sends the same key to the app; check in n8n
which credential its HTTP nodes use (Credentials → "Header Auth account 155" → Usage). The
app checks the same value in `N8N_API_KEY`. Change all of them together. Learners see the friendly "could not mark, try again" message for the minute in
between, and lose no quota or XP (tested as T22).

1. Generate a new production key.
2. **Vercel → Environment Variables:** edit `N8N_API_KEY` for **Production**.
   - Value: new production key
   - Type: Sensitive
   - Save. It takes effect only after a redeploy.
3. **Vercel → Deployments →** the current production deployment → ⋯ → **Redeploy**. Wait
   until it is Ready.
4. **Immediately:** n8n → Credentials → **Header Auth account 155** → Value: the same new
   production key → Save. All three workflows use it straight away.
5. **Check:**
   - answer one AI question on the live site
   - claim or reshare a certificate if available
   - optionally run the Weekly report workflow once
6. Old runs still holding the old key are now harmless. You can also delete old
   executions of the live workflows in n8n (Executions → select all → Delete).

### If something goes wrong

- **Grading fails after Part 2:** the two values don't match. Re-enter the same key in
  both places (step 2 then step 4) and redeploy.
- **Rolling back the key change:** put the previous value back in both places. This
  isn't recommended, because the old key is exposed.

## Change log (configuration outside the code)

These changes live in dashboards, not in code, so they are recorded here. No key values are
ever written in this repo.

| Date (PKT) | Where | Change | By |
|---|---|---|---|
| 2026-12-08 | Supabase staging | Auth: Confirm email turned off (staging only) | Claude, verified |
| 2026-12-08 | Vercel, Preview `phase-1a` | `SUPABASE_SERVICE_ROLE_KEY` added (staging secret key, Sensitive) | Team member |
| 2026-12-08 | n8n staging workflow `NFFlJyCiKwsCqAKs` | Settings: success, error and manual runs not saved | Claude |
| 2026-12-08 | n8n credentials | New Header Auth credential **SkillSathi staging key** (`idfcyCiSIoBq3l5V`), header `X-Api-Key` | Team member (value), Claude (fields) |
| 2026-12-08 | n8n staging workflow `NFFlJyCiKwsCqAKs` | Webhook auth switched from *Header Auth account 155* to *SkillSathi staging key*; republished (version `3ef80bda`) | Claude |
| 2026-12-08 | Vercel, Preview `phase-1a` | `N8N_API_KEY` set to the new staging key (stray line break removed before saving) | Team member (value), Claude (save) |
| 2026-12-08 | Vercel, Preview | The 5 staging variables moved from branch `phase-1a` to branch `staging` (scope only, no values changed) | Claude |
| 2026-12-09 | n8n | New workflow *SkillSathi - Marketing Mentor (STAGING)* (`Mb1zIqmx6QbsC4ad`): SkillSathi staging key, Course model, no run history; published | Claude |
| 2026-12-09 | Vercel, Preview `staging` | `N8N_MENTOR_URL` added (plain; staging Mentor webhook) | Claude |
| 2026-12-09 | Supabase staging | Migration `marketing_lab` (lab_runs, record_lab_run, league with Lab XP) | Claude |
| 2026-12-10 | n8n | New workflow *SkillSathi - Freelancing Mentor (STAGING)* (`GNPDwC4rh3i5HdpO`, prompt fl-mentor-v1): SkillSathi staging key, Course model, no run history; published | Claude |
| 2026-12-10 | Vercel, Preview `staging` | `N8N_FREELANCE_MENTOR_URL` added (plain; staging Freelancing Mentor webhook) | Claude |
| 2026-12-10 | Supabase staging | Migration `freelancing_lab` (6 freelance_* tables, record_freelance_proposal, award_freelance_xp, league with Freelancing Lab XP) | Claude |
| 2026-12-10 | n8n | New workflow *SkillSathi - Excel Mentor (STAGING)* (`l0fBZzP9gGt15GVG`, prompt xl-mentor-v1): SkillSathi staging key, Course model, no run history; published | Claude |
| 2026-12-10 | Vercel, Preview `staging` | `N8N_EXCEL_MENTOR_URL` added (plain; staging Excel Mentor webhook) | Claude |
| 2026-12-10 | Supabase staging | Migration `practice_labs` (practice_attempts, practice_xp, record_practice_attempt, league with practice XP) | Claude |
| 2026-12-10 | n8n | New workflow *SkillSathi - Design Mentor (STAGING)* (`xOX8PXydUyk0vOS6`, prompt ds-mentor-v1, sends an optional page image): SkillSathi staging key, Course model, no run history; published. One manual vision test run (red/blue test image, answered correctly) before history was switched off | Claude |
| 2026-12-10 | Vercel, Preview `staging` | `N8N_DESIGN_MENTOR_URL` and `DESIGN_MENTOR_VISION=1` added (plain) | Claude |


Production (live workflows, *Header Auth account 155*, Vercel Production variables) is
unchanged and waits for approval.
