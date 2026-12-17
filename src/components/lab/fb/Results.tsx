"use client";
// Simulated campaign performance: Ads Manager style results, the metrics explained, daily
// chart, placement breakdown, campaign quality and the analysis with next steps.
import { useEffect, useState } from "react";
import { sathiBus } from "@/components/nav/sathiBus";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, FlaskConical, HelpCircle, Pencil, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, XCircle, Zap } from "lucide-react";
import { PLACEMENTS, type Bi, type FbCampaignConfig, type LabBusiness, type LabChallenge } from "@content/lab";
import type { Analysis, Verdict } from "@/lib/lab/analyse";
import type { Factors, GoalCheck, SimResult } from "@/lib/lab/simulate";
import { useApp } from "../../AppProvider";
import { fmtNum, fmtPct, fmtPkr } from "../format";

type Props = {
  config: FbCampaignConfig;
  business: LabBusiness;
  challenge: LabChallenge;
  result: SimResult;
  analysis: Analysis;
  goals: GoalCheck[];
  goalMet: boolean;
  xpAwarded: number | null;
  previous: SimResult | null;
  onEdit: () => void;
  onAsk: (q: string) => void;
  onHub: () => void;
  nextHref: string;
};

const FACTOR_NAME: Record<keyof Factors, Bi> = {
  objective: { en: "Objective fits the goal", ur: "Objective goal se milta hai" },
  audience: { en: "Audience targeting", ur: "Audience targeting" },
  creative: { en: "Creative (image or video)", ur: "Creative (image ya video)" },
  copy: { en: "Ad text", ur: "Ad text" },
  budget: { en: "Budget and schedule", ur: "Budget aur schedule" },
  destination: { en: "Destination", ur: "Destination" },
  cta: { en: "Button", ur: "Button" },
  placements: { en: "Placements", ur: "Placements" },
};

const VERDICT_TONE: Record<Verdict, string> = { good: "bg-emerald-50 text-emerald-800 border-emerald-200", ok: "bg-amber-50 text-amber-900 border-amber-200", poor: "bg-red-50 text-red-800 border-red-200" };

