// Public portfolio page. Shown only when the learner made their portfolio public; read on the
// server with the service role and limited to results (no answers, chats or emails).
import type { AchievementText } from "@/lib/adminConfig";
import { notFound } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/server";
import { isSupabaseMode } from "@/lib/mode";
import { getJob } from "@content/freelance";
import { Logo } from "@/components/Logo";
import { Avatar, sanitizeAvatar } from "@/components/brand/Avatar";
import { PortfolioSections, type PortfolioData } from "@/components/portfolio/PortfolioSections";
import type { Best } from "@/lib/portfolio/report";
import { LAB_META, type Lab } from "@/lib/portfolio/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portfolio · SkillSathi", robots: { index: false } };

export default async function PublicPortfolio({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSupabaseMode || !/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  const admin = createAdminSupabase();
  if (!admin) notFound();
  const { data: pf } = await admin.from("portfolios").select("user_id, headline, bio, hidden, is_public").eq("slug", slug).maybeSingle();
  if (!pf || !pf.is_public) notFound();
  const uid = pf.user_id as string;
  const [prof, att, con, certs, labCerts] = await Promise.all([
    admin.from("profiles").select("full_name, preferences").eq("id", uid).single(),
    admin.from("practice_attempts").select("lab, exercise_id, percent, passed, created_at").eq("user_id", uid).neq("lab", "learn").limit(3000),
    admin.from("freelance_contracts").select("job_slug, stage, rating").eq("user_id", uid).eq("stage", "completed").limit(50),
    admin.from("certificates").select("id, score, issued_at, course:courses(name)").eq("user_id", uid),
    admin.from("lab_certificates").select("id, lab, score, issued_at").eq("user_id", uid),
  ]);
  // A CV appears only if the learner chose to show it; the link is signed and expires in an hour.
  const { data: cvRow } = await admin.from("cv_files").select("path, file_name, shared").eq("user_id", uid).maybeSingle();
  const cvUrl = cvRow?.shared ? (await admin.storage.from("cvs").createSignedUrl(cvRow.path, 3600, { download: cvRow.file_name })).data?.signedUrl ?? null : null;
  const best: Record<string, Best> = {};
  for (const r of att.data ?? []) {
    const b = (best[r.exercise_id] ??= { id: r.exercise_id, lab: r.lab, best: 0, passed: false, attempts: 0, lastAt: r.created_at });
    b.best = Math.max(b.best, r.percent);
    b.passed ||= r.passed;
    b.attempts++;
  }
  const d: PortfolioData = {
    best,
    hidden: pf.hidden ?? [],
    contracts: (con.data ?? []).map((c) => ({ title: getJob(c.job_slug)?.title ?? c.job_slug, rating: c.rating == null ? null : Number(c.rating), earnings: 0 })),
    certificates: [
      ...(certs.data ?? []).map((c) => ({ id: c.id as string, course: (c.course as unknown as { name: { en: string; ur: string } } | null)?.name ?? { en: "Course", ur: "Course" }, score: c.score as number | null, issuedAt: c.issued_at as string })),
      ...(labCerts.data ?? []).map((c) => ({ id: c.id as string, course: { en: `${LAB_META[c.lab as Lab]?.label.en ?? c.lab} capstone`, ur: "" }, score: c.score as number, issuedAt: c.issued_at as string, href: `/certificate/lab/${c.id}` })),
    ],
    freelanceReady: false,
    weeklies: 0,
  };
  const p = (b: { en: string; ur: string }) => b.en;
  return (
    <main className="min-h-screen bg-cream px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Logo href="/" />
        <header className="card p-6">
          <div className="flex items-center gap-4">
            <Avatar config={sanitizeAvatar((prof.data?.preferences as { avatar?: unknown } | null)?.avatar)} size={72} label="Avatar" />
            <h1 className="text-3xl font-extrabold">{prof.data?.full_name ?? "SkillSathi learner"}</h1>
          </div>
          {pf.headline && <p className="mt-1 text-lg font-semibold">{pf.headline}</p>}
          {pf.bio && <p className="mt-2 whitespace-pre-line text-muted">{pf.bio}</p>}
          {cvUrl && (
            <a href={cvUrl} className="btn btn-ghost btn-sm mt-4" rel="nofollow noopener">Download CV</a>
          )}
          <p className="mt-3 text-xs text-muted">Results from SkillSathi practical labs. Businesses and freelance clients are simulated for practice.</p>
        </header>
        <PortfolioSections d={d} p={p} publicView achText={((await admin.from("app_settings").select("value").eq("key", "achievement_text").maybeSingle()).data?.value as AchievementText) ?? {}} />
      </div>
    </main>
  );
}
