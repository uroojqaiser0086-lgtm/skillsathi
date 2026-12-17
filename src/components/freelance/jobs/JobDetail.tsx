"use client";
// One job post, laid out like an Upwork job page: summary, details, deliverables, skills and
// activity on the left; apply, save, your fit and "about the client" on the right.
import { sathiBus } from "@/components/nav/sathiBus";
import Link from "next/link";
import { useState } from "react";
import { Flag } from "lucide-react";
import { reportJob, type SafetyRes } from "@/services/contractService";
import { ArrowLeft, BadgeCheck, Briefcase, CalendarClock, CheckCircle2, Clock, DollarSign, Gauge, MapPin, Sparkles, Users, XCircle } from "lucide-react";
import { DURATION_LABEL, EXPERIENCE_LABEL, PROPOSAL_BAND_LABEL, getCategory, getJob, getSubcategory } from "@content/freelance";
import { jobFit } from "@/lib/freelance/match";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SaveButton } from "./JobCard";
import { Button, Card, CountryTag, EmptyState, LinkButton, PageLoading, Pill, ScoreBar, SkillChip, Stars, hoursAgo, money } from "../ui";

export function JobDetail({ slug }: { slug: string }) {
  const { p } = useApp();
  const { state, proposalFor, openSathi } = useFreelance();
  const job = getJob(slug);
  useSathiPage({ page: "job", jobSlug: slug });
  if (!job)
    return (
      <EmptyState
        icon={<Briefcase className="h-6 w-6" aria-hidden />}
        title={p({ en: "This job isn't available", ur: "Yeh job maujood nahi" })}
        action={
          <LinkButton href="/freelance/jobs" variant="secondary">
            {p({ en: "Browse jobs", ur: "Jobs dekhein" })}
          </LinkButton>
        }
      />
    );
  if (!state) return <PageLoading />;
  const fit = jobFit(job, state.profile);
  const applied = proposalFor(job.slug);
  const c = job.client;
  const cat = getCategory(job.category);
  const sub = getSubcategory(job.category, job.subcategory);

  return (
    <div>
      <Link href="/freelance/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-jade-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Back to jobs", ur: "Jobs par wapas" })}
      </Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="divide-y divide-slate-200" data-testid="job-detail">
          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-bold leading-tight sm:text-[28px]" data-testid="job-title">
              {job.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span>
                {cat && p(cat.name)}
                {sub && ` · ${p(sub.name)}`}
              </span>
              <span>
                {p({ en: "Posted", ur: "Post hui" })} {hoursAgo(job.postedHoursAgo, p).toLowerCase()}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden /> {p({ en: "Worldwide", ur: "Duniya bhar" })}
              </span>
            </div>
            {job.learnerLevel === "beginner" && (
              <Pill tone="jade" className="mt-3">
                {p({ en: "Beginner friendly", ur: "Beginners ke liye" })}
              </Pill>
            )}
          </div>

          <div className="space-y-4 p-6 text-[15px] leading-relaxed text-slate-700 sm:p-8">
            {job.description.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
            <Detail icon={DollarSign} big={job.type === "fixed" ? `$${job.budget[0].toFixed(2)}` : `$${job.budget[0].toFixed(2)} to $${job.budget[1].toFixed(2)}`} small={job.type === "fixed" ? p({ en: "Fixed-price", ur: "Fixed price" }) : p({ en: "Hourly", ur: "Hourly" })} />
            <Detail icon={Gauge} big={p(EXPERIENCE_LABEL[job.experience])} small={p({ en: "Experience level", ur: "Tajurbe ka level" })} />
            <Detail icon={CalendarClock} big={p(DURATION_LABEL[job.duration])} small={p({ en: "Project length", ur: "Project ki muddat" })} />
            <Detail icon={Clock} big={job.weeklyHours ? (job.weeklyHours === "lt30" ? p({ en: "Less than 30 hrs/week", ur: "30 ghante/hafta se kam" }) : p({ en: "30+ hrs/week", ur: "30+ ghante/hafta" })) : p({ en: "One-time project", ur: "Ek dafa ka project" })} small={p({ en: "Hours", ur: "Ghante" })} />
          </div>

          <div className="grid gap-8 p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <h2 className="mb-3 font-bold">{p({ en: "Deliverables", ur: "Kya dena hai" })}</h2>
              <ul className="space-y-2 text-sm text-slate-700">
                {job.deliverables.map((d) => (
                  <li key={d} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden /> {d}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-3 font-bold">{p({ en: "Nice to have", ur: "Ho to behtar" })}</h2>
              <ul className="space-y-2 text-sm text-slate-700">
                {job.niceToHave.map((d) => (
                  <li key={d} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden /> {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="mb-3 font-bold">{p({ en: "Skills and expertise", ur: "Skills aur mahaarat" })}</h2>
            <div className="flex flex-wrap gap-2">
              {job.skills.map((s) => (
                <SkillChip key={s} active={fit.matched.includes(s)}>
                  {s}
                </SkillChip>
              ))}
            </div>
            {state.profile && <p className="mt-2 text-xs text-slate-500">{p({ en: "Green skills are on your profile.", ur: "Hare rang wali skills aap ki profile mein hain." })}</p>}
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="mb-3 font-bold">{p({ en: "Client's screening questions", ur: "Client ke screening sawal" })}</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
              {job.screening.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="mb-3 font-bold">{p({ en: "Activity on this job", ur: "Is job par activity" })}</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <Row k={p({ en: "Proposals", ur: "Proposals" })} v={PROPOSAL_BAND_LABEL[job.proposals].label} />
              <Row k={p({ en: "Last viewed by client", ur: "Client ne aakhri dafa dekha" })} v={hoursAgo(job.lastViewedHoursAgo, p).toLowerCase()} />
              <Row k={p({ en: "Interviewing", ur: "Interview ho rahe" })} v={String(job.interviewing)} />
              <Row k={p({ en: "Invites sent", ur: "Invites bheje" })} v={String(job.invitesSent)} />
            </dl>
          </div>
        </Card>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            {applied ? (
              <>
                <Pill tone="dark">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {p({ en: "You applied to this job", ur: "Aap ne is job par apply kiya" })}
                </Pill>
                <LinkButton href={`/freelance/proposals/${applied.id}`} size="lg" className="mt-4 w-full" data-testid="view-proposal">
                  {p({ en: "View your proposal", ur: "Apna proposal dekhein" })}
                </LinkButton>
              </>
            ) : (
              <LinkButton href={`/freelance/jobs/${job.slug}/apply`} size="lg" className="w-full" data-testid="apply-now">
                {p({ en: "Apply now", ur: "Abhi apply karein" })}
              </LinkButton>
            )}
            <div className="mt-3 flex items-center gap-3">
              <SaveButton slug={job.slug} size="lg" />
              <span className="text-sm text-slate-600">{p({ en: "Save job", ur: "Job save karein" })}</span>
            </div>
            <Button variant="secondary" className="mt-4 w-full" onClick={() => openSathi(p({ en: "What is this client really looking for, and am I a good fit?", ur: "Yeh client asal mein kya chahta hai, aur kya main munasib hoon?" }))} data-testid="explain-job">
              <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Ask Sathi about this job", ur: "Is job ke baare mein Sathi se poochein" })}
            </Button>
            <ReportJob slug={job.slug} />
          </Card>

          {state.profile && (
            <Card className="p-5" data-testid="job-fit">
              <div className="mb-2 flex items-center justify-between">
                <p className="font-bold">{p({ en: "Your fit", ur: "Aap ki munasibat" })}</p>
                <span className="text-sm font-bold">{fit.score}%</span>
              </div>
              <ScoreBar value={fit.score} />
              <ul className="mt-4 space-y-2 text-sm">
                <FitRow ok={fit.sameNiche} text={fit.sameNiche ? p({ en: "Same niche as your profile", ur: "Aap ki profile wala niche" }) : p({ en: "Different niche from your profile", ur: "Aap ki profile se mukhtalif niche" })} />
                <FitRow ok={fit.matched.length >= 2} text={p({ en: `${fit.matched.length} of ${job.skills.length} skills on your profile`, ur: `${job.skills.length} mein se ${fit.matched.length} skills aap ki profile mein` })} />
                <FitRow
                  ok={fit.levelGap >= 0}
                  text={fit.levelGap >= 0 ? p({ en: "Your experience level fits", ur: "Aap ka tajurba munasib hai" }) : p({ en: `Client wants ${EXPERIENCE_LABEL[job.experience].en.toLowerCase()}; expect strong competition`, ur: `Client ${EXPERIENCE_LABEL[job.experience].ur.toLowerCase()} chahta hai; sakht muqabla hoga` })}
                />
              </ul>
            </Card>
          )}

          <Card className="p-5" data-testid="about-client">
            <p className="mb-3 font-bold">{p({ en: "About the client", ur: "Client ke baare mein" })}</p>
            <p className="font-semibold">{c.company}</p>
            <p className="text-sm text-slate-500">{c.industry}</p>
            <div className="mt-3 space-y-2.5 text-sm text-slate-700">
              {c.paymentVerified ? (
                <p className="flex items-center gap-1.5 font-medium">
                  <BadgeCheck className="h-4 w-4 text-jade-600" aria-hidden /> {p({ en: "Payment method verified", ur: "Payment ka tareeqa verified" })}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-slate-500">
                  <XCircle className="h-4 w-4" aria-hidden /> {p({ en: "Payment method not verified", ur: "Payment method verified nahi" })}
                </p>
              )}
              {c.rating !== null ? (
                <p className="flex items-center gap-2">
                  <Stars value={c.rating} /> <span>{c.rating.toFixed(1)} {p({ en: `of ${c.reviews} reviews`, ur: `${c.reviews} reviews` })}</span>
                </p>
              ) : (
                <p className="text-slate-500">{p({ en: "No reviews yet", ur: "Abhi reviews nahi" })}</p>
              )}
              <div>
                <p className="font-semibold">
                  <CountryTag code={c.countryCode} label={c.country} />
                </p>
                <p className="text-slate-500">
                  {c.city} · {c.localTime}
                </p>
              </div>
              <div>
                <p className="font-semibold">{p({ en: `${c.jobsPosted} jobs posted`, ur: `${c.jobsPosted} jobs post kin` })}</p>
                <p className="text-slate-500">{p({ en: `${c.hireRate}% hire rate, ${c.openJobs} open job${c.openJobs === 1 ? "" : "s"}`, ur: `${c.hireRate}% hire rate, ${c.openJobs} khuli jobs` })}</p>
              </div>
              <div>
                <p className="font-semibold">{p({ en: `${money(c.totalSpent)} total spent`, ur: `${money(c.totalSpent)} kul kharch` })}</p>
                <p className="text-slate-500">
                  {p({ en: `${c.hires} hires`, ur: `${c.hires} hires` })}
                  {c.avgHourly ? ` · $${c.avgHourly.toFixed(2)} /hr ${p({ en: "avg rate paid", ur: "ausat rate" })}` : ""}
                </p>
              </div>
              <p className="flex items-center gap-1.5 text-slate-500">
                <Users className="h-4 w-4" aria-hidden /> {c.size}
              </p>
              <p className="text-xs text-slate-400">{p({ en: `Member since ${c.memberSince}`, ur: `${c.memberSince} se member` })}</p>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-600">{c.about}</p>
          </Card>
        </div>
      </div>
      {/* Phones: keep Apply and Save in reach */}
      <div className="sticky bottom-[calc(61px+env(safe-area-inset-bottom))] z-30 -mx-4 mt-6 flex items-center gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] lg:hidden">
        <SaveButton slug={job.slug} size="lg" />
        {applied ? (
          <LinkButton href={`/freelance/proposals/${applied.id}`} className="flex-1">
            {p({ en: "View your proposal", ur: "Apna proposal dekhein" })}
          </LinkButton>
        ) : (
          <LinkButton href={`/freelance/jobs/${job.slug}/apply`} className="flex-1" data-testid="apply-now-mobile">
            {p({ en: "Apply now", ur: "Abhi apply karein" })}
          </LinkButton>
        )}
      </div>
    </div>
  );
}

function Detail({ icon: Icon, big, small }: { icon: typeof Clock; big: string; small: string }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" aria-hidden />
      <div>
        <p className="font-semibold text-slate-900">{big}</p>
        <p className="text-sm text-slate-500">{small}</p>
      </div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-slate-500">{k}:</dt> <dd className="inline font-medium text-slate-800">{v}</dd>
    </div>
  );
}
function FitRow({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />}
      <span className="text-slate-700">{text}</span>
    </li>
  );
}

/** Report a listing as suspicious. Scam listings teach the warning signs; genuine ones explain why they're fine. */
function ReportJob({ slug }: { slug: string }) {
  const { p } = useApp();
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<SafetyRes | null>(null);
  return (
    <div className="mt-3" data-testid="report-job">
      {!res ? (
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          busy={busy}
          onClick={async () => {
            setBusy(true);
            const r = await reportJob(slug);
            setRes(r);
            setBusy(false);
            if (r && "correct" in r) sathiBus.emit(r.correct ? "celebrate" : "sad");
          }}
        >
          <Flag className="h-4 w-4 text-red-600" aria-hidden /> {p({ en: "Report as suspicious", ur: "Mashkook report karein" })}
        </Button>
      ) : res.ok ? (
        <div className={res.correct ? "rounded-xl bg-jade-50 p-3 text-sm text-jade-900 ring-1 ring-jade-100" : "rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100"} data-testid="report-result">
          <p className="font-semibold">{res.correct ? p({ en: "Correct: this is a scam.", ur: "Sahi: yeh scam hai." }) : p({ en: "Not a scam.", ur: "Scam nahi." })}{res.xpAwarded ? ` +${res.xpAwarded} XP` : ""}</p>
          <p className="mt-1">{p(res.message)}</p>
          {res.signs.length > 0 && (
            <ul className="mt-2 list-disc pl-5">
              {res.signs.map((s, i) => (
                <li key={i}>{p(s)}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-sm text-red-700">{p(res.message)}</p>
      )}
    </div>
  );
}
