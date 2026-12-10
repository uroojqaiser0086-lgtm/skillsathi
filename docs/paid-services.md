# Paid services: what SkillSathi would need (investigation only)

Checked 12 December 2026 on each provider's own pricing pages and docs. Prices are in USD before tax. PKR uses the app's practice rate of Rs 280 per USD, so treat it as a rough guide. **Nothing here has been bought or connected.**

## Summary

| Service | Plan we'd need | Price | Priority | Why |
|---|---|---|---|---|
| Vercel (hosting) | Pro | $20/month platform fee: 1 deploying seat and $20 of usage credit included. Extra Owner/Member seats are $20 each | **Essential before any commercial launch** | Hobby is for personal, non-commercial use only. Any paid plan or launch with paying users needs Pro. Pro also comes with a free domain for the first year. |
| Supabase (database, login, storage) | Pro, one org with staging and production | $25/month plan. Each project uses Micro compute at about $10/month, and the plan includes $10 of compute credit. So 2 projects come to about **$35/month** (Rs ~9,800) | **Essential before real users** | Free projects pause after 1 week with no activity. Free also caps you at 2 active projects, a 500 MB database and 1 GB of file storage, with no automatic backups. Pro projects never pause and get 7 days of backups, 8 GB of disk and 100 GB of file storage. That storage is what real image uploads in the Freelancing Lab and Design Studio would use. |
| Sentry (error alerts) | Developer (free) | $0: 1 user, 5,000 errors/month. Team plan is $26/month (billed annually) if more people need alerts | Recommended, free tier only | Tells us when a page crashes for a learner. Only one teammate gets alerts on the free plan. |
| Resend (email) | Free | $0: 3,000 emails/month, max 100/day, 1 sending domain. Pro is $20/month for 50,000 emails | Optional | Only needed for our own emails, like weekly progress emails or certificate notices. Supabase sends login emails already. |
| n8n | Self-hosted (current) | $0 extra | Not needed | Already running on `n8n.devplusops.com`. |
| AI model | Course-provided Qwen (current) | $0 to the project now | Not needed now | The admin page already shows a "commercial estimate" per AI call, so we can see what a paid API would cost before deciding. Any paid model needs separate approval and its own price check. |

**Minimum to launch for real:** Vercel Pro + Supabase Pro, about **$55/month** (Rs ~15,400) with one Vercel seat. Each extra Vercel teammate who deploys adds $20.

**For the course demo (now):** nothing needs buying. The one risk is the free Supabase project pausing after a week of no use. Opening the app or dashboard during the week prevents that.

## Sources

- Vercel Pro plan: https://vercel.com/docs/plans/pro-plan and https://vercel.com/pricing
- Vercel Hobby, non-commercial only: https://vercel.com/docs/limits/fair-use-guidelines
- Supabase pricing and compute credits: https://supabase.com/pricing and https://supabase.com/docs/guides/platform/billing-faq
- Supabase pausing: https://supabase.com/docs/guides/platform/free-project-pausing
- Sentry plans: https://sentry.io/pricing/
- Resend plans: https://resend.com/pricing and https://resend.com/docs/knowledge-base/what-is-resend-pricing
