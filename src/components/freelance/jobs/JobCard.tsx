"use client";
// One job in the marketplace list, laid out like a real job board card.
import Link from "next/link";
import { BadgeCheck, CheckCircle2, Heart, MapPin } from "lucide-react";
import { DURATION_LABEL, EXPERIENCE_LABEL, PROPOSAL_BAND_LABEL, type FlJob } from "@content/freelance";
import { useApp } from "../../AppProvider";
import { useFreelance } from "../FreelanceProvider";
import { Pill, SkillChip, Stars, cx, hoursAgo, money } from "../ui";

export function budgetLine(job: FlJob, p: (b: { en: string; ur: string }) => string) {
  return job.type === "fixed" ? `${p({ en: "Fixed-price", ur: "Fixed price" })} · ${p({ en: "Est. budget", ur: "Andaazan budget" })}: $${job.budget[0]}` : `${p({ en: "Hourly", ur: "Hourly" })}: $${job.budget[0]} to $${job.budget[1]}`;
}

export function SaveButton({ slug, size = "md" }: { slug: string; size?: "md" | "lg" }) {
  const { p } = useApp();
  const { isSaved, toggleSaved } = useFreelance();
  const on = isSaved(slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(slug);
      }}
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full border transition", size === "lg" ? "h-11 w-11" : "h-9 w-9", on ? "border-jade-600 bg-jade-50 text-jade-700" : "border-slate-300 text-slate-500 hover:border-jade-600 hover:text-jade-700")}
      aria-pressed={on}
      aria-label={on ? p({ en: "Remove from saved jobs", ur: "Saved jobs se hatayein" }) : p({ en: "Save job", ur: "Job save karein" })}
      data-testid={`save-${slug}`}
    >
      <Heart className="h-4 w-4" fill={on ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

export function JobCard({ job, fit }: { job: FlJob; fit?: number }) {
  const { p } = useApp();
  const { proposalFor } = useFreelance();
  const applied = proposalFor(job.slug);
  return (
    <article className="group relative border-b border-slate-200 px-5 py-6 transition hover:bg-slate-50/70 sm:px-7" data-testid="job-card">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            {p({ en: "Posted", ur: "Post hui" })} {hoursAgo(job.postedHoursAgo, p).toLowerCase()}
          </p>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-slate-900">
            <Link href={`/freelance/jobs/${job.slug}`} className="after:absolute after:inset-0 group-hover:text-jade-700 group-hover:underline" data-testid="job-link">
              {job.title}
            </Link>
          </h3>
        </div>
        <div className="relative z-10 flex items-center gap-2">
          <SaveButton slug={job.slug} />
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        <span className="font-medium text-slate-700">{budgetLine(job, p)}</span> · {p(EXPERIENCE_LABEL[job.experience])} · {p({ en: "Est. time", ur: "Andaazan waqt" })}: {p(DURATION_LABEL[job.duration])}
        {job.weeklyHours && `, ${job.weeklyHours === "lt30" ? p({ en: "less than 30 hrs/week", ur: "30 ghante/hafta se kam" }) : p({ en: "30+ hrs/week", ur: "30+ ghante/hafta" })}`}
      </p>
      <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-700">{job.description.join(" ")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {job.skills.slice(0, 6).map((s) => (
          <SkillChip key={s}>{s}</SkillChip>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-500">
        {job.client.paymentVerified ? (
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <BadgeCheck className="h-4 w-4 text-jade-600" aria-hidden /> {p({ en: "Payment verified", ur: "Payment verified" })}
          </span>
        ) : (
          <span>{p({ en: "Payment unverified", ur: "Payment unverified" })}</span>
        )}
        {job.client.rating !== null ? <Stars value={job.client.rating} /> : <span>{p({ en: "No reviews yet", ur: "Abhi reviews nahi" })}</span>}
        <span>
          <strong className="text-slate-700">{money(job.client.totalSpent)}</strong> {p({ en: "spent", ur: "kharch" })}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden /> {job.client.country}
        </span>
        <span>
          {p({ en: "Proposals", ur: "Proposals" })}: <strong className="text-slate-700">{PROPOSAL_BAND_LABEL[job.proposals].label}</strong>
        </span>
      </div>
      {(job.learnerLevel === "beginner" || applied || (fit ?? 0) >= 70) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {applied && (
            <Pill tone="dark">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Applied", ur: "Apply kar diya" })}
            </Pill>
          )}
          {job.learnerLevel === "beginner" && <Pill tone="jade">{p({ en: "Beginner friendly", ur: "Beginners ke liye" })}</Pill>}
          {(fit ?? 0) >= 70 && <Pill tone="iris">{p({ en: "Strong match for your profile", ur: "Aap ki profile se khoob milti hai" })}</Pill>}
        </div>
      )}
    </article>
  );
}
