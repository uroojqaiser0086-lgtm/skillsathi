"use client";
// One simulated contract: chat with the client on the left, the current step on the right.
// Steps: interview → offer → work and delivery → revision → payment and review.
import { sathiBus } from "@/components/nav/sathiBus";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, CircleDollarSign, MessageSquare, Send, Star, XCircle } from "lucide-react";
import { ART, getJob } from "@content/freelance";
import { CATEGORY_LABS, type Note, type RevisionChoice, type WorkRef } from "@/lib/freelance/contract";
import { catItem, LAB_META } from "@/lib/portfolio/catalog";
import { loadAllBest } from "@/services/portfolioService";
import { chatWithClient, contractAction, listContracts, type Contract } from "@/services/contractService";
import { newRequestId } from "@/services/freelanceService";
import { useApp } from "../../AppProvider";
import { useFreelance } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { Avatar, Button, Card, CardHeader, EmptyState, PageLoading, Pill, ScoreBar, SimBadge, Stars, cx, inputCls, usd } from "../ui";

const STEPS = [
  { key: "interview", en: "Interview", ur: "Interview" },
  { key: "negotiation", en: "Offer", ur: "Offer" },
  { key: "active", en: "Work", ur: "Kaam" },
  { key: "revision", en: "Revision", ur: "Revision" },
  { key: "completed", en: "Paid", ur: "Payment" },
] as const;
const stepIndex = (s: string) => (s === "delivered" ? 3 : Math.max(0, STEPS.findIndex((x) => x.key === s)));

