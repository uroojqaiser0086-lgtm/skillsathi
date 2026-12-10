"use client";
// My contracts + earnings dashboard (simulated USD and PKR) + capstone readiness report.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, Briefcase, CircleDollarSign, ShieldCheck, Star } from "lucide-react";
import { getJob } from "@content/freelance";
import { FEE_PCT, PKR_RATE, WITHDRAW_FEE } from "@/lib/freelance/contract";
import { readiness } from "@/lib/freelance/readiness";
import { listContracts, listSafety, type Contract, type SafetyRow } from "@/services/contractService";
import { useApp } from "../../AppProvider";
import { useFreelance } from "../FreelanceProvider";
import { Card, CardHeader, EmptyState, LinkButton, PageLoading, Pill, ScoreBar, ScoreRing, SimBadge, Stars, cx, usd } from "../ui";

function useContracts() {
  const [data, setData] = useState<{ contracts: Contract[]; safety: SafetyRow[] } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    Promise.all([listContracts(), listSafety()])
      .then(([contracts, safety]) => setData({ contracts, safety }))
      .catch(() => setError(true));
  }, []);
  return { data, error };
}

const STAGE: Record<string, { en: string; ur: string }> = {
  interview: { en: "Interview", ur: "Interview" },
  negotiation: { en: "Offer", ur: "Offer" },
  active: { en: "In progress", ur: "Jaari" },
  delivered: { en: "Delivered", ur: "Deliver" },
  revision: { en: "Revision", ur: "Revision" },
  completed: { en: "Completed", ur: "Mukammal" },
  declined: { en: "Not hired", ur: "Hire nahi" },
};

