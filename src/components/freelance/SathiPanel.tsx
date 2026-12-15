"use client";
// Sathi, the Freelancing Lab mentor: a side panel on every page. It knows which page the
// learner is on and sends their own profile, gig, job and proposal with each question, so
// answers are about their work. Suggested questions change with the page.
import { AiText } from "../AiText";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import { getJob, type Bi } from "@content/freelance";
import { FL_MENTOR_MAX_QUESTION, type FlMentorPage } from "@/lib/freelance/api";
import { askSathi, newRequestId } from "@/services/freelanceService";
import { useApp } from "../AppProvider";
import { useFreelance } from "./FreelanceProvider";
import { cx } from "./ui";

type Msg = { role: "you" | "mentor" | "error"; text: string };

const SUGGEST: Record<FlMentorPage, Bi[]> = {
  dashboard: [
    { en: "What should I do next to win my first client?", ur: "Pehla client jeetne ke liye agla qadam kya ho?" },
    { en: "Which jobs fit my profile best?", ur: "Kaunsi jobs meri profile se sab se zyada milti hain?" },
  ],
  profile: [
    { en: "Is my title specific enough?", ur: "Kya mera title kaafi wazeh hai?" },
    { en: "How can I make my overview more convincing?", ur: "Main apna overview zyada pur-asar kaise banaun?" },
    { en: "Is my hourly rate right for my level?", ur: "Kya mera hourly rate mere level ke liye theek hai?" },
  ],
  gig: [
    { en: "Is my gig title good for search?", ur: "Kya mera gig title search ke liye achha hai?" },
    { en: "Are my three packages priced well?", ur: "Kya mere teen packages ki pricing theek hai?" },
    { en: "What would make buyers trust this gig?", ur: "Buyers is gig par bharosa kyun karein?" },
  ],
  jobs: [
    { en: "Which of these jobs suit a beginner like me?", ur: "In mein se kaunsi jobs mujh jaise beginner ke liye theek hain?" },
    { en: "How do I spot a good client?", ur: "Achha client kaise pehchanun?" },
  ],
  job: [
    { en: "What is this client really looking for?", ur: "Yeh client asal mein kya chahta hai?" },
    { en: "Am I a good fit for this job?", ur: "Kya main is job ke liye munasib hoon?" },
    { en: "What should I bid?", ur: "Mujhe kitni bid deni chahiye?" },
  ],
  proposal: [
    { en: "Is my opening line strong?", ur: "Kya meri pehli line mazboot hai?" },
    { en: "What am I missing from the job post?", ur: "Job post ki kaunsi baat mujh se reh gayi?" },
    { en: "Is my bid too high or too low?", ur: "Kya meri bid zyada ya kam hai?" },
  ],
  proposals: [
    { en: "Why might my proposal have been rejected?", ur: "Mera proposal reject kyun hua hoga?" },
    { en: "How should I reply to a client who asks for more information?", ur: "Mazeed maloomat maangne wale client ko kaise jawab dun?" },
  ],
};

const PAGE_LABEL: Record<FlMentorPage, Bi> = {
  dashboard: { en: "your dashboard", ur: "aap ka dashboard" },
  profile: { en: "your profile", ur: "aap ki profile" },
  gig: { en: "this gig", ur: "yeh gig" },
  jobs: { en: "the job board", ur: "job board" },
  job: { en: "this job", ur: "yeh job" },
  proposal: { en: "this proposal", ur: "yeh proposal" },
  proposals: { en: "your proposals", ur: "aap ke proposals" },
};

