"use client";
// "Submit a proposal": bid and terms, cover letter, screening answers and portfolio pieces
// from the learner's own profile. A live panel scores the draft against THIS job post (rules,
// instant, free); Sathi can review it with AI. Drafts are kept in this browser until sent.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Circle, ExternalLink, FileText, Sparkles, UserRound } from "lucide-react";
import { DURATION_LABEL, EXPERIENCE_LABEL, getJob } from "@content/freelance";
import { LIMITS, TIMELINES, type FlProposalInput } from "@/lib/freelance/model";
import { checkProposal, SERVICE_FEE } from "@/lib/freelance/proposalCheck";
import { newRequestId } from "@/services/freelanceService";
import { noteScamApplied } from "@/services/contractService";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { Button, Card, CardHeader, EmptyState, Field, LinkButton, Modal, PageLoading, ScoreBar, ScoreRing, cx, inputCls, usd } from "../ui";

const draftKey = (slug: string) => `skillsathi-fl-draft-${slug}`;

export function ApplyForm({ slug }: { slug: string }) {
  const { p } = useApp();
  const router = useRouter();
  const { state, submitProposal, proposalFor, openSathi, toast } = useFreelance();
  const job = getJob(slug);
  const [d, setD] = useState<FlProposalInput>(() => ({ jobSlug: slug, coverLetter: "", bid: 0, timeline: "", answers: job?.screening.map(() => "") ?? [], portfolioIds: [] }));
  const [loaded, setLoaded] = useState(false);
  const [showJob, setShowJob] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  useSathiPage({ page: "proposal", jobSlug: slug, proposal: d });

  // Restore a saved draft, or start with the profile rate for hourly jobs.
  useEffect(() => {
    if (loaded || !state || !job) return;
    try {
      const saved = localStorage.getItem(draftKey(slug));
      if (saved) setD((x) => ({ ...x, ...JSON.parse(saved), jobSlug: slug }));
      else if (job.type === "hourly" && state.profile?.hourlyRate) setD((x) => ({ ...x, bid: state.profile!.hourlyRate }));
    } catch {}
    setLoaded(true);
  }, [state, job, slug, loaded]);
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey(slug), JSON.stringify(d));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [d, loaded, slug]);

  const report = useMemo(() => (job && state?.profile ? checkProposal(d, job, state.profile) : null), [d, job, state?.profile]);

  if (!job) return <EmptyState icon={<FileText className="h-6 w-6" aria-hidden />} title={p({ en: "This job isn't available", ur: "Yeh job maujood nahi" })} />;
  if (!state) return <PageLoading />;
  const profile = state.profile;
  const ready = profile && profile.title && profile.overview.length >= 50 && profile.skills.length >= 3;
  if (!ready)
    return (
      <EmptyState
        icon={<UserRound className="h-6 w-6" aria-hidden />}
        title={p({ en: "Finish your profile before applying", ur: "Apply se pehle profile mukammal karein" })}
        body={p({
          en: "Clients open your profile before they read a proposal. Add a title, an overview of at least 50 characters and 3 or more skills, then come back to this job.",
          ur: "Clients proposal parhne se pehle profile kholte hain. Title, kam az kam 50 characters ka overview aur 3 ya zyada skills shamil karein, phir is job par wapas aayein.",
        })}
        action={
          <LinkButton href="/freelance/profile" data-testid="go-profile">
            {p({ en: "Complete my profile", ur: "Profile mukammal karein" })}
          </LinkButton>
        }
      />
    );
  const applied = proposalFor(slug);
  if (applied)
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" aria-hidden />}
        title={p({ en: "You've already applied to this job", ur: "Aap is job par apply kar chuke hain" })}
        body={p({ en: "One proposal per job, like on the real platforms. You can withdraw it from the proposal page if you want to try again.", ur: "Har job par ek proposal, asal platforms ki tarah. Dobara koshish ke liye proposal page se withdraw kar sakte hain." })}
        action={<LinkButton href={`/freelance/proposals/${applied.id}`}>{p({ en: "View proposal", ur: "Proposal dekhein" })}</LinkButton>}
      />
    );

  const r = report!;
  const set = (patch: Partial<FlProposalInput>) => {
    setD((x) => ({ ...x, ...patch }));
    setErr(null);
  };
  const fee = d.bid * SERVICE_FEE;
  const words = r.wordCount;

  async function send() {
    setBusy(true);
    setErr(null);
    const res = await submitProposal(newRequestId(), d);
    setBusy(false);
    if (!res.ok) {
      setConfirm(false);
      if (res.code === "scam") noteScamApplied(slug);
      return setErr(p(res.message));
    }
    if ("record" in res) {
      try {
        localStorage.removeItem(draftKey(slug));
      } catch {}
      toast("success", p({ en: "Proposal sent. The client usually replies within a minute in the Lab.", ur: "Proposal bhej diya. Lab mein client aam tor par ek minute mein jawab deta hai." }));
      router.push(`/freelance/proposals/${res.record.id}`);
    }
  }

  return (
    <div>
      <Link href={`/freelance/jobs/${slug}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-jade-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Back to job", ur: "Job par wapas" })}
      </Link>
      <h1 className="mb-6 text-3xl font-extrabold">{p({ en: "Submit a proposal", ur: "Proposal bhejein" })}</h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title={p({ en: "Job details", ur: "Job ki tafseel" })} />
            <div className="grid gap-6 p-5 sm:grid-cols-[1fr_200px]">
              <div className="min-w-0">
                <p className="font-semibold">{job.title}</p>
                <p className={cx("mt-2 text-sm leading-relaxed text-slate-600", !showJob && "line-clamp-3")}>{job.description.join(" ")}</p>
                <button type="button" onClick={() => setShowJob((s) => !s)} className="mt-1 text-sm font-semibold text-jade-700 hover:underline">
                  {showJob ? p({ en: "Less", ur: "Kam" }) : p({ en: "More", ur: "Mazeed" })}
                </button>
                <Link href={`/freelance/jobs/${slug}`} target="_blank" className="ml-4 inline-flex items-center gap-1 text-sm font-semibold text-jade-700 hover:underline">
                  {p({ en: "View job posting", ur: "Job post dekhein" })} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
              <dl className="space-y-3 text-sm sm:border-l sm:border-slate-100 sm:pl-5">
                <div>
                  <dt className="font-semibold">{p(EXPERIENCE_LABEL[job.experience])}</dt>
                  <dd className="text-slate-500">{p({ en: "Experience level", ur: "Tajurbe ka level" })}</dd>
                </div>
                <div>
                  <dt className="font-semibold">{job.type === "fixed" ? usd(job.budget[0]) : `${usd(job.budget[0])} to ${usd(job.budget[1])}/hr`}</dt>
                  <dd className="text-slate-500">{job.type === "fixed" ? p({ en: "Fixed-price budget", ur: "Fixed price budget" }) : p({ en: "Hourly range", ur: "Hourly range" })}</dd>
                </div>
                <div>
                  <dt className="font-semibold">{p(DURATION_LABEL[job.duration])}</dt>
                  <dd className="text-slate-500">{p({ en: "Project length", ur: "Project ki muddat" })}</dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader title={p({ en: "Terms", ur: "Sharait" })} sub={p({ en: "Bid what the work is worth. Very low bids make clients doubt quality.", ur: "Kaam ki qeemat ke mutabiq bid dein. Bohat kam bid se clients ko quality par shak hota hai." })} />
            <div className="space-y-5 p-5">
              <div className="grid items-start gap-4 sm:grid-cols-[1fr_220px]">
                <div>
                  <p className="font-semibold">{job.type === "fixed" ? p({ en: "Bid", ur: "Bid" }) : p({ en: "Hourly rate", ur: "Hourly rate" })}</p>
                  <p className="text-sm text-slate-500">{job.type === "fixed" ? p({ en: "Total amount the client will see on your proposal", ur: "Kul raqam jo client aap ke proposal par dekhega" }) : p({ en: `Your profile rate is $${profile.hourlyRate}/hr`, ur: `Aap ka profile rate $${profile.hourlyRate}/hr hai` })}</p>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                  <input type="number" min={1} inputMode="decimal" className={cx(inputCls(tried && d.bid <= 0), "pl-7 pr-12 text-right")} value={d.bid || ""} onChange={(e) => set({ bid: Math.max(0, Math.min(100000, Math.round(Number(e.target.value) || 0))) })} aria-label={p({ en: "Your bid", ur: "Aap ki bid" })} data-testid="bid" />
                  {job.type === "hourly" && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">/hr</span>}
                </div>
              </div>
              <div className="grid items-center gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_220px]">
                <p className="text-sm text-slate-600">{p({ en: "Service fee (10%, simulated)", ur: "Service fee (10%, simulated)" })}</p>
                <p className="text-right text-sm text-slate-600">-{usd(Math.round(fee * 100) / 100)}</p>
              </div>
              <div className="grid items-center gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_220px]">
                <div>
                  <p className="font-semibold">{p({ en: "You'll receive", ur: "Aap ko milenge" })}</p>
                  <p className="text-sm text-slate-500">{p({ en: "After the service fee", ur: "Service fee ke baad" })}</p>
                </div>
                <p className="text-right text-lg font-bold">
                  {usd(Math.round((d.bid - fee) * 100) / 100)}
                  {job.type === "hourly" && "/hr"}
                  <span className="block text-xs font-normal text-slate-500">≈ PKR {Math.round((d.bid - fee) * 280).toLocaleString()}</span>
                </p>
              </div>
              {job.type === "fixed" && (
                <Field label={p({ en: "How long will this project take?", ur: "Yeh project kitna waqt lega?" })} htmlFor="ap-time" error={tried && !d.timeline ? p({ en: "Choose a timeline.", ur: "Waqt chunein." }) : undefined}>
                  <select id="ap-time" className={cx(inputCls(tried && !d.timeline), "sm:max-w-xs")} value={d.timeline} onChange={(e) => set({ timeline: e.target.value as FlProposalInput["timeline"] })} data-testid="timeline">
                    <option value="">{p({ en: "Select a duration", ur: "Muddat chunein" })}</option>
                    {TIMELINES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {p(t.label)}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={p({ en: "Additional details", ur: "Mazeed tafseel" })} />
            <div className="space-y-6 p-5">
              <Field
                label={p({ en: "Cover letter", ur: "Cover letter" })}
                htmlFor="ap-cover"
                count={d.coverLetter.length}
                max={LIMITS.coverLetter}
                hint={p({ en: `${words} words. Open with the client's goal, show a short plan, give proof, and end with a question.`, ur: `${words} alfaaz. Client ke maqsad se shuru karein, chhota plan dikhayein, saboot dein, aur sawal par khatam karein.` })}
                error={tried && d.coverLetter.trim().length < LIMITS.coverMin ? p({ en: `Write at least ${LIMITS.coverMin} characters.`, ur: `Kam az kam ${LIMITS.coverMin} characters likhein.` }) : undefined}
              >
                <textarea id="ap-cover" rows={13} className={cx(inputCls(tried && d.coverLetter.trim().length < LIMITS.coverMin), "resize-y leading-relaxed")} maxLength={LIMITS.coverLetter} value={d.coverLetter} onChange={(e) => set({ coverLetter: e.target.value })} placeholder={p({ en: `Hi ${job.client.name.split(" ")[0]}, ...`, ur: `Hi ${job.client.name.split(" ")[0]}, ...` })} data-testid="cover-letter" />
              </Field>

              {job.screening.map((q, i) => (
                <Field key={i} label={`${i + 1}. ${q}`} htmlFor={`ap-q${i}`} error={tried && !d.answers[i]?.trim() ? p({ en: "Answer this question.", ur: "Is sawal ka jawab dein." }) : undefined}>
                  <textarea id={`ap-q${i}`} rows={4} className={cx(inputCls(tried && !d.answers[i]?.trim()), "resize-y")} maxLength={LIMITS.answer} value={d.answers[i] ?? ""} onChange={(e) => set({ answers: d.answers.map((a, j) => (j === i ? e.target.value : a)) })} data-testid={`answer-${i}`} />
                </Field>
              ))}

              <div>
                <p className="text-sm font-semibold text-slate-800">{p({ en: "Attach portfolio projects", ur: "Portfolio projects attach karein" })}</p>
                <p className="mb-3 text-xs text-slate-500">{p({ en: `From your profile. Choose up to ${LIMITS.attach} that are closest to this job.`, ur: `Aap ki profile se. Is job se sab se qareeb ${LIMITS.attach} tak chunein.` })}</p>
                {profile.portfolio.length ? (
                  <div className="grid gap-3 sm:grid-cols-3" data-testid="attach-list">
                    {profile.portfolio.map((x) => {
                      const on = d.portfolioIds.includes(x.id);
                      const full = !on && d.portfolioIds.length >= LIMITS.attach;
                      return (
                        <button
                          key={x.id}
                          type="button"
                          disabled={full}
                          onClick={() => set({ portfolioIds: on ? d.portfolioIds.filter((y) => y !== x.id) : [...d.portfolioIds, x.id] })}
                          className={cx("overflow-hidden rounded-lg border text-left transition disabled:opacity-40", on ? "border-jade-600 ring-2 ring-jade-600" : "border-slate-200 hover:border-slate-400")}
                          aria-pressed={on}
                          data-testid={`attach-${x.id}`}
                        >
                          {x.artId ? <SampleArt id={x.artId} className="block aspect-[3/2] w-full" /> : <div className="aspect-[3/2] bg-slate-100" />}
                          <span className="flex items-start gap-2 p-2.5 text-sm font-medium">
                            {on ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-hidden />}
                            <span className="line-clamp-2">{x.title}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                    {p({ en: "Your profile has no portfolio projects yet.", ur: "Aap ki profile mein abhi portfolio projects nahi." })}{" "}
                    <Link href="/freelance/profile" className="font-semibold text-jade-700 underline">
                      {p({ en: "Add one", ur: "Shamil karein" })}
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </Card>

          {err && (
            <p className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {err}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => {
                setTried(true);
                if (r.errors.length) return setErr(p(r.errors[0]));
                setErr(null);
                setConfirm(true);
              }}
              data-testid="send-proposal"
            >
              {p({ en: "Send proposal", ur: "Proposal bhejein" })}
            </Button>
            <LinkButton href={`/freelance/jobs/${slug}`} variant="secondary" size="lg">
              {p({ en: "Cancel", ur: "Cancel" })}
            </LinkButton>
            <span className="self-center text-xs text-slate-400">{p({ en: "Draft saved in this browser", ur: "Draft is browser mein save hai" })}</span>
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5" data-testid="proposal-strength">
            <div className="flex items-center gap-4">
              <ScoreRing value={r.total} />
              <div>
                <p className="font-bold">{p({ en: "Proposal strength", ur: "Proposal ki taqat" })}</p>
                <p className="text-sm text-slate-500">{p({ en: "Checked against this job post", ur: "Is job post ke mutabiq check" })}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {r.criteria.map((c) => (
                <li key={c.id}>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                    <span>{p(c.label)}</span>
                    <span className="tabular-nums">{c.score}</span>
                  </div>
                  <ScoreBar value={c.score} />
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5" data-testid="key-points">
            <p className="font-bold">{p({ en: "What this client asked for", ur: "Client ne kya manga" })}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {job.mustAddress.map((m) => {
                const ok = r.covered.includes(m.id);
                return (
                  <li key={m.id} className="flex items-start gap-2">
                    {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-label="covered" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-label="not yet" />}
                    <span className={ok ? "text-slate-700" : "text-slate-500"}>{p(m.label)}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-5">
            <p className="mb-2 font-bold">{p({ en: "Fix first", ur: "Pehle theek karein" })}</p>
            {(() => {
              const weakest = [...r.criteria].sort((a, b) => a.score - b.score)[0];
              const note = weakest.notes.find((n) => n.kind === "fix") ?? weakest.notes[0];
              return note ? (
                <p className="text-sm leading-relaxed text-slate-700">
                  <strong>{p(weakest.label)}:</strong> {p(note.text)}
                </p>
              ) : (
                <p className="text-sm text-slate-500">{p({ en: "Start writing to see feedback.", ur: "Feedback ke liye likhna shuru karein." })}</p>
              );
            })()}
            <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => openSathi(p({ en: "Review my proposal draft for this job. What's strong, what's missing for this client, and what should I change first?", ur: "Is job ke liye mera proposal draft review karein. Kya mazboot hai, client ke liye kya reh gaya, aur pehle kya badlun?" }))} data-testid="ask-sathi-draft">
              <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Ask Sathi to review my draft", ur: "Sathi se draft review karwayein" })}
            </Button>
          </Card>
        </aside>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title={p({ en: "Send this proposal?", ur: "Yeh proposal bhejein?" })}
        testId="confirm-send"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {p({ en: "Keep editing", ur: "Edit jari rakhein" })}
            </Button>
            <Button onClick={send} busy={busy} data-testid="confirm-send-btn">
              {p({ en: "Send proposal", ur: "Proposal bhejein" })}
            </Button>
          </>
        }
      >
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">{p({ en: "Job", ur: "Job" })}</dt>
            <dd className="max-w-[65%] text-right font-medium">{job.title}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">{p({ en: "Your bid", ur: "Aap ki bid" })}</dt>
            <dd className="font-medium">
              {usd(d.bid)}
              {job.type === "hourly" ? "/hr" : ""}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">{p({ en: "Proposal strength", ur: "Proposal ki taqat" })}</dt>
            <dd className="font-medium">{r.total}/100</dd>
          </div>
        </dl>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {p({
            en: "The client is fictional. Like on the real platforms, you can't edit a proposal after sending it, and not every proposal gets a positive reply.",
            ur: "Client farzi hai. Asal platforms ki tarah, bhejne ke baad proposal edit nahi hota, aur har proposal ka jawab musbat nahi hota.",
          })}
        </p>
      </Modal>
    </div>
  );
}
