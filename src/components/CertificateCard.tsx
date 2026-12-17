"use client";
// Shown on a course page. Locked until every Learn lesson is done and every graded practice lesson
// is passed (lib/certRule), then issues a shareable certificate.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Award, Loader2, Lock } from "lucide-react";
import { useCertEligibility } from "./cert/useCertEligibility";
import type { PublicCourse } from "@/lib/types";
import { issueCertificate } from "@/services/leagueService";
import { useApp } from "./AppProvider";

export function CertificateCard({ course }: { course: PublicCourse }) {
  const { p } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<false | "issue" | "write">(false);
  const [err, setErr] = useState<string | null>(null);
  const el = useCertEligibility(course);
  const cc = el.graded;
  const ready = el.ready;
  const titles = course.modules.flatMap((m) => m.lessons.map((l) => l.title));
  const graded = { en: titles.map((x) => x.en).join(", "), ur: titles.map((x) => x.ur).join(", ") };

  async function claim() {
    setBusy("issue");
    setErr(null);
    try {
      const id = await issueCertificate(course.id);
      setBusy("write");
      // Ask n8n to write a share post. If it fails the server stores a template, so carry on either way.
      await fetch("/api/certificate/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      }).catch(() => null);
      router.push(`/learn/${course.slug}/complete`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <section className={`card mt-5 flex flex-wrap items-center gap-4 p-5 ${ready ? "border-gold-300 bg-gold-50" : ""}`} data-testid="certificate-card">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${ready ? "bg-gold-400 text-ink" : "bg-sand text-muted"}`}>
        {ready ? <Award className="h-6 w-6" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-extrabold">{p({ en: "Course certificate", ur: "Course certificate" })}</h2>
        <p className="text-sm text-muted">
          {ready
            ? p({ en: "You finished every lesson and passed all the graded practice. Claim a certificate you can share on LinkedIn or WhatsApp.", ur: "Aap ne saare lessons mukammal kiye aur saari graded practice paas ki. Certificate lein aur LinkedIn ya WhatsApp par share karein." })
            : p({
                en: `Unlocks when you finish all ${el.learn.total} lessons (${el.learn.done} done) and pass all ${cc.total} graded practice ${cc.total === 1 ? "lesson" : "lessons"}: ${graded.en} (${cc.done} done). Lab exercises don't count towards this certificate.`,
                ur: `Saare ${el.learn.total} lessons (${el.learn.done} ho gaye) mukammal karne aur saari ${cc.total} graded practice (${graded.ur}) paas karne par khulta hai (${cc.done} ho gayi). Lab exercises is certificate mein shamil nahi.`,
              })}
        </p>
        {err && <p className="mt-1 text-sm font-semibold text-coral-600">{err}</p>}
      </div>
      {ready && (
        <a href={`/learn/${course.slug}/complete`} className="btn btn-ghost" data-testid="view-completion">{p({ en: "View completion", ur: "Takmeel dekhein" })}</a>
      )}
      {ready && (
        <button className="btn btn-gold" onClick={claim} disabled={!!busy} data-testid="claim-certificate">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {busy === "write"
            ? p({ en: "Writing your post…", ur: "Aap ki post likh rahe hain…" })
            : p({ en: "Get certificate", ur: "Certificate lein" })}
        </button>
      )}
    </section>
  );
}
