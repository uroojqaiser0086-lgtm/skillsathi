// The body of a portfolio (used by My Portfolio and the public page). No hooks, so the public
// page can render it on the server. Shows results only: never answers, chats or emails.
import { FloatingDecor } from "../ds/FloatingDecor";
import { EmptyIllustration } from "@/components/brand/EmptyIllustration";
import { AchievementBadge } from "@/components/brand/AchievementBadge";
import type { AchievementText } from "@/lib/adminConfig";
import { withAchievementText } from "@/lib/achievements";
import Link from "next/link";
import { Award, BadgeCheck, Briefcase, Lock, Star } from "lucide-react";
import type { Bi } from "@content/types";
import { CATALOG, LAB_META, type Lab } from "@/lib/portfolio/catalog";
import { achievements, bandLabel, competencies, type Best } from "@/lib/portfolio/report";

export type PortfolioData = {
  best: Record<string, Best>;
  hidden: string[];
  contracts: { title: string; rating: number | null; earnings: number }[];
  certificates: { id: string; course: Bi; score: number | null; issuedAt: string; href?: string }[];
  freelanceReady: boolean;
  weeklies: number;
};

const BAND_CLS = { strong: "bg-emerald-100 text-emerald-800", competent: "bg-sky-100 text-sky-800", developing: "bg-amber-100 text-amber-800", not_started: "bg-slate-100 text-slate-500" };

