"use client";
// My Portfolio: achievements, competency report, best work, freelance results and certificates,
// with a private/public switch and a shareable link.
import { myUserId } from "@/lib/myUserId";
import { useEffect, useState } from "react";
import { Avatar } from "../brand/Avatar";
import { CvPanel } from "./CvPanel";
import { Copy, Eye, EyeOff } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { getJob } from "@content/freelance";
import { LAB_META, type Lab } from "@/lib/portfolio/catalog";
import { listContracts, listSafety } from "@/services/contractService";
import { loadAllBest, loadPortfolio, savePortfolio, type PortfolioSettings } from "@/services/portfolioService";
import { useApp } from "../AppProvider";
import { PortfolioSections, type PortfolioData } from "./PortfolioSections";

export function PortfolioView() {
  const { p, profile, appSettings } = useApp();
  const [d, setD] = useState<PortfolioData | null>(null);
  const [s, setS] = useState<PortfolioSettings | null>(null);
  const [form, setForm] = useState({ headline: "", bio: "", slug: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [best, contracts, safety, settings] = await Promise.all([loadAllBest(), listContracts().catch(() => []), listSafety().catch(() => []), loadPortfolio().catch(() => null)]);
        let certificates: PortfolioData["certificates"] = [];
        if (isSupabaseMode) {
          const { data } = await browserSupabase().from("certificates").select("id, score, issued_at, course:courses(name)").eq("user_id", await myUserId()).order("issued_at", { ascending: false });
          certificates = (data ?? []).map((c) => ({ id: c.id as string, course: ((c.course as unknown as { name: { en: string; ur: string } } | null)?.name ?? { en: "Course", ur: "Course" }), score: c.score as number | null, issuedAt: c.issued_at as string }));
          const { data: labCerts } = await browserSupabase().from("lab_certificates").select("id, lab, score, issued_at").eq("user_id", await myUserId());
          for (const c of labCerts ?? []) {
            const l = LAB_META[c.lab as Lab]?.label ?? { en: c.lab, ur: c.lab };
            certificates.push({ id: c.id, course: { en: `${l.en} capstone`, ur: `${l.ur} capstone` }, score: c.score, issuedAt: c.issued_at, href: `/certificate/lab/${c.id}` });
          }
        }
        const done = contracts.filter((c) => c.stage === "completed");
        const ratings = done.map((c) => c.state.review?.rating ?? 0);
        const freelanceReady = done.length >= 1 && ratings.reduce((a, b) => a + b, 0) / Math.max(1, ratings.length) >= 4 && !safety.some((x) => x.action === "applied") && safety.some((x) => x.correct);
        setD({ best, hidden: settings?.hidden ?? [], contracts: done.map((c) => ({ title: getJob(c.jobSlug)?.title ?? c.jobSlug, rating: c.state.review?.rating ?? null, earnings: c.state.earnings?.gross ?? 0 })), certificates, freelanceReady, weeklies: 0 });
        setS(settings);
        setForm({ headline: settings?.headline ?? "", bio: settings?.bio ?? "", slug: settings?.slug ?? "" });
      } catch {
        setErr(true);
      }
    })();
  }, []);

  async function save(patch: Partial<PortfolioSettings>) {
    setBusy(true);
    setMsg(null);
    const r = await savePortfolio(patch);
    setBusy(false);
    if (!r.ok) return setMsg(p(r.message));
    setS(r.settings);
    setForm((f) => ({ ...f, slug: r.settings.slug }));
    setD((x) => (x ? { ...x, hidden: r.settings.hidden } : x));
    setMsg(p({ en: "Saved.", ur: "Save ho gaya." }));
  }

  if (err) return <p className="card p-6">{p({ en: "Couldn't load your portfolio. Refresh to try again.", ur: "Portfolio load nahi hua. Dobara refresh karein." })}</p>;
  if (!d) return <div className="card h-40 animate-pulse" />;
  const passedCount = Object.values(d.best).filter((b) => b.passed).length;
  const url = s?.slug && typeof window !== "undefined" ? `${window.location.origin}/p/${s.slug}` : "";
  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="portfolio-page">
      <h1 className="sr-only">{p({ en: "My Portfolio", ur: "Mera Portfolio" })}</h1>
      <section className="card overflow-hidden" aria-label={p({ en: "How your portfolio looks", ur: "Aap ka portfolio kaisa dikhta hai" })}>
        <div className="jaali h-24 bg-jade-700 sm:h-28" aria-hidden />
        <div className="-mt-12 flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <span className="inline-flex rounded-full border-4 border-[var(--color-white)] bg-[var(--color-white)]"><Avatar config={profile?.preferences?.avatar} size={96} label={p({ en: "Your avatar", ur: "Aap ka avatar" })} /></span>
          <div className="min-w-0 flex-1 sm:pt-12">
            <p className="text-sm font-semibold text-muted">{p({ en: "My Portfolio", ur: "Mera Portfolio" })}</p>
            <p className="text-2xl font-extrabold sm:text-3xl">{profile?.fullName}</p>
            <p className="mt-1 text-muted">{form.headline || p({ en: "Add a headline so visitors know what you do.", ur: "Headline likhein taake log jaanein aap kya karte hain." })}</p>
          </div>
          <ul className="flex flex-wrap gap-2 text-sm" aria-label={p({ en: "Highlights", ur: "Khaas baatein" })}>
            <li className="rounded-full bg-gold-50 px-3 py-1 font-semibold text-gold-700">{passedCount} {p({ en: passedCount === 1 ? "lab exercise passed" : "lab exercises passed", ur: "lab exercises paas" })}</li>
            <li className={`rounded-full px-3 py-1 font-semibold ${s?.isPublic ? "bg-jade-100 text-jade-800" : "bg-sand text-muted"}`}>{s?.isPublic ? p({ en: "Public", ur: "Public" }) : p({ en: "Private", ur: "Private" })}</li>
          </ul>
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <PortfolioSections d={d} p={p} achText={appSettings.achievementText} onToggleHide={(id) => save({ hidden: d.hidden.includes(id) ? d.hidden.filter((x) => x !== id) : [...d.hidden, id] })} />
        </div>
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
      <div className="card p-5" data-testid="pf-settings">
        <h2 className="text-lg font-extrabold">{p({ en: "Profile and sharing", ur: "Profile aur sharing" })}</h2>
        <div className="mt-3 grid gap-3">
          <label className="block text-sm font-semibold">
            {p({ en: "Headline", ur: "Headline" })}
            <input className="input mt-1 w-full" maxLength={120} value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder={p({ en: "e.g. Excel dashboards and Canva posts for small businesses", ur: "maslan: chhote businesses ke liye Excel dashboards aur Canva posts" })} />
          </label>
          <label className="block text-sm font-semibold">
            {p({ en: "Public link name", ur: "Public link ka naam" })}
            <input className="input mt-1 w-full" maxLength={40} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="ayesha-khan" />
          </label>
          <label className="block text-sm font-semibold">
            {p({ en: "Short bio", ur: "Mukhtasar taaruf" })}
            <textarea className="input mt-1 min-h-[72px] w-full" maxLength={600} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" disabled={busy} onClick={() => save({ headline: form.headline, bio: form.bio, ...(form.slug ? { slug: form.slug } : {}) })}>{p({ en: "Save", ur: "Save karein" })}</button>
          <button className="btn btn-ghost inline-flex items-center gap-1.5" disabled={busy} onClick={() => save({ isPublic: !s?.isPublic })} data-testid="pf-visibility">
            {s?.isPublic ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            {s?.isPublic ? p({ en: "Make private", ur: "Private karein" }) : p({ en: "Make public", ur: "Public karein" })}
          </button>
          <span className={`rounded-lg px-2 py-1 text-xs font-bold ${s?.isPublic ? "bg-jade-100 text-jade-800" : "bg-slate-100 text-slate-600"}`}>{s?.isPublic ? p({ en: "Public", ur: "Public" }) : p({ en: "Private", ur: "Private" })}</span>
          {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
        </div>
        {s?.isPublic && url && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">{url}</a>
            <button className="inline-flex items-center gap-1 text-muted hover:text-ink" onClick={() => navigator.clipboard?.writeText(url)}><Copy className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Copy", ur: "Copy" })}</button>
          </p>
        )}
        <p className="mt-2 text-xs text-muted">{p({ en: "The public page shows your name, headline, bio, results, achievements and certificates. It never shows your answers, chats or email.", ur: "Public page par naam, headline, taaruf, nataij, kamyabiyan aur certificates. Aap ke jawab, chats ya email kabhi nahi." })}</p>
      </div>
          <CvPanel />
        </aside>
      </div>
    </div>
  );
}
