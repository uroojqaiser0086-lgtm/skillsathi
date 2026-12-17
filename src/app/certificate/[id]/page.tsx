// Public, shareable course certificate. Anyone with the link can view it.
import { CertQr } from "@/components/cert/CertQr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, BadgeCheck } from "lucide-react";
import { CertificateShare } from "@/components/CertificateShare";
import { Logo } from "@/components/Logo";
import { isSupabaseMode } from "@/lib/mode";
import { createServerSupabase } from "@/lib/supabase/server";
import { certKind, certShareText, certWording } from "@/lib/certRule";
import { learnFor } from "@content/learn";

const learnCount = (slug: string) => learnFor(slug)?.modules.reduce((a, m) => a + m.lessons.length, 0) ?? 0;

export const dynamic = "force-dynamic";

type Cert = { id: string; full_name: string; course_name: { en: string; ur: string }; course_slug: string; score: number | null; lessons: number; issued_at: string; rule?: string | null; share_text: { linkedin: string; whatsapp: string; source: string } | null };

async function load(id: string): Promise<Cert | null> {
  if (!isSupabaseMode || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = await createServerSupabase();
  const { data } = await sb.rpc("get_certificate", { p_id: id });
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Cert) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  if (!c) return { title: "Certificate · SkillSathi" };
  const full = certKind(c.issued_at, c.rule) === "full";
  const title = full ? `${c.full_name} completed ${c.course_name.en} · SkillSathi` : `${c.full_name} passed the ${c.course_name.en} graded practice · SkillSathi`;
  return { title, description: `SkillSathi certificate for ${c.course_name.en}.`, openGraph: { title, type: "website" } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  const kind = certKind(c.issued_at, c.rule);
  const w = certWording(kind, c.lessons, learnCount(c.course_slug));
  // share text is worded from the rule at display time, so older stored captions can't over-claim
  const share = { ...certShareText(kind, c.full_name.split(" ")[0], c.course_name.en, c.lessons, c.score), source: "template" };
  const date = new Date(c.issued_at).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="min-h-screen bg-cream px-4 py-8 sm:py-12 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex justify-center print:hidden">
          <Logo />
        </div>
        <article className="relative overflow-hidden rounded-[1.75rem] border-4 border-jade-700 bg-white p-2 shadow-xl print:shadow-none" data-testid="certificate">
          <div className="jaali-light rounded-[1.4rem] border-2 border-gold-300 px-6 py-10 text-center sm:px-12 sm:py-14">
            <Award className="mx-auto h-14 w-14 text-gold-500" aria-hidden />
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.3em] text-jade-700">{kind === "full" ? "Certificate of completion" : "Certificate of achievement"}</p>
            <p className="mt-6 text-muted">This certifies that</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold text-ink sm:text-5xl" data-testid="certificate-name">
              {c.full_name}
            </h1>
            <p className="mt-4 text-muted" data-testid="certificate-line">{w.line}</p>
            <h2 className="mt-2 text-2xl font-extrabold text-jade-700 sm:text-3xl" data-testid="certificate-course">
              {c.course_name.en}
            </h2>
            <p className="mt-1 text-sm text-muted">{c.course_name.ur}</p>

            <div className="mx-auto mt-8 grid max-w-md grid-cols-3 divide-x-2 divide-line rounded-2xl border-2 border-line">
              <div className="p-3">
                <p className="font-display text-2xl font-extrabold">{c.lessons}/{c.lessons}</p>
                <p className="text-xs font-semibold text-muted">{w.lessonsLabel}</p>
              </div>
              <div className="p-3">
                <p className="font-display text-2xl font-extrabold">{c.score ?? "-"}%</p>
                <p className="text-xs font-semibold text-muted">Average score</p>
              </div>
              <div className="p-3">
                <p className="font-display text-base font-extrabold leading-8">{date}</p>
                <p className="text-xs font-semibold text-muted">Issued</p>
              </div>
            </div>

            <p className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-jade-50 px-3 py-1 text-xs font-bold text-jade-700">
              <BadgeCheck className="h-4 w-4" aria-hidden /> Verified by SkillSathi · ID {c.id.slice(0, 8).toUpperCase()}
            </p>
          <CertQr path={`/certificate/${c.id}`} />
          </div>
        </article>
        <div className="mt-6 flex justify-center print:hidden"><a href={`/certificate/${c.id}/pdf`} className="btn btn-gold" data-testid="cert-pdf">Download PDF</a></div>
        <CertificateShare name={c.full_name} course={c.course_name.en} share={share} />
      </div>
    </main>
  );
}
