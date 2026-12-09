"use client";
// Freelancing Lab home: the learner's journey through the connected features (profile,
// portfolio, gig, job search, proposals, client replies), key numbers, recent proposals,
// recommended jobs, gigs and saved jobs, plus the Lab activities coming next.
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Briefcase, CalendarCheck, Check, FileText, Handshake, Heart, Lock, MessageCircle, Receipt, Sparkles, Star, Store, Trophy, UserRound, Video, Wallet, Zap } from "lucide-react";
import { JOBS, getJob } from "@content/freelance";
import { jobFit } from "@/lib/freelance/match";
import { useApp } from "../AppProvider";
import { useFreelance, useSathiPage } from "./FreelanceProvider";
import { StatusPill } from "./proposals/Proposals";
import { budgetLine } from "./jobs/JobCard";
import { SampleArt } from "./SampleArt";
import { Avatar, Button, Card, CardHeader, ErrorBox, LinkButton, PageLoading, ScoreBar, ScoreRing, cx, since } from "./ui";

export function FreelanceDashboard() {
  const { p, profile: account } = useApp();
  const { state, error, reload, now, openSathi } = useFreelance();
  useSathiPage({ page: "dashboard" });
  const recommended = useMemo(() => {
    if (!state) return [];
    const applied = new Set(state.proposals.filter((x) => x.status === "submitted").map((x) => x.jobSlug));
    return JOBS.filter((j) => !applied.has(j.slug))
      .map((j) => ({ j, fit: jobFit(j, state.profile).score }))
      .sort((a, b) => b.fit - a.fit || (a.j.learnerLevel === "beginner" ? -1 : 1))
      .slice(0, 3);
  }, [state]);

  if (error && !state) return <ErrorBox message={error} onRetry={reload} />;
  if (!state) return <PageLoading />;
  const prof = state.profile;
  const sent = state.proposals.filter((x) => x.status === "submitted");
  const revealed = sent.filter((x) => new Date(x.revealAt).getTime() <= now);
  const positive = revealed.filter((x) => x.outcome !== "rejected");
  const live = state.gigs.filter((g) => g.status === "published");
  const labXp = state.xp.reduce((a, x) => a + x.xp, 0);
  const completeness = state.completeness || (prof ? 0 : 0);

  const steps = [
    { done: !!prof && completeness >= 60, icon: UserRound, title: { en: "Build your profile", ur: "Profile banayein" }, body: { en: "Title, niche, overview and skills", ur: "Title, niche, overview aur skills" }, href: "/freelance/profile" },
    { done: (prof?.portfolio.length ?? 0) > 0, icon: Star, title: { en: "Add portfolio projects", ur: "Portfolio projects shamil karein" }, body: { en: "Show clients what you can do", ur: "Clients ko apna kaam dikhayein" }, href: "/freelance/profile" },
    { done: live.length > 0, icon: Store, title: { en: "Publish a gig", ur: "Gig publish karein" }, body: { en: "A fixed-price service with 3 packages", ur: "3 packages wali fixed price service" }, href: "/freelance/gigs/new" },
    { done: state.saved.length > 0, icon: Heart, title: { en: "Shortlist jobs", ur: "Jobs shortlist karein" }, body: { en: "Save jobs that fit your skills", ur: "Apni skills se milti jobs save karein" }, href: "/freelance/jobs" },
    { done: sent.length > 0, icon: FileText, title: { en: "Send a proposal", ur: "Proposal bhejein" }, body: { en: "Use your profile and portfolio", ur: "Profile aur portfolio use karein" }, href: "/freelance/jobs" },
    { done: revealed.length > 0, icon: MessageCircle, title: { en: "Get a client reply", ur: "Client ka jawab lein" }, body: { en: "See how clients respond", ur: "Dekhein clients kaise jawab dete hain" }, href: "/freelance/proposals" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const firstName = (prof?.displayName || account?.fullName || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-jade-700">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl" data-testid="fl-welcome">
            {p({ en: `Welcome${firstName ? `, ${firstName}` : ""}`, ur: `Khush aamdeed${firstName ? `, ${firstName}` : ""}` })}
          </h1>
          <p className="mt-1 max-w-2xl text-slate-600">{p({ en: "Practise freelancing the way it really works: a profile clients trust, gigs buyers order, and proposals that win jobs.", ur: "Freelancing waise practice karein jaise asal mein hoti hai: bharosemand profile, gigs jo buyers order karein, aur proposals jo jobs jeetein." })}</p>
        </div>
        <Button variant="secondary" onClick={() => openSathi(p({ en: "Based on my profile and proposals so far, what should I do next?", ur: "Meri profile aur proposals ko dekh kar, mujhe agla kya karna chahiye?" }))}>
          <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "What should I do next?", ur: "Agla qadam kya ho?" })}
        </Button>
      </div>

      {/* Journey */}
      <Card className="overflow-hidden" data-testid="journey">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold">{p({ en: "Your freelancing journey", ur: "Aap ka freelancing safar" })}</h2>
            <p className="text-sm text-slate-500">{p({ en: `${doneCount} of ${steps.length} steps done`, ur: `${steps.length} mein se ${doneCount} qadam mukammal` })}</p>
          </div>
          {next && (
            <LinkButton href={next.href} data-testid="journey-next">
              {p(next.title)} <ArrowRight className="h-4 w-4" aria-hidden />
            </LinkButton>
          )}
        </div>
        <ol className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-6 lg:divide-x">
          {steps.map((s, i) => (
            <li key={i}>
              <Link href={s.href} className={cx("flex h-full gap-3 p-4 transition hover:bg-slate-50 lg:flex-col lg:gap-2", s === next && "bg-jade-50/50")}>
                <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", s.done ? "bg-jade-600 text-white" : s === next ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>{s.done ? <Check className="h-4 w-4" aria-hidden /> : <s.icon className="h-4 w-4" aria-hidden />}</span>
                <span>
                  <span className={cx("block text-sm font-semibold", s.done ? "text-slate-500 line-through decoration-slate-300" : "text-slate-900")}>{p(s.title)}</span>
                  <span className="block text-xs text-slate-500">{p(s.body)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Num label={p({ en: "Profile", ur: "Profile" })} value={prof ? `${completeness}%` : "-"} href="/freelance/profile" />
        <Num label={p({ en: "Live gigs", ur: "Live gigs" })} value={String(live.length)} href="/freelance/gigs" />
        <Num label={p({ en: "Proposals sent", ur: "Bheje gaye proposals" })} value={String(sent.length)} href="/freelance/proposals" />
        <Num label={p({ en: "Response rate", ur: "Jawab ki sharah" })} value={revealed.length ? `${Math.round((positive.length / revealed.length) * 100)}%` : "-"} href="/freelance/proposals" />
        <Num label={p({ en: "Lab XP earned", ur: "Lab XP kamaya" })} value={String(labXp)} icon={<Zap className="h-4 w-4 text-amber-500" aria-hidden />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader
              title={p({ en: "Recent proposals", ur: "Haal ke proposals" })}
              action={
                <Link href="/freelance/proposals" className="text-sm font-semibold text-jade-700 hover:underline">
                  {p({ en: "View all", ur: "Sab dekhein" })}
                </Link>
              }
            />
            {state.proposals.length ? (
              <ul className="divide-y divide-slate-100" data-testid="recent-proposals">
                {state.proposals.slice(0, 4).map((x) => {
                  const j = getJob(x.jobSlug);
                  return (
                    <li key={x.id} className="relative flex items-center gap-4 px-5 py-4 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <Link href={`/freelance/proposals/${x.id}`} className="line-clamp-1 font-semibold after:absolute after:inset-0 hover:text-jade-700">
                          {j?.title}
                        </Link>
                        <p className="text-sm text-slate-500">
                          {j?.client.company} · {since(x.createdAt, now, p)} · {x.score}/100
                        </p>
                      </div>
                      <StatusPill x={x} now={now} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-slate-500">{p({ en: "No proposals yet. Pick a job below to start.", ur: "Abhi koi proposal nahi. Shuru karne ke liye neeche se job chunein." })}</p>
            )}
          </Card>

          <Card>
            <CardHeader
              title={p({ en: "Jobs you might like", ur: "Jobs jo aap ko pasand aa sakti hain" })}
              sub={prof ? p({ en: "Ranked by how well they fit your profile", ur: "Aap ki profile se munasibat ke hisaab se" }) : undefined}
              action={
                <Link href="/freelance/jobs" className="text-sm font-semibold text-jade-700 hover:underline">
                  {p({ en: "Find work", ur: "Kaam dhoondein" })}
                </Link>
              }
            />
            <ul className="divide-y divide-slate-100" data-testid="recommended-jobs">
              {recommended.map(({ j, fit }) => (
                <li key={j.slug} className="relative px-5 py-4 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/freelance/jobs/${j.slug}`} className="font-semibold after:absolute after:inset-0 hover:text-jade-700 hover:underline">
                      {j.title}
                    </Link>
                    {prof && <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", fit >= 70 ? "bg-jade-50 text-jade-700" : "bg-slate-100 text-slate-600")}>{fit}% {p({ en: "fit", ur: "fit" })}</span>}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {budgetLine(j, p)} · {j.client.company}, {j.client.country}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          {/* Coming next */}
          <Card className="p-5 sm:p-6" data-testid="coming-next">
            <h2 className="text-lg font-bold">{p({ en: "Coming next in the Freelancing Lab", ur: "Freelancing Lab mein aage" })}</h2>
            <p className="mt-1 text-sm text-slate-500">{p({ en: "Your proposals, gigs and profile will carry into these activities.", ur: "Aap ke proposals, gigs aur profile in activities mein saath jayenge." })}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [MessageCircle, { en: "Client conversations", ur: "Client se baat cheet" }],
                [Video, { en: "Interviews and discovery calls", ur: "Interviews aur discovery calls" }],
                [Handshake, { en: "Pricing and negotiation", ur: "Pricing aur negotiation" }],
                [CalendarCheck, { en: "Workspace and projects", ur: "Workspace aur projects" }],
                [Receipt, { en: "Delivery and revisions", ur: "Delivery aur revisions" }],
                [Wallet, { en: "Earnings and finance", ur: "Kamai aur finance" }],
                [Star, { en: "Ratings and reputation", ur: "Ratings aur saakh" }],
                [Trophy, { en: "Scenario challenges", ur: "Scenario challenges" }],
              ].map(([Icon, label], i) => {
                const I = Icon as typeof Star;
                return (
                  <div key={i} className="flex items-center gap-3 rounded-lg border border-dashed border-slate-300 px-3 py-2.5 text-sm text-slate-500">
                    <I className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1">{p(label as { en: string; ur: string })}</span>
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5" data-testid="dash-profile">
            {prof ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar choice={prof.avatar} name={prof.displayName} size={56} online />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{prof.displayName}</p>
                    <p className="line-clamp-2 text-sm text-slate-500">{prof.title}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <ScoreRing value={completeness} size={56} />
                  <div className="text-sm">
                    <p className="font-semibold">{p({ en: "Profile completeness", ur: "Profile kitni mukammal" })}</p>
                    <Link href="/freelance/profile" className="font-semibold text-jade-700 hover:underline">
                      {completeness >= 80 ? p({ en: "View profile", ur: "Profile dekhein" }) : p({ en: "Complete your profile", ur: "Profile mukammal karein" })}
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="font-bold">{p({ en: "Start here", ur: "Yahan se shuru karein" })}</p>
                <p className="mt-1 text-sm text-slate-500">{p({ en: "Create your freelancer profile. Everything else in the Lab uses it.", ur: "Apni freelancer profile banayein. Lab ki har cheez ise use karti hai." })}</p>
                <LinkButton href="/freelance/profile" className="mt-4 w-full" data-testid="dash-create-profile">
                  {p({ en: "Create profile", ur: "Profile banayein" })}
                </LinkButton>
              </>
            )}
          </Card>

          <Card>
            <CardHeader
              title={p({ en: "My gigs", ur: "Meri gigs" })}
              action={
                <Link href="/freelance/gigs/new" className="text-sm font-semibold text-jade-700 hover:underline">
                  + {p({ en: "New", ur: "Nayi" })}
                </Link>
              }
            />
            {state.gigs.length ? (
              <ul className="divide-y divide-slate-100" data-testid="dash-gigs">
                {state.gigs.slice(0, 3).map((g) => (
                  <li key={g.id}>
                    <Link href={g.status === "draft" ? `/freelance/gigs/${g.id}/edit` : `/freelance/gigs/${g.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="w-20 shrink-0 overflow-hidden rounded-md border border-slate-200">{g.gig.gallery[0] ? <SampleArt id={g.gig.gallery[0]} className="block aspect-[3/2] w-full" /> : <span className="block aspect-[3/2] bg-slate-100" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-medium">{g.gig.title || p({ en: "Untitled gig", ur: "Be-naam gig" })}</span>
                        <span className={cx("text-xs font-semibold", g.status === "published" ? "text-jade-700" : "text-amber-700")}>{g.status === "published" ? p({ en: "Live", ur: "Live" }) : g.status === "paused" ? p({ en: "Paused", ur: "Paused" }) : p({ en: "Draft", ur: "Draft" })}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-500">{p({ en: "No gigs yet.", ur: "Abhi koi gig nahi." })}</p>
            )}
          </Card>

          <Card>
            <CardHeader
              title={p({ en: "Saved jobs", ur: "Saved jobs" })}
              action={
                <Link href="/freelance/jobs?tab=saved" className="text-sm font-semibold text-jade-700 hover:underline">
                  {p({ en: "View all", ur: "Sab dekhein" })}
                </Link>
              }
            />
            {state.saved.length ? (
              <ul className="divide-y divide-slate-100" data-testid="dash-saved">
                {state.saved.slice(0, 4).map((s) => {
                  const j = getJob(s.jobSlug);
                  return j ? (
                    <li key={s.jobSlug}>
                      <Link href={`/freelance/jobs/${j.slug}`} className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50">
                        <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                        <span className="line-clamp-2 text-sm font-medium">{j.title}</span>
                      </Link>
                    </li>
                  ) : null;
                })}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-500">{p({ en: "Tap the heart on a job to save it.", ur: "Job save karne ke liye heart dabayein." })}</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Num({ label, value, href, icon }: { label: string; value: string; href?: string; icon?: React.ReactNode }) {
  const body = (
    <Card className="h-full p-4 transition hover:border-slate-300">
      <p className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
    </Card>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export { ScoreBar };