export function SathiPanel() {
  const { p, lang } = useApp();
  const { sathi, sathiOpen, closeSathi, sathiPrefill } = useFreelance();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (sathiOpen) {
      if (sathiPrefill) setDraft(sathiPrefill);
      setTimeout(() => input.current?.focus(), 50);
    }
  }, [sathiOpen, sathiPrefill]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);
  useEffect(() => {
    if (!sathiOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSathi();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sathiOpen, closeSathi]);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    const history = msgs.filter((m) => m.role !== "error").map((m) => ({ role: m.role as "you" | "mentor", text: m.text }));
    setMsgs((m) => [...m, { role: "you", text: q }]);
    setDraft("");
    setBusy(true);
    const r = await askSathi({
      requestId: newRequestId(),
      question: q,
      lang,
      page: sathi.page,
      jobSlug: sathi.jobSlug,
      gig: sathi.gig,
      proposal: sathi.proposal,
      profile: sathi.page === "profile" ? sathi.profile : undefined,
      history,
    });
    setBusy(false);
    if (r.ok) {
      setMsgs((m) => [...m, { role: "mentor", text: r.reply }]);
      if (r.usage) setUsage(r.usage);
    } else {
      setMsgs((m) => [...m, { role: "error", text: p(r.message) }]);
      if (r.usage) setUsage(r.usage);
      if (r.code === "mentor_failed" || r.code === "rate_limited") setDraft(q);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(draft.trim());
  };

  if (!sathiOpen) return null;
  const job = sathi.jobSlug ? getJob(sathi.jobSlug) : undefined;
  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-slate-900/30 lg:pointer-events-none lg:bg-transparent" role="dialog" aria-modal="false" aria-label="Sathi" data-testid="sathi-panel">
      <div className="absolute inset-0 lg:hidden" onClick={closeSathi} aria-hidden />
      <div className="pointer-events-auto relative flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-[420px] lg:border-l lg:border-slate-200">
        <header className="border-b border-slate-200 bg-gradient-to-br from-iris-50 to-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-iris-600 text-white">
                <Sparkles className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-bold text-slate-900">Sathi</h2>
                <p className="text-xs text-slate-500">{p({ en: "Your freelancing mentor", ur: "Aap ka freelancing mentor" })}{usage && ` · ${usage.used}/${usage.limit} ${p({ en: "this month", ur: "is mahine" })}`}</p>
              </div>
            </div>
            <button type="button" onClick={closeSathi} className="rounded-full p-2 text-slate-500 hover:bg-white" aria-label={p({ en: "Close Sathi", ur: "Sathi band karein" })}>
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
            {p({ en: "Looking at: ", ur: "Dekh raha hai: " })}
            <strong className="text-slate-800">{job ? job.title : p(PAGE_LABEL[sathi.page])}</strong>
          </p>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {msgs.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
              {p({
                en: "Ask me about your profile, gigs, jobs or proposals. I can see what you're working on, so my answers are about your work. I'll point you in the right direction; the decisions are yours.",
                ur: "Apni profile, gigs, jobs ya proposals ke baare mein poochein. Main dekh sakta hoon aap kis par kaam kar rahe hain, is liye jawab aap ke kaam ke baare mein honge. Main rasta dikhaunga; faisle aap ke.",
              })}
            </p>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "you" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={cx(
                  "max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  m.role === "you" ? "rounded-br-md bg-jade-600 text-white" : m.role === "error" ? "bg-red-50 text-red-800" : "rounded-bl-md bg-slate-100 text-slate-900",
                )}
                data-testid={m.role === "mentor" ? "sathi-reply" : m.role === "error" ? "sathi-error" : undefined}
              >
                {m.role === "you" ? m.text : <AiText text={m.text} />}
              </div>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Sathi is reading your work…", ur: "Sathi aap ka kaam parh raha hai…" })}
            </p>
          )}
          <div ref={end} />
        </div>

        <div className="border-t border-slate-200 p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {SUGGEST[sathi.page].map((q, i) => (
              <button key={i} type="button" disabled={busy} onClick={() => send(p(q))} className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-iris-500 hover:text-iris-700 disabled:opacity-50" data-testid="sathi-suggest">
                {p(q)}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex items-end gap-2">
            <textarea
              ref={input}
              rows={2}
              value={draft}
              maxLength={FL_MENTOR_MAX_QUESTION}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) submit(e);
              }}
              placeholder={p({ en: "Ask Sathi…", ur: "Sathi se poochein…" })}
              className="flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-iris-500 focus:ring-2 focus:ring-iris-500/20"
              aria-label={p({ en: "Your question", ur: "Aap ka sawal" })}
              data-testid="sathi-input"
            />
            <button type="submit" disabled={busy || !draft.trim()} className="rounded-xl bg-iris-600 p-3 text-white disabled:opacity-50" aria-label={p({ en: "Send", ur: "Bhejein" })} data-testid="sathi-send">
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