export function Results(props: Props) {
  const { config, business, challenge, result: r, analysis: a, goals, goalMet, xpAwarded, previous, onEdit, onAsk, onHub, nextHref } = props;
  const { p } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  // Sathi reacts to the outcome: celebrate when the goal is met, a short sad face otherwise
  useEffect(() => sathiBus.emit(goalMet ? "celebrate" : "sad"), [r, goalMet]);
  const conv = p(business.conversionName);

  const metrics: { key: string; label: Bi; value: string; help: Bi; prev?: number; cur?: number; lowerBetter?: boolean }[] = [
    { key: "spend", label: { en: "Amount spent", ur: "Kharch shuda raqam" }, value: fmtPkr(r.spend), help: { en: "What the campaign spent in total. It can be less than the budget if the audience is too small.", ur: "Campaign ka kul kharcha. Agar audience chhoti ho to budget se kam ho sakta hai." } },
    { key: "reach", label: { en: "Reach", ur: "Reach" }, value: fmtNum(r.reach), cur: r.reach, prev: previous?.reach, help: { en: `How many different people saw the ad at least once. ${fmtNum(r.marketReach)} of them were in the business's market (right city, age and gender).`, ur: `Kitne mukhtalif logon ne ad kam az kam ek dafa dekha. In mein se ${fmtNum(r.marketReach)} business ki market mein thay (sahi shehar, umar aur gender).` } },
    { key: "impressions", label: { en: "Impressions", ur: "Impressions" }, value: fmtNum(r.impressions), help: { en: "How many times the ad was shown in total, including repeat views.", ur: "Ad kul kitni dafa dikhaya gaya, dobara dekhne samet." } },
    { key: "frequency", label: { en: "Frequency", ur: "Frequency" }, value: r.frequency.toFixed(2), cur: r.frequency, prev: previous?.frequency, lowerBetter: true, help: { en: "Impressions ÷ reach: the average number of times each person saw the ad. Above about 3, people get tired of it.", ur: "Impressions ÷ reach: har shakhs ne ausatan ad kitni dafa dekha. Taqreeban 3 se upar log tang aa jaate hain." } },
    { key: "clicks", label: { en: "Link clicks", ur: "Link clicks" }, value: fmtNum(r.clicks), cur: r.clicks, prev: previous?.clicks, help: { en: "Clicks that took people to your destination.", ur: "Woh clicks jo logon ko aap ki destination tak le gaye." } },
    { key: "ctr", label: { en: "Click-through rate (CTR)", ur: "Click-through rate (CTR)" }, value: fmtPct(r.ctr), cur: r.ctr, prev: previous?.ctr, help: { en: "Link clicks ÷ impressions × 100. Shows how persuasive the ad was for the people who saw it.", ur: "Link clicks ÷ impressions × 100. Dikhata hai ad dekhne walon ke liye kitna qaail karne wala tha." } },
    { key: "cpc", label: { en: "Cost per click (CPC)", ur: "Cost per click (CPC)" }, value: fmtPkr(r.cpc, 2), cur: r.cpc, prev: previous?.cpc, lowerBetter: true, help: { en: "Amount spent ÷ link clicks.", ur: "Kharch ÷ link clicks." } },
    { key: "conversions", label: { en: `Conversions (${conv})`, ur: `Conversions (${conv})` }, value: fmtNum(r.conversions), cur: r.conversions, prev: previous?.conversions, help: { en: `How many ${conv.toLowerCase()} came from the ad.`, ur: `Ad se kitne ${conv} aaye.` } },
    { key: "cvr", label: { en: "Conversion rate", ur: "Conversion rate" }, value: fmtPct(r.conversionRate), cur: r.conversionRate, prev: previous?.conversionRate, help: { en: "Conversions ÷ link clicks × 100. Shows if the right people clicked and the destination made it easy.", ur: "Conversions ÷ link clicks × 100. Dikhata hai sahi log click kar rahe thay aur destination ne kaam aasaan kiya." } },
    { key: "cpa", label: { en: "Cost per acquisition (CPA)", ur: "Cost per acquisition (CPA)" }, value: fmtPkr(r.cpa, 2), cur: r.cpa ?? undefined, prev: previous?.cpa ?? undefined, lowerBetter: true, help: { en: "Amount spent ÷ conversions: what one customer, order or sign-up cost.", ur: "Kharch ÷ conversions: ek customer, order ya sign-up kitne ka para." } },
    {
      key: "roas",
      label: { en: "Return on ad spend (ROAS)", ur: "Return on ad spend (ROAS)" },
      value: r.roas.toFixed(2),
      cur: r.roas,
      prev: previous?.roas,
      help:
        business.conversionKind === "purchase"
          ? { en: `Revenue ÷ amount spent. Sales revenue was ${fmtPkr(r.revenue)} (orders × average order of ${fmtPkr(business.aov)}). ROAS 3 means PKR 3 back for every PKR 1 spent.`, ur: `Aamdani ÷ kharch. Sales ki aamdani ${fmtPkr(r.revenue)} thi (orders × ausat order ${fmtPkr(business.aov)}). ROAS 3 ka matlab har PKR 1 par PKR 3 wapas.` }
          : { en: `Estimated value ÷ amount spent. Each lead is worth about ${fmtPkr(business.leadValue)} to this business, so the value was ${fmtPkr(r.revenue)}.`, ur: `Andaazan qeemat ÷ kharch. Is business ke liye har lead taqreeban ${fmtPkr(business.leadValue)} ki hai, is liye qeemat ${fmtPkr(r.revenue)} thi.` },
    },
  ];

  return (
    <div className="space-y-4" data-testid="results">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-slate-900">{p({ en: "Campaign results", ur: "Campaign ke nataij" })}</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800" data-testid="simulated-badge">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Simulated data, not real Facebook results", ur: "Simulated data, asal Facebook nataij nahi" })}
          </span>
        </div>
        {goals.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2" data-testid="goal-results">
            {goals.map((g, i) => (
              <li key={i} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold ${g.met ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                {g.met ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
                {p(g.label)}: {g.actual === null ? "–" : Number.isInteger(g.actual) ? fmtNum(g.actual) : g.actual.toFixed(2)}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          {goalMet && <span className="font-extrabold text-emerald-700">{p({ en: "Challenge complete!", ur: "Challenge mukammal!" })}</span>}
          {xpAwarded !== null && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-gold-100 px-2 py-0.5 font-bold text-gold-700" data-testid="xp-awarded">
              <Zap className="h-4 w-4" aria-hidden /> +{xpAwarded} XP
            </span>
          )}
          {xpAwarded === 0 && <span className="text-slate-500">{p({ en: "You've already earned the XP for this challenge.", ur: "Is challenge ka XP aap pehle le chuke hain." })}</span>}
          {r.underDelivered && <span className="font-bold text-amber-800">{p({ en: "Could not spend the full budget: audience too small.", ur: "Poora budget kharch nahi ho saka: audience bohat chhoti." })}</span>}
        </div>

        {goalMet && (
          // a full load, so the next challenge starts with a clean campaign
          <a href={nextHref} className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 sm:w-auto sm:max-w-sm" data-testid="next-module">
            {p({ en: "Continue to next module", ur: "Agle module par jayein" })} →
          </a>
        )}

        {/* Ads Manager style row */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">{p({ en: "Campaign", ur: "Campaign" })}</th>
                <th className="py-2 pr-3 font-semibold">{p({ en: "Delivery", ur: "Delivery" })}</th>
                <th className="py-2 pr-3 text-right font-semibold">{p({ en: "Results", ur: "Results" })}</th>
                <th className="py-2 pr-3 text-right font-semibold">{p({ en: "Cost per result", ur: "Har nateeje ki laagat" })}</th>
                <th className="py-2 pr-3 text-right font-semibold">{p({ en: "Amount spent", ur: "Kharch" })}</th>
                <th className="py-2 text-right font-semibold">{p({ en: "Ends", ur: "Khatam" })}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="py-2 pr-3 font-bold text-[#1b74e4]">{config.campaign.name}</td>
                <td className="py-2 pr-3">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden /> {p({ en: "Completed (simulated)", ur: "Mukammal (simulated)" })}
                  </span>
                </td>
                <td className="py-2 pr-3 text-right">
                  <span className="font-bold">{fmtNum(r.results)}</span>
                  <span className="block text-xs text-slate-500">{p(r.resultName)}</span>
                </td>
                <td className="py-2 pr-3 text-right">{fmtPkr(r.costPerResult, 2)}</td>
                <td className="py-2 pr-3 text-right">{fmtPkr(r.spend)}</td>
                <td className="py-2 text-right">{config.adSet.endDate}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="metrics">
        {metrics.map((m) => {
          const delta = m.prev !== undefined && m.cur !== undefined && m.prev !== 0 ? (m.cur - m.prev) / Math.abs(m.prev) : null;
          const better = delta !== null && (m.lowerBetter ? delta < 0 : delta > 0);
          return (
            <div key={m.key} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-semibold text-slate-500">{p(m.label)}</p>
                <button type="button" aria-label={p({ en: "What does this mean?", ur: "Is ka matlab kya hai?" })} aria-expanded={open === m.key} onClick={() => setOpen(open === m.key ? null : m.key)} className="text-slate-400 hover:text-[#1b74e4]">
                  <HelpCircle className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <p className="mt-1 font-display text-xl font-extrabold text-slate-900" data-testid={`metric-${m.key}`}>
                {m.value}
              </p>
              {delta !== null && Math.abs(delta) >= 0.01 && (
                <p className={`flex items-center gap-0.5 text-xs font-bold ${better ? "text-emerald-700" : "text-red-700"}`}>
                  {delta > 0 ? <ArrowUpRight className="h-3 w-3" aria-hidden /> : <ArrowDownRight className="h-3 w-3" aria-hidden />}
                  {Math.round(Math.abs(delta) * 100)}% {p({ en: "vs last run", ur: "pichle run se" })}
                </p>
              )}
              {open === m.key && <p className="mt-2 text-xs text-slate-600">{p(m.help)}</p>}
            </div>
          );
        })}
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">{p({ en: "Campaign quality", ur: "Campaign quality" })}</p>
          <p className={`mt-1 font-display text-xl font-extrabold ${r.quality >= 80 ? "text-emerald-700" : r.quality >= 60 ? "text-amber-700" : "text-red-700"}`} data-testid="metric-quality">
            {r.quality}/100
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-extrabold text-slate-900">{p({ en: "Day by day", ur: "Din ba din" })}</h3>
          <p className="text-xs text-slate-500">{p({ en: "The first days are slower while delivery learns who responds.", ur: "Pehle din dheemay hote hain jab delivery seekh rahi hoti hai kaun jawab deta hai." })}</p>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={r.daily} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="l" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="l" dataKey="clicks" name={p({ en: "Link clicks (left)", ur: "Link clicks (baayen)" })} fill="#93c5fd" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Line yAxisId="r" dataKey="conversions" name={`${conv} (${p({ en: "right", ur: "daayen" })})`} stroke="#0b3d91" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-extrabold text-slate-900">{p({ en: "By placement", ur: "Placement ke hisaab se" })}</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-1 text-left font-semibold">{p({ en: "Placement", ur: "Placement" })}</th>
                  <th className="py-1 text-right font-semibold">{p({ en: "Spent", ur: "Kharch" })}</th>
                  <th className="py-1 text-right font-semibold">{p({ en: "Impressions", ur: "Impressions" })}</th>
                  <th className="py-1 text-right font-semibold">CTR</th>
                </tr>
              </thead>
              <tbody>
                {r.byPlacement.map((x) => (
                  <tr key={x.placement} className="border-t border-slate-100">
                    <td className="py-1.5">{p(PLACEMENTS.find((pl) => pl.id === x.placement)!.name)}</td>
                    <td className="py-1.5 text-right">{fmtPkr(x.spend)}</td>
                    <td className="py-1.5 text-right">{fmtNum(x.impressions)}</td>
                    <td className="py-1.5 text-right">{fmtPct(x.ctr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-extrabold text-slate-900">{p({ en: "What drove these results", ur: "In nataij ki wajah kya thi" })}</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="factors">
          {(Object.keys(FACTOR_NAME) as (keyof Factors)[]).map((k) => {
            const v = Math.round(r.factors[k] * 100);
            return (
              <li key={k}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">{p(FACTOR_NAME[k])}</span>
                  <span className="font-bold">{v}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={p(FACTOR_NAME[k])}>
                  <div className={`h-2 rounded-full ${v >= 80 ? "bg-emerald-500" : v >= 55 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${v}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-4 lg:grid-cols-2" data-testid="analysis">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 className="flex items-center gap-2 font-extrabold text-emerald-900">
            <ThumbsUp className="h-4 w-4" aria-hidden /> {p({ en: "What worked well", ur: "Kya acha chala" })}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-emerald-900">
            {a.worked.length ? a.worked.map((x, i) => <li key={i}>{p(x)}</li>) : <li>{p({ en: "Not much this time. Look at the suggestions.", ur: "Is dafa zyada kuch nahi. Mashwaray dekhein." })}</li>}
          </ul>
        </div>
        <div className={`rounded-xl border p-4 ${a.didnt.length ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"}`}>
          <h3 className={`flex items-center gap-2 font-extrabold ${a.didnt.length ? "text-red-900" : "text-slate-900"}`}>
            <ThumbsDown className="h-4 w-4" aria-hidden /> {p({ en: "What did not work", ur: "Kya nahi chala" })}
          </h3>
          <ul className={`mt-2 list-disc space-y-1 pl-5 text-sm ${a.didnt.length ? "text-red-900" : "text-slate-600"}`}>
            {a.didnt.length ? a.didnt.map((x, i) => <li key={i}>{p(x)}</li>) : <li>{p({ en: "Nothing major. Nicely done.", ur: "Koi bari kami nahi. Shabash." })}</li>}
          </ul>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {[
          { q: { en: "Was the audience right?", ur: "Kya audience sahi thi?" }, x: a.audience },
          { q: { en: "Was the budget used well?", ur: "Kya budget acha use hua?" }, x: a.budget },
          { q: { en: "Was the ad engaging?", ur: "Kya ad dilchasp tha?" }, x: a.ad },
        ].map(({ q, x }, i) => (
          <div key={i} className={`rounded-xl border p-4 ${VERDICT_TONE[x.verdict]}`}>
            <h4 className="font-extrabold">{p(q)}</h4>
            <p className="mt-1 text-sm">{p(x.text)}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#1b74e4]/30 bg-[#f5f9ff] p-4">
        <h3 className="flex items-center gap-2 font-extrabold text-slate-900">
          <Sparkles className="h-4 w-4 text-[#1b74e4]" aria-hidden /> {p({ en: "What to improve in your next campaign", ur: "Agli campaign mein kya behtar karein" })}
        </h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700" data-testid="next-steps">
          {a.next.map((x, i) => (
            <li key={i}>{p(x)}</li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#1b74e4] px-4 py-2 text-sm font-bold text-white hover:bg-[#1565c9]" onClick={onEdit} data-testid="edit-rerun">
            <Pencil className="h-4 w-4" aria-hidden /> {p({ en: "Edit campaign and run again", ur: "Campaign edit karke dobara chalayein" })}
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-slate-500" onClick={() => onAsk(p({ en: "Why did my campaign get these results, and what one change would help most?", ur: "Meri campaign ke yeh nataij kyun aaye, aur kaunsi ek tabdeeli sab se zyada madad karegi?" }))} data-testid="ask-results">
            <Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Ask the Mentor about these results", ur: "In nataij ke baare mein Mentor se poochein" })}
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-slate-500" onClick={onHub}>
            <RotateCcw className="h-4 w-4" aria-hidden /> {p({ en: "Back to Marketing Lab", ur: "Marketing Lab par wapas" })}
          </button>
        </div>
      </div>
      {challenge.goals.length === 0 && <p className="text-xs text-slate-500">{p({ en: "Free practice has no targets: compare runs to see what each change does.", ur: "Free practice mein koi target nahi: runs ka muqabla karke dekhein har tabdeeli kya karti hai." })}</p>}
    </div>
  );
}
