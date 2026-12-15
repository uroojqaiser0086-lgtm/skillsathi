// Public, shareable capstone certificate for a practical lab. Anyone with the link can view it.
import { CertQr } from "@/components/cert/CertQr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, BadgeCheck } from "lucide-react";
import { CertificateShare } from "@/components/CertificateShare";
import { Logo } from "@/components/Logo";
import { isSupabaseMode } from "@/lib/mode";
import { createAdminSupabase } from "@/lib/supabase/server";
import { catItem, LAB_META, type Lab } from "@/lib/portfolio/catalog";

export const dynamic = "force-dynamic";

type Cert = { id: string; full_name: string; lab: Lab; exercise_id: string; score: number; issued_at: string };

async function load(id: string): Promise<Cert | null> {
  if (!isSupabaseMode || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const admin = createAdminSupabase();
  if (!admin) return null;
  const { data } = await admin.from("lab_certificates").select("id, full_name, lab, exercise_id, score, issued_at").eq("id", id).maybeSingle();
  return (data as Cert) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  if (!c) return { title: "Certificate · SkillSathi" };
  const title = `${c.full_name} passed the ${LAB_META[c.lab]?.label.en ?? c.lab} capstone · SkillSathi`;
  return { title, description: "Capstone certificate for a practical lab on SkillSathi.", openGraph: { title, type: "website" } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = await load((await params).id);
  if (!c) notFound();
  const lab = LAB_META[c.lab]?.label ?? { en: c.lab, ur: c.lab };
  const item = catItem(c.exercise_id);
  const date = new Date(c.issued_at).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" });
  const skills = item?.skills.slice(0, 6) ?? [];
  return (
    <main className="min-h-screen bg-cream px-4 py-8 sm:py-12 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex justify-center print:hidden">
          <Logo />
        </div>
        <article className="relative overflow-hidden rounded-[1.75rem] border-4 border-gold-500 bg-white p-2 shadow-xl print:shadow-none" data-testid="lab-certificate">
          <div className="jaali-light rounded-[1.4rem] border-2 border-jade-300 px-6 py-10 text-center sm:px-12 sm:py-14">
            <Award className="mx-auto h-14 w-14 text-gold-500" aria-hidden />
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.3em] text-jade-700">Capstone certificate</p>
            <p className="mt-6 text-muted">This certifies that</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold text-ink sm:text-5xl">{c.full_name}</h1>
            <p className="mt-4 text-muted">passed the practical capstone of</p>
            <h2 className="mt-2 text-2xl font-extrabold text-jade-700 sm:text-3xl">{lab.en}</h2>
            {item && <p className="mt-1 text-sm text-muted">{item.title.en}</p>}
            {skills.length > 0 && <p className="mx-auto mt-4 max-w-lg text-sm">Skills shown: {skills.join(" · ")}</p>}
            <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 divide-x-2 divide-line rounded-2xl border-2 border-line">
              <div className="p-3">
                <p className="font-display text-2xl font-extrabold">{c.score}%</p>
                <p className="text-xs font-semibold text-muted">Score</p>
              </div>
              <div className="p-3">
                <p className="font-display text-base font-extrabold leading-8">{date}</p>
                <p className="text-xs font-semibold text-muted">Issued</p>
              </div>
            </div>
            <p className="mt-6 text-xs text-muted">Marked automatically against explicit rules on realistic, fictional business data.</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-jade-50 px-3 py-1 text-xs font-bold text-jade-700">
              <BadgeCheck className="h-4 w-4" aria-hidden /> Verified by SkillSathi · ID {c.id.slice(0, 8).toUpperCase()}
            </p>
          <CertQr path={`/certificate/lab/${c.id}`} />
          </div>
        </article>
        <div className="mt-6 flex justify-center print:hidden"><a href={`/certificate/lab/${c.id}/pdf`} className="btn btn-gold" data-testid="cert-pdf">Download PDF</a></div>
        <CertificateShare name={c.full_name} course={`${lab.en} capstone`} share={null} />
      </div>
    </main>
  );
}