export function PortfolioSections({ d, p, publicView, onToggleHide, achText }: { d: PortfolioData; p: (b: Bi) => string; publicView?: boolean; onToggleHide?: (id: string) => void; achText?: AchievementText }) {
  const ach = withAchievementText(achievements(d.best, { freelanceReady: d.freelanceReady, fiveStars: d.contracts.filter((c) => (c.rating ?? 0) >= 5).length, weeklies: Object.values(d.best).filter((b) => b.id.startsWith("wk-") && b.passed).length || d.weeklies }), achText);
  const work = CATALOG.filter((c) => (c.kind === "challenge" || c.kind === "capstone") && d.best[c.id]?.passed).filter((c) => !publicView || !d.hidden.includes(c.id));
  const comp = competencies(d.best).filter((c) => c.done > 0);
  const labs = (Object.keys(LAB_META) as Lab[]).map((lab) => {
    const items = CATALOG.filter((c) => c.lab === lab);
    const passed = items.filter((c) => d.best[c.id]?.passed).length;
    return { lab, passed, total: items.length };
  });
  return (
    <div className="space-y-6">
      <section className="card relative isolate overflow-hidden p-5" data-testid="pf-achievements">
        <FloatingDecor variant="achievement" count={5} tone="text-gold-400" />
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><Award className="h-5 w-5 text-gold-600" aria-hidden /> {p({ en: "Achievements", ur: "Kamyabiyan" })}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ach.filter((a) => !publicView || a.earned).map((a) => (
            <div key={a.id} className={`flex items-start gap-3 rounded-xl border p-3 ${a.earned ? "border-gold-300 bg-gold-50" : "border-line"}`} data-testid={`ach-${a.id}`}>
              <AchievementBadge id={a.id} earned={a.earned} size={44} />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold">{p(a.title)} <span className="sr-only">{a.earned ? p({ en: "(earned)", ur: "(hasil)" }) : p({ en: "(not yet earned)", ur: "(abhi nahi mila)" })}</span>{a.earned ? <BadgeCheck className="h-4 w-4 shrink-0 text-jade-600" aria-hidden /> : null}</p>
                <p className="mt-0.5 text-sm text-muted">{p(a.body)}</p>
              </div>
            </div>
          ))}
          {publicView && !ach.some((a) => a.earned) && <div className="sm:col-span-2 lg:col-span-3"><EmptyIllustration compact pose="think" title={p({ en: "No achievements yet", ur: "Abhi koi kamyabi nahi" })} /></div>}
        </div>
      </section>

      <section className="card p-5" data-testid="pf-competency">
        <h2 className="text-xl font-extrabold">{p({ en: "Competency report", ur: "Competency report" })}</h2>
        <p className="mt-1 text-sm text-muted">{p({ en: "Average best score in practical exercises for each skill. Strong = 80%+ over at least two exercises; Competent = 60%+ with two exercises passed (one, if only one teaches the skill).", ur: "Har skill ki practical exercises mein ausat behtareen score. Mazboot = kam az kam do mein 80%+; Qabil = 60%+ aur do exercises paas (ek, agar us skill ki ek hi exercise ho)." })}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {comp.length === 0 && <p className="text-sm text-muted">{p({ en: "Finish a few practical exercises to see your skills here.", ur: "Kuch practical exercises karein, skills yahan nazar aayengi." })}</p>}
          {comp.slice(0, 24).map((c) => (
            <div key={c.skill} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.skill}</span>
              <span className="text-xs text-muted">{c.done}/{c.total}</span>
              <span className="w-10 text-right text-sm font-bold">{c.score}%</span>
              <span className={`rounded px-2 py-0.5 text-xs font-bold ${BAND_CLS[c.band]}`}>{p(bandLabel(c.band))}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5" data-testid="pf-labs">
        <h2 className="text-xl font-extrabold">{p({ en: "Practical labs", ur: "Practical labs" })}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {labs.map((l) => (
            <div key={l.lab} className="rounded-xl border border-slate-200 p-3">
              <p className="text-sm font-bold">{p(LAB_META[l.lab].label)}</p>
              <p className="mt-1 text-2xl font-extrabold">{l.passed}<span className="text-sm font-semibold text-muted">/{l.total}</span></p>
              <p className="text-xs text-muted">{p({ en: "passed", ur: "paas" })}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5" data-testid="pf-work">
        <h2 className="text-xl font-extrabold">{p({ en: "Best work: challenges and capstones", ur: "Behtareen kaam: challenges aur capstones" })}</h2>
        {work.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{p({ en: "Passed challenges and capstones appear here.", ur: "Paas challenges aur capstones yahan aate hain." })}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {work.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="rounded bg-ink px-1.5 py-0.5 text-xs font-bold text-white">{c.kind === "capstone" ? "CAP" : c.code}</span>
                {publicView ? <span className="min-w-0 flex-1 font-semibold">{p(c.title)}</span> : <Link href={c.href} className="min-w-0 flex-1 font-semibold hover:underline">{p(c.title)}</Link>}
                <span className="text-xs text-muted">{p(LAB_META[c.lab].label)}</span>
                <span className="font-bold">{d.best[c.id].best}%</span>
                {!publicView && onToggleHide && (
                  <label className="flex items-center gap-1 text-xs text-muted">
                    <input type="checkbox" checked={!d.hidden.includes(c.id)} onChange={() => onToggleHide(c.id)} /> {p({ en: "Show publicly", ur: "Public dikhayein" })}
                  </label>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(d.contracts.length > 0 || d.certificates.length > 0) && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5" data-testid="pf-contracts">
            <h2 className="flex items-center gap-2 text-xl font-extrabold"><Briefcase className="h-5 w-5" aria-hidden /> {p({ en: "Simulated freelance contracts", ur: "Simulated freelance contracts" })}</h2>
            {d.contracts.length === 0 ? <p className="mt-2 text-sm text-muted">-</p> : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {d.contracts.map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                    {c.rating != null && <span className="flex items-center gap-0.5 font-semibold"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-500" aria-hidden />{c.rating.toFixed(1)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card p-5" data-testid="pf-certificates">
            <h2 className="text-xl font-extrabold">{p({ en: "Certificates", ur: "Certificates" })}</h2>
            {d.certificates.length === 0 ? <p className="mt-2 text-sm text-muted">-</p> : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {d.certificates.map((c) => (
                  <li key={c.id}><Link href={c.href ?? `/certificate/${c.id}`} className="font-semibold hover:underline">{p(c.course)}</Link>{c.score != null ? ` · ${c.score}%` : ""}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