export function ContractsPage() {
  const { p } = useApp();
  const { data, error } = useContracts();
  if (error) return <EmptyState icon={<Briefcase className="h-6 w-6" aria-hidden />} title={p({ en: "Couldn't load contracts", ur: "Contracts load nahi hue" })} />;
  if (!data) return <PageLoading />;
  const done = data.contracts.filter((c) => c.stage === "completed" && c.state.earnings);
  const gross = done.reduce((a, c) => a + c.state.earnings!.gross, 0);
  const fees = done.reduce((a, c) => a + c.state.earnings!.fee + c.state.earnings!.withdrawFee, 0);
  const received = done.reduce((a, c) => a + c.state.earnings!.received, 0);
  const ratings = done.map((c) => c.state.review?.rating ?? 0);
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6" data-testid="contracts-page">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{p({ en: "Contracts and earnings", ur: "Contracts aur kamai" })}</h1>
        <SimBadge />
        <LinkButton href="/freelance/readiness" variant="secondary" size="sm" className="ml-auto">
          <Award className="h-4 w-4" aria-hidden /> {p({ en: "Readiness report", ur: "Readiness report" })}
        </LinkButton>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="earnings-dashboard">
        <Stat icon={<CircleDollarSign className="h-5 w-5" />} label={p({ en: "Clients paid", ur: "Clients ne diya" })} value={usd(gross)} />
        <Stat icon={<CircleDollarSign className="h-5 w-5" />} label={p({ en: "Fees", ur: "Fees" })} value={`- ${usd(Math.round(fees * 100) / 100)}`} />
        <Stat icon={<CircleDollarSign className="h-5 w-5" />} label={p({ en: "You received", ur: "Aap ko mila" })} value={`${usd(Math.round(received * 100) / 100)} · Rs ${Math.round(received * PKR_RATE).toLocaleString("en-US")}`} testId="earned-total" />
        <Stat icon={<Star className="h-5 w-5" />} label={p({ en: "Average rating", ur: "Ausat rating" })} value={ratings.length ? avgRating.toFixed(1) : "-"} />
      </div>
      <p className="mt-2 text-xs text-slate-500">{p({ en: `Simulated: ${FEE_PCT}% platform fee, $${WITHDRAW_FEE} withdrawal fee, Rs ${PKR_RATE} per USD. Real fees and rates differ and change.`, ur: `Simulated: ${FEE_PCT}% platform fee, $${WITHDRAW_FEE} withdrawal fee, Rs ${PKR_RATE} fi USD. Asal fees aur rate mukhtalif aur badalte hain.` })}</p>

      <Card className="mt-6">
        <CardHeader title={p({ en: "My contracts", ur: "Mere contracts" })} sub={p({ en: "A contract starts when a client replies positively to your proposal.", ur: "Contract tab shuru hota hai jab client aap ke proposal ka musbat jawab de." })} />
        {data.contracts.length === 0 ? (
          <EmptyState icon={<Briefcase className="h-6 w-6" aria-hidden />} title={p({ en: "No contracts yet", ur: "Abhi koi contract nahi" })} body={p({ en: "Open a proposal with a positive reply and press \"Reply and start the interview\".", ur: "Musbat jawab wala proposal kholein aur \"Jawab dein aur interview shuru karein\" dabayein." })} action={<LinkButton href="/freelance/proposals">{p({ en: "My proposals", ur: "Mere proposals" })}</LinkButton>} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.contracts.map((c) => {
              const job = getJob(c.jobSlug);
              return (
                <li key={c.id}>
                  <Link href={`/freelance/contracts/${c.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:bg-slate-50">
                    <span className="min-w-0 flex-1 font-medium">{job?.title ?? c.jobSlug}</span>
                    <Pill tone={c.stage === "completed" ? "jade" : c.stage === "declined" ? "red" : "iris"}>{p(STAGE[c.stage] ?? STAGE.active)}</Pill>
                    {c.state.review && <Stars value={c.state.review.rating} />}
                    {c.state.earnings && <span className="text-sm font-semibold">{usd(c.state.earnings.gross)}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({ icon, label, value, testId }: { icon: React.ReactNode; label: string; value: string; testId?: string }) {
  return (
    <Card data-testid={testId}>
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-sm">{label}</span>
      </div>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </Card>
  );
}

export function ReadinessPage() {
  const { p } = useApp();
  const { state } = useFreelance();
  const { data } = useContracts();
  if (!state || !data) return <PageLoading />;
  const now = Date.now();
  const revealed = state.proposals.filter((x) => new Date(x.revealAt).getTime() <= now);
  const pubs = state.gigs.filter((g) => g.status === "published");
  const r = readiness({
    profileCompleteness: state.completeness,
    gigsPublished: pubs.length,
    bestGigScore: Math.max(0, ...pubs.map((g) => g.score)),
    proposals: revealed.map((x) => ({ score: x.score, positive: x.outcome !== "rejected" })),
    contracts: data.contracts.map((c) => ({
      stage: c.stage,
      interview: c.state.interview?.score,
      rating: c.state.review?.rating ?? null,
      revisionRight: (c.state.revision?.response?.score ?? 0) >= 60,
      scopeKept: Boolean(c.state.negotiation?.dropped) || (c.state.negotiation?.rounds.some((x) => x.score >= 0.6) ?? false),
      deliveryScore: c.state.deliveries.length ? Math.max(...c.state.deliveries.map((d) => d.score)) : undefined,
    })),
    safety: data.safety,
  });
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6" data-testid="readiness-page">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{p({ en: "Freelancing readiness report", ur: "Freelancing readiness report" })}</h1>
        <SimBadge />
      </div>
      <p className="mt-1 text-sm text-slate-600">{p({ en: "Built only from what you did in the Lab. Practice numbers, not a guarantee of real work.", ur: "Sirf Lab mein aap ke kaam se bana. Practice ke numbers, asal kaam ki guarantee nahi." })}</p>
      <Card className="mt-5 flex flex-wrap items-center gap-6">
        <ScoreRing value={r.overall} size={96} />
        <div>
          <p className="text-xl font-bold" data-testid="readiness-level">{p(r.levelLabel)}</p>
          <p className="mt-1 text-sm text-slate-600">{p({ en: "To reach \"Ready\": overall 70%+, at least one completed contract, and no applications to scam listings.", ur: "\"Tayyar\" ke liye: kul 70%+, kam az kam ek mukammal contract, aur kisi scam listing par apply nahi." })}</p>
        </div>
      </Card>
      <div className="mt-5 space-y-4">
        {r.areas.map((a) => (
          <Card key={a.key}>
            <div className="flex items-center gap-3">
              {a.key === "safety" && <ShieldCheck className="h-5 w-5 text-jade-600" aria-hidden />}
              <h2 className="font-semibold">{p(a.label)}</h2>
              <span className={cx("ml-auto text-sm font-bold", a.score >= 70 ? "text-jade-700" : a.score >= 40 ? "text-amber-700" : "text-red-700")}>{a.score}%</span>
            </div>
            <ScoreBar value={a.score} className="mt-2" />
            <p className="mt-2 text-sm text-slate-700">{p(a.evidence)}</p>
            {a.score < 80 && <p className="mt-1 text-sm text-slate-600"><span className="font-semibold">{p({ en: "Next:", ur: "Agla qadam:" })}</span> {p(a.next)}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
