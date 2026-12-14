// POST /api/freelance/safety  { jobSlug }
// Report a job as suspicious. Reporting a scam listing is correct (XP once per listing);
// reporting a genuine job is recorded with an explanation, so learners calibrate.
import { getJob, isScam } from "@content/freelance";
import { isAdminPreview } from "@/lib/server/preview";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { CONTRACT_XP } from "@/lib/freelance/contract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await readBody(req, 2000);
  if (!b.ok) return b.res;
  const job = typeof b.body.jobSlug === "string" ? getJob(b.body.jobSlug) : undefined;
  if (!job) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const c = await context(req);
  if (!c.ok) return c.res;
  const correct = isScam(job);
  const message = correct
    ? { en: `Well spotted. ${job.scam.lesson.en}`, ur: `Khoob pehchana. ${job.scam.lesson.ur}` }
    : { en: "This one looks genuine: verified payment, a real company, a clear brief and payment through the platform. Report jobs that ask for fees, personal documents, off-platform chat or dishonest work.", ur: "Yeh asli lagti hai: verified payment, asal company, wazeh brief aur platform se payment. Fees, zaati documents, platform se bahar chat ya beimani wale kaam maangne wali jobs report karein." };
  let xpAwarded = 0;
  if (!c.ctx.demo) {
    const { error } = await c.ctx.admin.from("freelance_safety").upsert({ user_id: c.ctx.userId, job_slug: job.slug, action: "reported", correct }, { onConflict: "user_id,job_slug", ignoreDuplicates: true });
    if (error) return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
    if (correct && !(await isAdminPreview(req, c.ctx.admin, c.ctx.userId))) {
      const { data } = await c.ctx.admin.rpc("award_freelance_xp", { p_user_id: c.ctx.userId, p_kind: "safety_spot", p_ref: job.slug, p_xp: CONTRACT_XP.safety });
      xpAwarded = Number(data) || 0;
    }
  }
  return json({ ok: true, correct, message, signs: correct ? job.scam.signs : [], xpAwarded });
}
