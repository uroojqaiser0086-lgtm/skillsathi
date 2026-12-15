"use client";
// "My proposals" and one proposal's page: the simulated client's reply (after a short wait),
// why it went that way, the proposal as sent, its score, and Sathi's AI review.
import { AiText } from "../../AiText";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, FileText, Hourglass, Lock, MessageSquare, Minus, Plus, Sparkles, Star, XCircle } from "lucide-react";
import { getJob } from "@content/freelance";
import { TIMELINES } from "@/lib/freelance/model";
import { OUTCOME_LABEL } from "@/lib/freelance/outcome";
import type { FlProposalRecord } from "@/lib/freelance/api";
import { askSathi, newRequestId } from "@/services/freelanceService";
import { startContract } from "@/services/contractService";
import { useRouter } from "next/navigation";
import { useApp } from "../../AppProvider";
import { markSeen } from "../FreelanceShell";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { Avatar, Button, Card, CardHeader, EmptyState, LinkButton, Modal, PageLoading, Pill, ScoreBar, ScoreRing, cx, since, usd } from "../ui";

type View = "waiting" | "replies" | "archived";

export function proposalView(x: FlProposalRecord, now: number): View {
  if (x.status === "withdrawn") return "archived";
  if (new Date(x.revealAt).getTime() > now) return "waiting";
  return x.outcome === "rejected" ? "archived" : "replies";
}

export function StatusPill({ x, now }: { x: FlProposalRecord; now: number }) {
  const { p } = useApp();
  if (x.status === "withdrawn") return <Pill>{p({ en: "Withdrawn", ur: "Wapas liya" })}</Pill>;
  if (new Date(x.revealAt).getTime() > now)
    return (
      <Pill tone="gold">
        <Hourglass className="h-3 w-3" aria-hidden /> {p({ en: "Awaiting reply", ur: "Jawab ka intezar" })}
      </Pill>
    );
  const tone = x.outcome === "interested" ? "jade" : x.outcome === "shortlisted" ? "iris" : x.outcome === "more_info" ? "gold" : "red";
  return (
    <Pill tone={tone} className="whitespace-nowrap">
      {p(OUTCOME_LABEL[x.outcome])}
    </Pill>
  );
}

