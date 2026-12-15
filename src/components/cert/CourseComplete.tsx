"use client";
// Course completion screen: Sathi celebrates, a summary of what was completed, the skills covered,
// and a prominent Download Certificate button. Eligibility is unchanged (every graded lesson done);
// passing the course's final project shows as an extra distinction.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, CheckCircle2, Download, ExternalLink, Loader2, Star } from "lucide-react";
import { learnFor } from "@content/learn";
import { courseMeta } from "@/lib/courseMeta";
import { isSupabaseMode } from "@/lib/mode";
import { courseCompletion } from "@/lib/path";
import { browserSupabase } from "@/lib/supabase/client";
import type { PublicCourse } from "@/lib/types";
import { issueCertificate } from "@/services/leagueService";
import { loadLearnDone } from "@/services/learnService";
import { useApp } from "../AppProvider";
import { Sathi, sathiFor } from "../brand/Sathi";

const FINAL: Record<string, string> = { "excel-for-work": "xl-capstone", "canva-small-business": "ds-capstone", "social-media-management": "mk-capstone" };

export function CourseComplete({ course }: { course: PublicCourse }) {
  const { p, progress, user } = useApp();
  const cc = courseCompletion(course, progress);
  const ready = cc.total > 0 && cc.done >= cc.total;
  const meta = courseMeta(course.slug);
  const learn = learnFor(course.slug);
  const learnTotal = learn?.modules.reduce((a, m) => a + m.lessons.length, 0) ?? 0;
  const [learnDone, setLearnDone] = useState(0);
  const [certId, setCertId] = useState<string | null | undefined>(undefined);
  const [distinction, setDistinction] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const ids = new Set(learn?.modules.flatMap((m) => m.lessons.map((l) => l.id)) ?? []);
    loadLearnDone().then((s) => setLearnDone([...s].filter((x) => ids.has(x)).length)).catch(() => {});
    if (!isSupabaseMode || !user) return setCertId(null);
    const sb = browserSupabase();
    sb.from("certificates").select("id").eq("course_id", course.id).eq("user_id", user.id).maybeSingle().then(({ data }) => setCertId(data?.id ?? null));
    const fin = FINAL[course.slug];
    if (fin) sb.from("practice_attempts").select("id").eq("user_id", user.id).eq("exercise_id", fin).eq("passed", true).limit(1).then(({ data }) => setDistinction(Boolean(data?.length)));
  }, [course.id, course.slug, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function claim() {
    setBusy(true);
    setErr(null);
    try {
      const id = await issueCertificate(course.id);
      await fetch("/api/certificate/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
      setCertId(id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }

  if (!ready)
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <Sathi pose="support" course={sathiFor(course.slug)} size={110} title="" aria-hidden />
        <h1 className="mt-3 text-2xl font-extrabold">{p({ en: "Almost there!", ur: "Bas thora sa reh gaya!" })}</h1>
        <p className="mt-2 text-muted">{p({ en: `Complete all ${cc.total} graded practice lessons to finish ${course.name.en} (${cc.done} done).`, ur: `${course.name.ur} mukammal karne ke liye saare ${cc.total} graded practice lessons mukammal karein (${cc.done} ho gaye).` })}</p>
        <Link href={`/learn/${course.slug}`} className="btn btn-primary mt-5">{p({ en: "Back to the course", ur: "Course par wapas" })}</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-5" data-testid="course-complete">
      <section className="card overflow-hidden p-0 text-center">
        <div className="bg-gold-50 px-6 pb-6 pt-8">
          <Sathi pose="celebrate" course={sathiFor(course.slug)} size={140} title="" aria-hidden />
          <p className="mt-2 text-sm font-bold uppercase tracking-wide text-gold-700">{p({ en: "Course complete", ur: "Course mukammal" })}</p>
          <h1 className="mt-1 text-3xl font-extrabold">{p({ en: `Mubarak ho! You finished ${course.name.en}`, ur: `Mubarak ho! Aap ne ${course.name.ur} mukammal kar liya` })}</h1>
          {distinction && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-gold-200 px-3 py-1 text-sm font-bold text-gold-800"><Star className="h-4 w-4" aria-hidden /> {p({ en: "With distinction: final project passed", ur: "Imtiyaz ke saath: final project paas" })}</p>}
        </div>
        <div className="grid gap-3 p-6 sm:grid-cols-3">
          <div className="rounded-xl bg-sand/60 p-3"><p className="text-xs font-bold uppercase text-muted">{p({ en: "Graded lessons", ur: "Graded lessons" })}</p><p className="text-2xl font-extrabold">{cc.done}/{cc.total}</p></div>
          <div className="rounded-xl bg-sand/60 p-3"><p className="text-xs font-bold uppercase text-muted">{p({ en: "Learn lessons", ur: "Learn lessons" })}</p><p className="text-2xl font-extrabold">{learnDone}/{learnTotal}</p></div>
          <div className="rounded-xl bg-sand/60 p-3"><p className="text-xs font-bold uppercase text-muted">{p({ en: "Completion", ur: "Takmeel" })}</p><p className="text-2xl font-extrabold">{cc.pct}%</p></div>
        </div>
      </section>

      {meta.skills.length > 0 && (
        <section className="card p-6">
          <h2 className="text-lg font-extrabold">{p({ en: "Skills you practised", ur: "Jo skills aap ne seekhin" })}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{meta.skills.map((s) => <li key={s.en} className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-jade-600" aria-hidden /> {p(s)}</li>)}</ul>
        </section>
      )}

      <section className="card flex flex-wrap items-center gap-4 border-gold-300 p-6">
        <Award className="h-10 w-10 text-gold-500" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">{p({ en: "Your certificate", ur: "Aap ka certificate" })}</h2>
          <p className="text-sm text-muted">{p({ en: "A PDF with your name, the course, the date and a verification link.", ur: "PDF jis mein aap ka naam, course, tareekh aur verification link hai." })}</p>
          {err && <p className="mt-1 text-sm font-semibold text-coral-600">{err}</p>}
        </div>
        {certId === undefined ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted" aria-hidden />
        ) : certId ? (
          <div className="flex flex-wrap gap-2">
            <a href={`/certificate/${certId}/pdf`} className="btn btn-gold" data-testid="download-certificate"><Download className="h-4 w-4" aria-hidden /> {p({ en: "Download certificate", ur: "Certificate download" })}</a>
            <Link href={`/certificate/${certId}`} className="btn btn-ghost"><ExternalLink className="h-4 w-4" aria-hidden /> {p({ en: "View, print and share", ur: "Dekhein, print aur share" })}</Link>
          </div>
        ) : (
          <button className="btn btn-gold" onClick={claim} disabled={busy || !isSupabaseMode} data-testid="claim-certificate-complete">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Award className="h-4 w-4" aria-hidden />} {p({ en: "Get my certificate", ur: "Mera certificate lein" })}
          </button>
        )}
      </section>
      <div className="text-center"><Link href="/dashboard" className="text-sm font-bold text-jade-700 hover:underline">{p({ en: "Back to home", ur: "Home par wapas" })}</Link></div>
    </div>
  );
}