export function NotesList({ notes }: { notes: Note[] }) {
  const { p } = useApp();
  if (!notes.length) return null;
  return (
    <ul className="mt-3 space-y-1.5 text-sm" data-testid="contract-notes">
      {notes.map((n, i) => (
        <li key={i} className="flex gap-2">
          {n.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />}
          <span>{p(n.msg)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContractWorkspace({ id }: { id: string }) {
  const { p, lang, refresh } = useApp();
  const { toast } = useFreelance();
  const [c, setC] = useState<Contract | null | undefined>(undefined);
  const [notes, setNotes] = useState<Note[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    listContracts()
      .then((xs) => setC(xs.find((x) => x.id === id) ?? null))
      .catch(() => setC(null));
  }, [id]);
  const job = c ? getJob(c.jobSlug) : undefined;

  async function act(action: string, body: Record<string, unknown>) {
    if (!c) return;
    setBusy(true);
    const r = await contractAction(c, action, body);
    setBusy(false);
    if (!r.ok) return toast("error", p(r.message));
    setC(r.contract);
    setNotes(r.notes ?? []);
    // Sathi reacts: sad (then encouraging) when the client declines or asks for changes, happy when it goes well
    const stage = r.contract.state.stage;
    if (stage === "declined" || (stage === "revision" && action === "deliver")) sathiBus.emit("sad");
    else if (stage === "completed" || (r.notes ?? []).every((n) => n.ok)) sathiBus.emit("celebrate");
    else if ((r.notes ?? []).some((n) => !n.ok)) sathiBus.emit("sad");
    if (r.xpAwarded) {
      toast("success", `+${r.xpAwarded} XP`);
      void refresh();
    }
  }

  if (c === undefined) return <PageLoading />;
  if (!c || !job)
    return <EmptyState icon={<MessageSquare className="h-6 w-6" aria-hidden />} title={p({ en: "Contract not found", ur: "Contract nahi mila" })} />;
  const st = c.state;
  const si = stepIndex(st.stage);

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6" data-testid="contract-workspace">
      <Link href="/freelance/contracts" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "My contracts", ur: "Mere contracts" })}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{job.title}</h1>
        <SimBadge />
        {st.stage === "declined" && <Pill tone="red">{p({ en: "Not hired", ur: "Hire nahi hua" })}</Pill>}
      </div>
      <p className="text-sm text-slate-600">
        {job.client.name} · {job.client.company}
      </p>

      <ol className="mt-5 flex flex-wrap gap-2" aria-label={p({ en: "Contract steps", ur: "Contract ke qadam" })}>
        {STEPS.map((s, i) => (
          <li key={s.key} className={cx("rounded-full px-3 py-1 text-xs font-semibold", st.stage === "declined" ? "bg-slate-100 text-slate-400" : i < si ? "bg-jade-100 text-jade-800" : i === si ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500")} aria-current={i === si ? "step" : undefined}>
            {i + 1}. {p(s)}
          </li>
        ))}
      </ol>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_440px]">
        <ClientChat c={c} setC={setC} lang={lang} />
        <div className="space-y-5">
          <Card>
            {st.stage === "interview" && <InterviewStep c={c} busy={busy} onSubmit={(answers) => act("interview", { answers })} />}
            {st.stage === "negotiation" && <OfferStep c={c} busy={busy} onAct={(b) => act("negotiate", b)} />}
            {(st.stage === "active" || (st.stage === "revision" && st.revision?.response)) && <DeliverStep c={c} busy={busy} onDeliver={(b) => act("deliver", b)} />}
            {st.stage === "revision" && st.revision && !st.revision.response && <RevisionStep c={c} busy={busy} onRespond={(b) => act("revision", b)} />}
            {st.stage === "completed" && <CompletedStep c={c} />}
            {st.stage === "declined" && (
              <div>
                <CardHeader title={p({ en: "The client hired someone else", ur: "Client ne kisi aur ko hire kiya" })} sub={p({ en: `Your interview score: ${st.interview?.score ?? 0}%. You need 50% to be hired. Read the notes below, then try another job.`, ur: `Aap ka interview score: ${st.interview?.score ?? 0}%. Hire hone ke liye 50% chahiye. Neeche notes parhein, phir doosri job try karein.` })} />
                {st.interview && Object.values(st.interview.notes).map((n, i) => <NotesList key={i} notes={n} />)}
              </div>
            )}
            <NotesList notes={notes} />
          </Card>
          {st.terms && <TermsCard c={c} />}
          <Card>
            <CardHeader title={p({ en: "Activity", ur: "Sargarmi" })} />
            <ul className="space-y-1 text-sm text-slate-600">
              {st.events.slice().reverse().map((e, i) => (
                <li key={i}>• {e.text}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ClientChat({ c, setC, lang }: { c: Contract; setC: (c: Contract) => void; lang: "en" | "ur" }) {
  const { p } = useApp();
  const job = getJob(c.jobSlug)!;
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const live = !["completed", "declined"].includes(c.state.stage);
  async function send() {
    if (!msg.trim()) return;
    setBusy(true);
    setErr(null);
    const r = await chatWithClient(c, msg.trim(), lang, newRequestId());
    setBusy(false);
    if (!r.ok) return setErr(p(r.message));
    setMsg("");
    setC({ ...c, state: { ...c.state, chat: r.chat } });
  }
  return (
    <Card className="flex min-h-[520px] flex-col" data-testid="client-chat">
      <CardHeader title={p({ en: "Messages", ur: "Paighamat" })} sub={p({ en: "The client is an AI role-play, separate from Sathi. Prices, ratings and payment are decided by the steps on the right, not by chat.", ur: "Client ek AI role-play hai, Sathi se alag. Qeemat, rating aur payment daayen qadam tay karte hain, chat nahi." })} />
      <div className="flex-1 space-y-3 overflow-y-auto" aria-live="polite">
        {c.state.chat.map((m, i) => (
          <div key={i} className={cx("flex gap-2", m.from === "you" && "flex-row-reverse")}>
            {m.from === "client" && <Avatar choice={{ kind: "initials", color: "#334155" }} name={job.client.name} size={32} />}
            <div className={cx("max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px]", m.from === "you" ? "bg-slate-900 text-white" : m.from === "client" ? "bg-slate-100 text-slate-800" : "bg-amber-50 text-amber-900")}>{m.text}</div>
          </div>
        ))}
      </div>
      {live && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="flex gap-2">
            <input className={inputCls()} value={msg} maxLength={500} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !busy && send()} placeholder={p({ en: "Ask the client a question...", ur: "Client se sawal poochein..." })} aria-label={p({ en: "Message to client", ur: "Client ko paigham" })} />
            <Button onClick={send} busy={busy} aria-label={p({ en: "Send", ur: "Bhejein" })}>
              <Send className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
        </div>
      )}
    </Card>
  );
}

function InterviewStep({ c, busy, onSubmit }: { c: Contract; busy: boolean; onSubmit: (a: Record<string, string>) => void }) {
  const { p } = useApp();
  const [a, setA] = useState<Record<string, string>>({});
  const wc = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
  return (
    <div data-testid="interview-step">
      <CardHeader title={p({ en: "Interview", ur: "Interview" })} sub={p({ en: "Answer like you would on a real platform: specific, relevant and short (25-160 words each). Longer is not better.", ur: "Asal platform ki tarah jawab dein: thos, mutaliq aur mukhtasar (har ek 25-160 alfaz). Lamba behtar nahi." })} />
      <div className="space-y-4">
        {c.state.questions.map((q) => (
          <label key={q.id} className="block">
            <span className="text-sm font-semibold">{q.q}</span>
            <textarea className={cx(inputCls(), "mt-1 min-h-[96px]")} value={a[q.id] ?? ""} maxLength={1500} onChange={(e) => setA({ ...a, [q.id]: e.target.value })} data-testid={`iv-${q.id}`} />
            <span className="text-xs text-slate-500">{wc(a[q.id] ?? "")} {p({ en: "words", ur: "alfaz" })}</span>
          </label>
        ))}
      </div>
      <Button className="mt-4 w-full" busy={busy} onClick={() => onSubmit(a)} data-testid="submit-interview">
        {p({ en: "Send answers", ur: "Jawab bhejein" })}
      </Button>
    </div>
  );
}

function OfferStep({ c, busy, onAct }: { c: Contract; busy: boolean; onAct: (b: Record<string, unknown>) => void }) {
  const { p } = useApp();
  const job = getJob(c.jobSlug)!;
  const n = c.state.negotiation!;
  const last = n.rounds[n.rounds.length - 1];
  const onTable = last && typeof last.reply === "number" ? last.reply : n.offer;
  const [amount, setAmount] = useState(Math.round(onTable * 1.15));
  const [reason, setReason] = useState("");
  const [drop, setDrop] = useState("");
  return (
    <div data-testid="offer-step">
      <CardHeader title={p({ en: "The client's offer", ur: "Client ki offer" })} sub={p({ en: `Client's posted budget: $${job.budget[0]}-${job.budget[1]}. You get at most two counter-offers.`, ur: `Client ka budget: $${job.budget[0]}-${job.budget[1]}. Zyada se zyada do counter offers.` })} />
      <p className="text-3xl font-bold" data-testid="offer-amount">{usd(onTable)}</p>
      <Button className="mt-3 w-full" busy={busy} onClick={() => onAct({ kind: "accept" })} data-testid="accept-offer">
        {p({ en: `Accept ${usd(onTable)}`, ur: `${usd(onTable)} qubool karein` })}
      </Button>
      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-sm font-semibold">{p({ en: "Counter-offer", ur: "Counter offer" })}</p>
        <input type="number" min={1} className={cx(inputCls(), "mt-2")} value={amount} onChange={(e) => setAmount(Number(e.target.value))} aria-label={p({ en: "Your price in USD", ur: "Aap ki qeemat USD mein" })} data-testid="counter-amount" />
        <textarea className={cx(inputCls(), "mt-2 min-h-[80px]")} value={reason} maxLength={800} onChange={(e) => setReason(e.target.value)} placeholder={p({ en: "Why is this fair? (what's included, time needed, value)", ur: "Yeh munasib kyun? (kya shamil, kitna waqt, faida)" })} data-testid="counter-reason" />
        <Button variant="secondary" className="mt-2 w-full" busy={busy} onClick={() => onAct({ kind: "counter", amount, reason })} data-testid="send-counter">
          {p({ en: "Send counter-offer", ur: "Counter offer bhejein" })}
        </Button>
      </div>
      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-sm font-semibold">{p({ en: "Or keep your rate and reduce the scope", ur: "Ya apna rate rakhein aur kaam kam karein" })}</p>
        <select className={cx(inputCls(), "mt-2")} value={drop} onChange={(e) => setDrop(e.target.value)} aria-label={p({ en: "Deliverable to remove", ur: "Hatane wala deliverable" })}>
          <option value="">{p({ en: "Choose a deliverable to remove", ur: "Hatane ke liye deliverable chunein" })}</option>
          {job.deliverables.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <Button variant="secondary" className="mt-2 w-full" disabled={!drop} busy={busy} onClick={() => onAct({ kind: "scope", drop })}>
          {p({ en: "Propose smaller scope", ur: "Kam scope propose karein" })}
        </Button>
      </div>
    </div>
  );
}

function DeliverStep({ c, busy, onDeliver }: { c: Contract; busy: boolean; onDeliver: (b: Record<string, unknown>) => void }) {
  const { p } = useApp();
  const job = getJob(c.jobSlug)!;
  const t = c.state.terms!;
  const again = c.state.deliveries.length > 0;
  const [done, setDone] = useState<string[]>(again ? c.state.deliveries[c.state.deliveries.length - 1].done : []);
  const [note, setNote] = useState("");
  const arts = useMemo(() => ART.filter((a) => a.category === job.category).slice(0, 3), [job.category]);
  const [art, setArt] = useState<string | null>(null);
  const [work, setWork] = useState<WorkRef | null>(null);
  const [mine, setMine] = useState<WorkRef[] | null>(null);
  useEffect(() => {
    loadAllBest()
      .then((best) => {
        const fit = CATEGORY_LABS[job.category] ?? [];
        const list = Object.values(best)
          .filter((b) => ["excel", "canva", "marketing", "cross"].includes(b.lab) && catItem(b.id))
          .map((b) => ({ lab: b.lab as WorkRef["lab"], id: b.id, percent: b.best }))
          .sort((a, b) => Number(fit.includes(b.lab)) - Number(fit.includes(a.lab)) || b.percent - a.percent)
          .slice(0, 8);
        setMine(list);
      })
      .catch(() => setMine([]));
  }, [job.category]);
  return (
    <div data-testid="deliver-step">
      <CardHeader title={again ? p({ en: "Send the updated delivery", ur: "Updated delivery bhejein" }) : p({ en: "Work on the project and deliver", ur: "Project par kaam aur delivery" })} sub={p({ en: `Tick what you've completed, attach your work and write a short delivery message. Revisions included: ${t.revisions}.`, ur: `Jo mukammal kiya tick karein, apna kaam lagayein aur mukhtasar delivery paigham likhein. Shamil revisions: ${t.revisions}.` })} />
      <p className="text-sm font-semibold">{p({ en: "Agreed scope", ur: "Tay shuda kaam" })}</p>
      <div className="mt-2 space-y-1.5">
        {t.scope.map((d) => (
          <label key={d} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={done.includes(d)} onChange={(e) => setDone(e.target.checked ? [...done, d] : done.filter((x) => x !== d))} />
            {d}
          </label>
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold">{p({ en: "Attach your own lab work (best)", ur: "Apna lab kaam lagayein (behtareen)" })}</p>
      {mine === null ? (
        <p className="text-xs text-slate-500">…</p>
      ) : mine.length === 0 ? (
        <p className="mt-1 text-xs text-slate-500">{p({ en: "No lab work yet. Finish a Design Studio, Excel Lab or Marketing Studio task to attach real work, or use a sample below.", ur: "Abhi koi lab kaam nahi. Asal kaam lagane ke liye Design Studio, Excel Lab ya Marketing Studio ka kaam karein, ya neeche sample use karein." })}</p>
      ) : (
        <div className="mt-2 space-y-1.5" data-testid="attach-work">
          {mine.map((w) => (
            <label key={w.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 text-sm">
              <input type="radio" name="work" checked={work?.id === w.id} onChange={() => { setWork(w); setArt(null); }} />
              <span className="min-w-0 flex-1 truncate">{p(catItem(w.id)!.title)}</span>
              <span className="text-xs text-slate-500">{p(LAB_META[w.lab].label)} · {w.percent}%</span>
            </label>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs font-semibold text-slate-500">{p({ en: "Or a sample image", ur: "Ya sample tasveer" })}</p>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {arts.map((a) => (
          <button key={a.id} type="button" onClick={() => { setArt(a.id); setWork(null); }} className={cx("overflow-hidden rounded-lg ring-2", art === a.id ? "ring-slate-900" : "ring-transparent")} aria-pressed={art === a.id} aria-label={a.title}>
            <SampleArt id={a.id} />
          </button>
        ))}
      </div>
      <textarea className={cx(inputCls(), "mt-4 min-h-[110px]")} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder={p({ en: "Hi! Attached is... How to use it... Let me know if you'd like any changes.", ur: "Salam! Attached hai... Isay kaise use karein... Koi tabdeeli chahiye to batayein." })} data-testid="delivery-note" />
      <Button className="mt-3 w-full" busy={busy} onClick={() => onDeliver({ note, done, artId: art, work })} data-testid="send-delivery">
        {p({ en: "Deliver work", ur: "Kaam deliver karein" })}
      </Button>
    </div>
  );
}

function RevisionStep({ c, busy, onRespond }: { c: Contract; busy: boolean; onRespond: (b: { choice: RevisionChoice; text: string }) => void }) {
  const { p } = useApp();
  const rv = c.state.revision!;
  const [choice, setChoice] = useState<RevisionChoice | "">("");
  const [text, setText] = useState("");
  const opts: { v: RevisionChoice; l: { en: string; ur: string } }[] = [
    { v: "do_it", l: { en: "Do it as part of this contract", ur: "Is contract ke hisse ke tor par kar dein" } },
    { v: "paid_addon", l: { en: "Explain it's extra and offer a paid add-on", ur: "Batayein yeh extra hai aur paid add-on offer karein" } },
    { v: "free_extra", l: { en: "Do the extra work for free", ur: "Extra kaam muft kar dein" } },
    { v: "refuse", l: { en: "Refuse", ur: "Inkaar" } },
  ];
  return (
    <div data-testid="revision-step">
      <CardHeader title={p({ en: `The client asked for changes (round ${(c.state.pastRevisions?.length ?? 0) + 1} of ${c.state.terms?.revisions ?? 2})`, ur: `Client ne tabdeeli maangi (round ${(c.state.pastRevisions?.length ?? 0) + 1} / ${c.state.terms?.revisions ?? 2})` })} sub={p({ en: "Decide if this is inside the agreed scope, then reply.", ur: "Faisla karein yeh tay shuda kaam ke andar hai ya nahi, phir jawab dein." })} />
      <blockquote className="rounded-xl bg-slate-50 p-3 text-sm italic">"{rv.request}"</blockquote>
      <fieldset className="mt-3 space-y-1.5">
        <legend className="sr-only">{p({ en: "Your decision", ur: "Aap ka faisla" })}</legend>
        {opts.map((o) => (
          <label key={o.v} className="flex items-center gap-2 text-sm">
            <input type="radio" name="rev" checked={choice === o.v} onChange={() => setChoice(o.v)} data-testid={`rev-${o.v}`} /> {p(o.l)}
          </label>
        ))}
      </fieldset>
      <textarea className={cx(inputCls(), "mt-3 min-h-[80px]")} value={text} maxLength={1200} onChange={(e) => setText(e.target.value)} placeholder={p({ en: "Your reply to the client", ur: "Client ko aap ka jawab" })} data-testid="rev-text" />
      <Button className="mt-3 w-full" disabled={!choice} busy={busy} onClick={() => choice && onRespond({ choice, text })} data-testid="send-revision">
        {p({ en: "Reply", ur: "Jawab dein" })}
      </Button>
    </div>
  );
}

function TermsCard({ c }: { c: Contract }) {
  const { p } = useApp();
  const t = c.state.terms!;
  return (
    <Card data-testid="terms-card">
      <CardHeader title={p({ en: "Contract terms", ur: "Contract ki sharait" })} />
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-slate-500">{p({ en: "Price", ur: "Qeemat" })}</dt>
          <dd className="font-semibold">{usd(t.price)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">{p({ en: "Deadline", ur: "Deadline" })}</dt>
          <dd className="font-semibold">{t.days} {p({ en: "days", ur: "din" })}</dd>
        </div>
        <div>
          <dt className="text-slate-500">{p({ en: "Revisions", ur: "Revisions" })}</dt>
          <dd className="font-semibold">{t.revisions}</dd>
        </div>
      </dl>
      <ul className="mt-3 space-y-1 text-sm">
        {t.milestones.map((m) => (
          <li key={m.title} className="flex justify-between">
            <span>{m.title}</span>
            <span className="font-medium">{usd(m.amount)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CompletedStep({ c }: { c: Contract }) {
  const { p } = useApp();
  const r = c.state.review!;
  const e = c.state.earnings!;
  const parts: [keyof typeof r.parts, { en: string; ur: string }][] = [
    ["communication", { en: "Communication", ur: "Rabta" }],
    ["quality", { en: "Quality", ur: "Maiyar" }],
    ["timeliness", { en: "On time", ur: "Waqt par" }],
    ["professionalism", { en: "Professionalism", ur: "Professionalism" }],
  ];
  return (
    <div data-testid="completed-step">
      <CardHeader title={p({ en: "Contract complete", ur: "Contract mukammal" })} sub={p({ en: "Rating and review come from your decisions in this contract.", ur: "Rating aur review is contract mein aap ke faislon se aaye." })} />
      <div className="flex items-center gap-3">
        <Stars value={r.rating} size={22} />
        <span className="text-2xl font-bold" data-testid="contract-rating">{r.rating.toFixed(1)}</span>
      </div>
      <blockquote className="mt-2 rounded-xl bg-slate-50 p-3 text-sm italic">"{r.text}"</blockquote>
      <div className="mt-4 space-y-2">
        {parts.map(([k, l]) => (
          <div key={k}>
            <div className="flex justify-between text-xs">
              <span>{p(l)}</span>
              <span>{r.parts[k]}%</span>
            </div>
            <ScoreBar value={r.parts[k]} />
          </div>
        ))}
      </div>
      <EarningsBreakdown e={e} />
    </div>
  );
}

export function EarningsBreakdown({ e }: { e: NonNullable<Contract["state"]["earnings"]> }) {
  const { p } = useApp();
  return (
    <div className="mt-5 rounded-xl bg-jade-50 p-4 ring-1 ring-jade-100" data-testid="earnings-breakdown">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <CircleDollarSign className="h-4 w-4" aria-hidden /> {p({ en: "Simulated payment", ur: "Simulated payment" })}
      </p>
      <dl className="mt-2 space-y-1 text-sm">
        <Row l={p({ en: "Client paid", ur: "Client ne diya" })} v={usd(e.gross)} />
        <Row l={p({ en: `Platform fee (${e.feePct}%)`, ur: `Platform fee (${e.feePct}%)` })} v={`- ${usd(e.fee)}`} />
        <Row l={p({ en: "Withdrawal fee", ur: "Withdrawal fee" })} v={`- ${usd(e.withdrawFee)}`} />
        <Row l={p({ en: "You receive", ur: "Aap ko milta hai" })} v={usd(e.received)} bold />
        <Row l={p({ en: `In PKR (simulated rate ${e.rate})`, ur: `PKR mein (simulated rate ${e.rate})` })} v={`Rs ${e.pkr.toLocaleString("en-US")}`} bold />
      </dl>
      <p className="mt-2 text-xs text-slate-600">{p({ en: "Practice numbers only. Real fees and exchange rates change; always check the platform and your bank.", ur: "Sirf practice ke numbers. Asal fees aur exchange rate badalte hain; hamesha platform aur bank se check karein." })}</p>
    </div>
  );
}

function Row({ l, v, bold }: { l: string; v: string; bold?: boolean }) {
  return (
    <div className={cx("flex justify-between", bold && "font-semibold")}>
      <dt>{l}</dt>
      <dd>{v}</dd>
    </div>
  );
}

export { Star };