export function ProposalsList() {
  const { p } = useApp();
  const { state, now } = useFreelance();
  const [tab, setTab] = useState<View>("waiting");
  useSathiPage({ page: "proposals" });
  const all = state?.proposals ?? [];
  const groups = { waiting: all.filter((x) => proposalView(x, now) === "waiting"), replies: all.filter((x) => proposalView(x, now) === "replies"), archived: all.filter((x) => proposalView(x, now) === "archived") };
  useEffect(() => {
    if (state && groups.waiting.length === 0 && groups.replies.length > 0) setTab("replies");
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!state) return <PageLoading />;
  const sent = all.filter((x) => x.status === "submitted");
  const revealed = sent.filter((x) => new Date(x.revealAt).getTime() <= now);
  const positive = revealed.filter((x) => x.outcome !== "rejected").length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{p({ en: "My proposals", ur: "Mere proposals" })}</h1>
          <p className="mt-1 text-slate-600">{p({ en: "Track every application and the simulated client's reply.", ur: "Har application aur simulated client ke jawab par nazar rakhein." })}</p>
        </div>
        <LinkButton href="/freelance/jobs" variant="secondary">
          {p({ en: "Find more jobs", ur: "Mazeed jobs dhoondein" })}
        </LinkButton>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label={p({ en: "Proposals sent", ur: "Bheje gaye proposals" })} value={String(sent.length)} />
        <Stat label={p({ en: "Response rate", ur: "Jawab ki sharah" })} value={revealed.length ? `${Math.round((positive / revealed.length) * 100)}%` : "-"} hint={p({ en: "Interested, shortlisted or asked for more", ur: "Dilchaspi, shortlist ya mazeed maloomat" })} />
        <Stat label={p({ en: "Average strength", ur: "Ausat taqat" })} value={sent.length ? `${Math.round(sent.reduce((a, x) => a + x.score, 0) / sent.length)}/100` : "-"} />
      </div>
      <Card className="overflow-hidden">
        <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-slate-200 px-5 pt-4 sm:px-6">
          {(
            [
              ["waiting", { en: "Awaiting reply", ur: "Jawab ka intezar" }],
              ["replies", { en: "Client replies", ur: "Client ke jawab" }],
              ["archived", { en: "Archived", ur: "Archive" }],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("-mb-px shrink-0 border-b-2 pb-3 text-[15px] font-semibold", tab === id ? "border-jade-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")} data-testid={`ptab-${id}`}>
              {p(label)} ({groups[id].length})
            </button>
          ))}
        </div>
        {groups[tab].length ? (
          <ul className="divide-y divide-slate-200" data-testid="proposal-list">
            {groups[tab].map((x) => {
              const job = getJob(x.jobSlug);
              return (
                <li key={x.id} className="relative grid gap-2 px-5 py-5 hover:bg-slate-50 sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-6">
                  <div className="text-sm text-slate-500">
                    <p>{new Date(x.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                    <p className="text-xs">{since(x.createdAt, now, p)}</p>
                  </div>
                  <div className="min-w-0">
                    <Link href={`/freelance/proposals/${x.id}`} className="font-semibold text-slate-900 after:absolute after:inset-0 hover:text-jade-700 hover:underline" data-testid="proposal-link">
                      {job?.title ?? x.jobSlug}
                    </Link>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {job?.client.company} · {p({ en: "Bid", ur: "Bid" })} {usd(x.proposal.bid)}
                      {job?.type === "hourly" ? "/hr" : ""} · {p({ en: "Strength", ur: "Taqat" })} {x.score}/100
                    </p>
                  </div>
                  <StatusPill x={x} now={now} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={<FileText className="h-6 w-6" aria-hidden />}
              title={tab === "waiting" ? p({ en: "No proposals waiting", ur: "Koi proposal intezar mein nahi" }) : tab === "replies" ? p({ en: "No client replies yet", ur: "Abhi client ke jawab nahi" }) : p({ en: "Nothing archived", ur: "Archive khali hai" })}
              body={all.length === 0 ? p({ en: "Find a job that fits your profile and send your first proposal.", ur: "Apni profile se milti job dhoondein aur pehla proposal bhejein." }) : undefined}
              action={all.length === 0 ? <LinkButton href="/freelance/jobs">{p({ en: "Find work", ur: "Kaam dhoondein" })}</LinkButton> : undefined}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
}

export function ProposalDetail({ id }: { id: string }) {
  const { p, lang } = useApp();
  const { state, now, withdraw, reload, toast } = useFreelance();
  const x = state?.proposals.find((y) => y.id === id);
  const job = x ? getJob(x.jobSlug) : undefined;
  const [open, setOpen] = useState<string | null>(null);
  const [review, setReview] = useState<{ busy: boolean; text: string | null; error: string | null }>({ busy: false, text: null, error: null });
  const [confirmW, setConfirmW] = useState(false);
  useSathiPage({ page: "proposal", jobSlug: x?.jobSlug, proposal: x?.proposal, proposalId: id });
  const waiting = x ? new Date(x.revealAt).getTime() > now : false;
  useEffect(() => {
    if (x && !waiting) markSeen(x.id);
  }, [x, waiting]);
  useEffect(() => {
    if (x?.aiFeedback) setReview((r) => ({ ...r, text: x.aiFeedback }));
  }, [x?.aiFeedback]);

  if (!state) return <PageLoading />;
  if (!x || !job)
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" aria-hidden />}
        title={p({ en: "Proposal not found", ur: "Proposal nahi mila" })}
        action={<LinkButton href="/freelance/proposals">{p({ en: "My proposals", ur: "Mere proposals" })}</LinkButton>}
      />
    );
  const secs = Math.max(0, Math.ceil((new Date(x.revealAt).getTime() - now) / 1000));
  const tl = TIMELINES.find((t) => t.id === x.proposal.timeline);
  const attached = x.proposal.portfolioIds.map((pid) => state.profile?.portfolio.find((q) => q.id === pid)).filter(Boolean) as NonNullable<typeof state.profile>["portfolio"];

  async function getReview() {
    setReview({ busy: true, text: null, error: null });
    const r = await askSathi({ requestId: newRequestId(), question: "", lang, page: "proposal", proposalId: id });
    if (r.ok) {
      setReview({ busy: false, text: r.reply, error: null });
      reload();
    } else setReview({ busy: false, text: null, error: p(r.message) });
  }

  return (
    <div>
      <Link href="/freelance/proposals" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-jade-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "My proposals", ur: "Mere proposals" })}
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{job.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {job.client.company} · {job.client.city}, {job.client.country} · {p({ en: "Sent", ur: "Bheja" })} {since(x.createdAt, now, p)}
          </p>
        </div>
        <StatusPill x={x} now={now} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Client reply */}
          <Card data-testid="client-reply">
            <CardHeader title={p({ en: "Messages", ur: "Messages" })} sub={p({ en: "Simulated client. Replies are generated from your proposal, profile and the competition.", ur: "Simulated client. Jawab aap ke proposal, profile aur muqablay se bante hain." })} />
            <div className="p-5">
              {x.status === "withdrawn" ? (
                <p className="text-sm text-slate-500">{p({ en: "You withdrew this proposal.", ur: "Aap ne yeh proposal wapas le liya." })}</p>
              ) : waiting ? (
                <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-5" data-testid="waiting">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <Clock className="h-6 w-6" aria-hidden />
                    <span className="absolute inset-0 animate-ping rounded-full bg-amber-200 opacity-40" aria-hidden />
                  </span>
                  <div>
                    <p className="font-semibold">{p({ en: `${job.client.name} is reviewing proposals…`, ur: `${job.client.name} proposals dekh rahe hain…` })}</p>
                    <p className="text-sm text-slate-500">{p({ en: `Reply expected in about ${secs} seconds. In real life this can take days, or never come.`, ur: `Taqreeban ${secs} second mein jawab. Asal zindagi mein is mein din lag sakte hain, ya jawab aata hi nahi.` })}</p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3" data-testid="reply-message">
                  <Avatar choice={{ kind: "initials", color: "#334155" }} name={job.client.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-semibold">{job.client.name}</span> <span className="text-slate-400">· {job.client.company}</span>
                    </p>
                    <div className={cx("mt-2 rounded-2xl rounded-tl-md px-4 py-3 text-[15px] leading-relaxed", x.outcome === "rejected" ? "bg-slate-100 text-slate-700" : "bg-jade-50 text-slate-800 ring-1 ring-jade-100")}>{x.clientMessage}</div>
                    {x.outcome !== "rejected" && x.status === "submitted" && (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <StartContract x={x} />
                        <span className="text-xs text-slate-500">{p({ en: "Reply to start the interview. Everything is simulated: no real client or money.", ur: "Interview shuru karne ke liye jawab dein. Sab simulated hai: koi asal client ya paisa nahi." })}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {!waiting && x.status === "submitted" && (
            <Card data-testid="why-outcome">
              <CardHeader title={p({ en: "Why it went this way", ur: "Aisa kyun hua" })} sub={p({ en: `About ${x.outcomeDetail.competitors} freelancers applied. Chance of a positive reply for this proposal: about ${Math.round(x.outcomeDetail.chance * 100)}%.`, ur: `Taqreeban ${x.outcomeDetail.competitors} freelancers ne apply kiya. Is proposal ke musbat jawab ka chance: taqreeban ${Math.round(x.outcomeDetail.chance * 100)}%.` })} />
              <ul className="space-y-2.5 p-5 text-sm">
                {x.outcomeDetail.reasons.map((r, i) => (
                  <li key={i} className="flex gap-2.5">
                    {r.kind === "plus" ? <Plus className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-jade-100 p-0.5 text-jade-700" aria-label="helped" /> : <Minus className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-red-100 p-0.5 text-red-700" aria-label="hurt" />}
                    <span className="text-slate-700">{p(r.text)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* As sent */}
          <Card>
            <CardHeader title={p({ en: "Your proposal", ur: "Aap ka proposal" })} />
            <div className="space-y-5 p-5">
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">{job.type === "fixed" ? p({ en: "Bid", ur: "Bid" }) : p({ en: "Hourly rate", ur: "Hourly rate" })}</dt>
                  <dd className="text-lg font-bold">
                    {usd(x.proposal.bid)}
                    {job.type === "hourly" && "/hr"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{p({ en: "Client's budget", ur: "Client ka budget" })}</dt>
                  <dd className="text-lg font-bold">{job.type === "fixed" ? usd(job.budget[0]) : `${usd(job.budget[0])} to ${usd(job.budget[1])}/hr`}</dd>
                </div>
                {tl && (
                  <div>
                    <dt className="text-slate-500">{p({ en: "Timeline", ur: "Waqt" })}</dt>
                    <dd className="text-lg font-bold">{p(tl.label)}</dd>
                  </div>
                )}
              </dl>
              <div>
                <p className="mb-2 text-sm font-semibold">{p({ en: "Cover letter", ur: "Cover letter" })}</p>
                <p className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-700" data-testid="sent-cover">
                  {x.proposal.coverLetter}
                </p>
              </div>
              {job.screening.map((q, i) => (
                <div key={i}>
                  <p className="text-sm font-semibold">{q}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{x.proposal.answers[i]}</p>
                </div>
              ))}
              {attached.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">{p({ en: "Attached projects", ur: "Attached projects" })}</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {attached.map((a) => (
                      <div key={a.id} className="overflow-hidden rounded-lg border border-slate-200">
                        {a.artId && <SampleArt id={a.artId} className="block aspect-[3/2] w-full" />}
                        <p className="p-2 text-sm font-medium">{a.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5" data-testid="score-card">
            <div className="flex items-center gap-4">
              <ScoreRing value={x.score} />
              <div>
                <p className="font-bold">{p({ en: "Proposal strength", ur: "Proposal ki taqat" })}</p>
                {x.xpAwarded > 0 && (
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                    <Star className="h-4 w-4" fill="currentColor" aria-hidden /> +{x.xpAwarded} XP
                  </p>
                )}
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {x.report.criteria.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} className="w-full text-left" aria-expanded={open === c.id}>
                    <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                      <span>{p(c.label)}</span>
                      <span className="tabular-nums">{c.score}</span>
                    </div>
                    <ScoreBar value={c.score} />
                  </button>
                  {open === c.id && (
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                      {c.notes.map((n, i) => (
                        <li key={i} className="flex gap-1.5">
                          {n.kind === "good" ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-jade-600" aria-hidden /> : <XCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />}
                          {p(n.text)}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-400">{p({ en: "Tap a line to see why.", ur: "Wajah dekhne ke liye line dabayein." })}</p>
          </Card>

          <Card className="p-5" data-testid="sathi-review">
            <p className="flex items-center gap-2 font-bold">
              <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Sathi's review", ur: "Sathi ka review" })}
            </p>
            {review.text ? (
              <div className="mt-3 text-sm leading-relaxed text-slate-700" data-testid="sathi-review-text">
                <AiText text={review.text} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">{p({ en: "Get written feedback on this proposal, based on the job post and what you sent.", ur: "Job post aur aap ke bheje gaye proposal ki buniyad par likhi hui feedback lein." })}</p>
            )}
            {review.error && <p className="mt-3 text-sm text-red-600" role="alert">{review.error}</p>}
            {!review.text && (
              <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={getReview} busy={review.busy} data-testid="get-review">
                <MessageSquare className="h-4 w-4" aria-hidden /> {p({ en: "Get Sathi's review", ur: "Sathi ka review lein" })}
              </Button>
            )}
          </Card>

          <Card className="space-y-3 p-5">
            <LinkButton href={`/freelance/jobs/${job.slug}`} variant="secondary" className="w-full">
              {p({ en: "View job post", ur: "Job post dekhein" })}
            </LinkButton>
            <LinkButton href={`/freelance/jobs?q=${encodeURIComponent(job.skills[0])}`} variant="secondary" className="w-full">
              {p({ en: "Find similar jobs", ur: "Milti julti jobs" })}
            </LinkButton>
            {x.status === "submitted" && (
              <Button variant="danger" className="w-full" onClick={() => setConfirmW(true)} data-testid="withdraw">
                {p({ en: "Withdraw proposal", ur: "Proposal wapas lein" })}
              </Button>
            )}
          </Card>
        </aside>
      </div>

      <Modal
        open={confirmW}
        onClose={() => setConfirmW(false)}
        title={p({ en: "Withdraw this proposal?", ur: "Yeh proposal wapas lein?" })}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmW(false)}>
              {p({ en: "Keep it", ur: "Rehne dein" })}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                const r = await withdraw(x.id);
                setConfirmW(false);
                if (r.ok) toast("info", p({ en: "Proposal withdrawn. You can apply to this job again.", ur: "Proposal wapas le liya. Aap is job par dobara apply kar sakte hain." }));
                else toast("error", p(r.message));
              }}
              data-testid="withdraw-confirm"
            >
              {p({ en: "Withdraw", ur: "Wapas lein" })}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {p({ en: "You'll be able to send a new proposal to this job. XP for this job isn't paid twice.", ur: "Aap is job par naya proposal bhej sakenge. Is job ka XP dobara nahi milta." })}
        </p>
      </Modal>
    </div>
  );
}

function StartContract({ x }: { x: FlProposalRecord }) {
  const { p } = useApp();
  const router = useRouter();
  const { toast } = useFreelance();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      busy={busy}
      data-testid="start-contract"
      onClick={async () => {
        setBusy(true);
        const r = await startContract(x);
        setBusy(false);
        if (!r.ok) return toast("error", p(r.message));
        router.push(`/freelance/contracts/${r.contract.id}`);
      }}
    >
      <MessageSquare className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Reply and start the interview", ur: "Jawab dein aur interview shuru karein" })}
    </Button>
  );
}
