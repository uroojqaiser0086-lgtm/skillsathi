// Freelancing Lab phase 2: what happens after a client replies. A deterministic contract flow:
// interview → negotiation → active project → delivery → revision → payment → review.
// Every decision is scored by explicit rules on the server, then turned into a simulated
// rating, review and earnings. Nothing is real: no platform, no client, no money.
import { isGibberish } from "@/lib/quality/gibberish";
import { QUALITY_MSG } from "@/lib/quality/text";
import type { Bi, FlJob } from "@content/freelance";
import { hash32, rng } from "@/lib/lab/random";

export type Stage = "chat" | "interview" | "negotiation" | "active" | "delivered" | "revision" | "completed" | "declined";
export type ChatMsg = { from: "client" | "you" | "system"; text: string; at: string };
export type Note = { ok: boolean; msg: Bi };
export type InterviewQ = { id: string; q: string; terms: string[] };
export type Terms = { price: number; days: number; revisions: number; milestones: { title: string; amount: number }[]; scope: string[] };
export type WorkRef = { lab: "excel" | "canva" | "marketing" | "cross"; id: string; percent: number };
export type Delivery = { at: string; note: string; artId: string | null; work?: WorkRef | null; done: string[]; score: number; notes: Note[] };
/** Which of the learner's own labs fits a job category (for attaching real work to a delivery). */
export const CATEGORY_LABS: Record<string, WorkRef["lab"][]> = {
  "graphics-design": ["canva"],
  "digital-marketing": ["marketing", "canva"],
  data: ["excel"],
  "virtual-assistance": ["excel"],
  "writing-translation": ["marketing"],
  "video-animation": ["canva"],
  "programming-tech": ["excel"],
};
export type Revision = { kind: "in_scope" | "out_of_scope"; request: string; extra?: { title: string; price: number }; response?: { choice: RevisionChoice; text: string; score: number; notes: Note[]; addOn: number } };
export type RevisionChoice = "do_it" | "paid_addon" | "free_extra" | "refuse";
export type Review = { rating: number; text: string; parts: { communication: number; quality: number; timeliness: number; professionalism: number } };
export type Earnings = { gross: number; feePct: number; fee: number; net: number; withdrawFee: number; received: number; rate: number; pkr: number };

export type ContractState = {
  stage: Stage;
  chat: ChatMsg[];
  questions: InterviewQ[];
  interview?: { answers: Record<string, string>; score: number; notes: Record<string, Note[]> };
  negotiation?: { offer: number; max: number; rounds: { you: number; reason: string; reply: number | "accept" | "final"; score: number }[]; agreed?: number; dropped?: string };
  terms?: Terms;
  deliveries: Delivery[];
  revision?: Revision;
  /** earlier revision rounds (the current one is in revision) */
  pastRevisions?: Revision[];
  review?: Review;
  earnings?: Earnings;
  events: { at: string; text: string }[];
};

export const FEE_PCT = 10; // simulated platform fee (Upwork-style), clearly labelled as a simulation
export const WITHDRAW_FEE = 2; // simulated withdrawal fee in USD
export const PKR_RATE = 280; // simulated exchange rate, labelled "simulated"

const r = (seed: string) => rng(hash32(seed));
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const lc = (t: string) => t.toLowerCase();
const hasAny = (t: string, xs: string[]) => xs.some((x) => lc(t).includes(x.toLowerCase()));
const now = () => new Date().toISOString();

const GENERIC: Record<string, { id: string; q: string; terms: string[] }[]> = {
  any: [
    { id: "exp", q: "Tell me about a similar project you've done. What was the result?", terms: ["project", "client", "result", "%", "increase", "delivered", "built", "made", "designed", "wrote", "class", "practice"] },
    { id: "process", q: "If I hire you, what would you do in the first three days?", terms: ["first", "day", "brief", "questions", "plan", "draft", "share", "review", "schedule", "research"] },
    { id: "deadline", q: "What would you do if you realised you might miss a deadline?", terms: ["tell", "inform", "update", "early", "message", "honest", "new date", "priority", "communicate", "plan"] },
  ],
};

export function interviewQuestions(job: FlJob): InterviewQ[] {
  const qs = [...GENERIC.any];
  qs.splice(1, 0, { id: "screen", q: job.screening[0] ?? "Why are you a good fit for this job?", terms: job.keywords.slice(0, 12) });
  return qs;
}

export function scoreAnswer(q: InterviewQ, text: string, job: FlJob): { score: number; notes: Note[] } {
  const n = words(text);
  const notes: Note[] = [];
  if (text.trim() && isGibberish(text)) return { score: 0, notes: [{ ok: false, msg: QUALITY_MSG.gibberish }] };
  let s = 0;
  const rel = q.terms.filter((t) => lc(text).includes(t.toLowerCase())).length + job.keywords.filter((k) => lc(text).includes(k.toLowerCase())).length;
  if (rel >= 2) {
    s += 0.35;
    notes.push({ ok: true, msg: { en: "Answers the question for this job.", ur: "Is job ke hisaab se sawal ka jawab." } });
  } else notes.push({ ok: false, msg: { en: "Connect your answer to this client's actual needs and the question asked.", ur: "Jawab ko client ki asal zaroorat aur sawal se joren." } });
  if (/\d/.test(text) || hasAny(text, ["for example", "for instance", "e.g.", "maslan", "jaise"])) {
    s += 0.25;
    notes.push({ ok: true, msg: { en: "Gives a concrete example or number.", ur: "Thos misaal ya number." } });
  } else notes.push({ ok: false, msg: { en: "Add a specific example or a number; clients trust specifics.", ur: "Thos misaal ya number dein; client tafseel par bharosa karte hain." } });
  if (hasAny(text, ["i will", "i'd", "i would", "my approach", "step", "first", "then", "plan", "process"])) {
    s += 0.2;
    notes.push({ ok: true, msg: { en: "Shows how you work.", ur: "Batata hai aap kaise kaam karte hain." } });
  } else notes.push({ ok: false, msg: { en: "Explain how you'd do it (your steps).", ur: "Batayein kaise karenge (aap ke qadam)." } });
  if (n >= 25 && n <= 160) s += 0.2;
  else notes.push({ ok: false, msg: n < 25 ? { en: "Too short to convince a client (25+ words).", ur: "Client ko qaail karne ke liye mukhtasar (25+ alfaz)." } : { en: "Too long for a chat interview: keep it under 160 words.", ur: "Chat interview ke liye lamba: 160 alfaz se kam." } });
  if (hasAny(text, ["guarantee 100%", "best in the world", "never fail", "whatever you want for free"])) {
    s -= 0.2;
    notes.push({ ok: false, msg: { en: "Avoid over-promising; it sounds unprofessional.", ur: "Barhe wade na karein; ghair professional lagta hai." } });
  }
  return { score: Math.max(0, Math.min(1, s)), notes };
}

export function startState(job: FlJob, outcomeMsg: string): ContractState {
  return {
    stage: "interview",
    chat: [{ from: "client", text: outcomeMsg || `Hi, thanks for your proposal. I'd like to ask you a few questions before we decide.`, at: now() }],
    questions: interviewQuestions(job),
    deliveries: [],
    events: [{ at: now(), text: `Client invited you to an interview (${job.client.company}).` }],
    negotiation: { offer: 0, max: 0, rounds: [] },
  };
}

export function submitInterview(st: ContractState, job: FlJob, bid: number, answers: Record<string, string>, seed: string): ContractState {
  const notes: Record<string, Note[]> = {};
  let total = 0;
  for (const q of st.questions) {
    const a = (answers[q.id] ?? "").slice(0, 1500);
    const res = scoreAnswer(q, a, job);
    notes[q.id] = res.notes;
    total += res.score;
  }
  const score = Math.round((total / st.questions.length) * 100);
  const passed = score >= 50;
  const rand = r(`neg:${seed}`);
  const base = job.type === "fixed" ? Math.min(bid || job.budget[1], job.budget[1]) : Math.min(bid || job.budget[1], job.budget[1]);
  const offer = Math.max(1, Math.round(base * (0.78 + rand() * 0.1)));
  const max = Math.max(offer + 1, Math.round(Math.max(base, job.budget[0]) * (0.98 + rand() * 0.08)));
  const msg = passed
    ? `Thanks, that was helpful. I'd like to work with you. My budget for this is $${offer}${job.type === "hourly" ? "/hr" : ""}. Does that work?`
    : `Thank you for your time. I've decided to go with another freelancer whose answers matched what we need more closely. Best of luck!`;
  return {
    ...st,
    stage: passed ? "negotiation" : "declined",
    interview: { answers: Object.fromEntries(st.questions.map((q) => [q.id, (answers[q.id] ?? "").slice(0, 1500)])), score, notes },
    negotiation: { offer, max, rounds: [] },
    chat: [...st.chat, { from: "client", text: msg, at: now() }],
    events: [...st.events, { at: now(), text: passed ? `Interview passed (${score}%). Client offered $${offer}.` : `Interview score ${score}%. The client hired someone else.` }],
  };
}

export type NegAction = { kind: "accept" } | { kind: "counter"; amount: number; reason: string } | { kind: "scope"; drop: string };

export function negotiate(st: ContractState, job: FlJob, a: NegAction): { st: ContractState; notes: Note[] } {
  const n = st.negotiation!;
  const notes: Note[] = [];
  const last = n.rounds[n.rounds.length - 1];
  const onTable = last ? (last.reply === "accept" ? last.you : typeof last.reply === "number" ? last.reply : n.max) : n.offer;
  const finish = (price: number, dropped?: string, text?: string) => {
    const days = job.duration === "lt1" ? 7 : job.duration === "1to3" ? 21 : 30;
    const scope = job.deliverables.filter((d) => d !== dropped);
    const terms: Terms = { price, days, revisions: 2, milestones: [{ title: "First draft", amount: Math.round(price * 0.5) }, { title: "Final delivery", amount: price - Math.round(price * 0.5) }], scope };
    return { ...st, stage: "active" as Stage, negotiation: { ...n, agreed: price, dropped }, terms, chat: [...st.chat, { from: "client" as const, text: text ?? `Great, we have a deal at $${price}. I've funded the first milestone. Looking forward to it!`, at: now() }], events: [...st.events, { at: now(), text: `Contract started at $${price}${dropped ? ` without "${dropped}"` : ""}. Milestone 1 funded (simulated escrow).` }] };
  };
  if (a.kind === "accept") {
    notes.push({ ok: true, msg: { en: "Accepted. Fine if the price is fair for the work.", ur: "Qubool. Theek hai agar qeemat kaam ke hisaab se munasib hai." } });
    if (onTable < job.budget[0] * 0.8) notes.push({ ok: false, msg: { en: "This is well below the client's own stated budget: you could have asked for more, politely.", ur: "Yeh client ke apne budget se kaafi kam hai: adab se zyada maang sakte thay." } });
    return { st: finish(onTable), notes };
  }
  if (a.kind === "scope") {
    if (!job.deliverables.includes(a.drop)) return { st, notes: [{ ok: false, msg: { en: "Pick a deliverable to remove.", ur: "Hatane ke liye deliverable chunein." } }] };
    notes.push({ ok: true, msg: { en: "Reducing scope to match a lower budget is professional: you protect your rate.", ur: "Kam budget ke mutabiq kaam kam karna professional hai: aap apna rate bachate hain." } });
    const price = Math.max(onTable, Math.round(n.max * 0.92));
    return { st: finish(price, a.drop, `That's fair. Let's leave out "${a.drop}" for now and go with $${price}.`), notes };
  }
  const reason = a.reason.slice(0, 800);
  let score = 0;
  if (hasAny(reason, ["scope", "deliverable", "hours", "revisions", "includes", "quality", "research", "time", "posts", "pages", "experience", "portfolio", "value", "result"])) score += 0.6;
  else notes.push({ ok: false, msg: { en: "Explain why your price is fair: what it includes, time needed, or value to the client.", ur: "Batayein aap ki qeemat munasib kyun: kya shamil hai, kitna waqt, ya client ko faida." } });
  if (hasAny(reason, ["thank", "understand", "appreciate", "happy to", "glad"])) score += 0.4;
  else notes.push({ ok: false, msg: { en: "Keep a friendly tone (thank them, show you understand their budget).", ur: "Dostana lehja rakhein (shukriya, budget samajhna)." } });
  if (score >= 0.6) notes.unshift({ ok: true, msg: { en: "A clear, polite counter-offer.", ur: "Wazeh, mohazzab counter offer." } });
  const amount = Math.max(1, Math.round(a.amount));
  let reply: number | "accept" | "final";
  let text: string;
  if (amount <= n.max && score >= 0.6) {
    reply = "accept";
    text = `That makes sense. $${amount} works for me.`;
  } else if (amount <= n.max) {
    reply = Math.round((amount + onTable) / 2);
    text = `I understand, but I can do $${reply}. Can we agree on that?`;
  } else {
    reply = n.max;
    text = `That's above what I can spend. The most I can do is $${n.max}.`;
  }
  if (amount > n.max * 1.6) notes.push({ ok: false, msg: { en: "That's far above the client's budget; very high counters can lose the job.", ur: "Yeh client ke budget se bohat upar hai; bohat zyada maangne se job ja sakti hai." } });
  const rounds = [...n.rounds, { you: amount, reason, reply, score }];
  if (reply === "accept") return { st: finish(amount, undefined, text), notes };
  if (rounds.length >= 2) {
    const price = typeof reply === "number" ? reply : n.max;
    return { st: finish(price, undefined, `${text} Let's go ahead at $${price}.`), notes };
  }
  return { st: { ...st, negotiation: { ...n, rounds }, chat: [...st.chat, { from: "you", text: `I'd suggest $${amount}. ${reason}`.slice(0, 1200), at: now() }, { from: "client", text, at: now() }] }, notes };
}

export function scoreDelivery(st: ContractState, job: FlJob, note: string, done: string[], artId: string | null, work: WorkRef | null = null): Delivery {
  const t = st.terms!;
  const notes: Note[] = [];
  let s = 0;
  const covered = t.scope.filter((d) => done.includes(d));
  s += 0.45 * (covered.length / Math.max(1, t.scope.length));
  if (covered.length === t.scope.length) notes.push({ ok: true, msg: { en: "Everything agreed is delivered.", ur: "Jo tay hua sab deliver hua." } });
  else notes.push({ ok: false, msg: { en: `Missing from the agreed scope: ${t.scope.filter((d) => !done.includes(d)).join(", ")}.`, ur: `Tay shuda kaam mein se missing: ${t.scope.filter((d) => !done.includes(d)).join(", ")}.` } });
  const fits = work && (CATEGORY_LABS[job.category] ?? []).includes(work.lab) && work.percent >= 70;
  if (fits) {
    s += 0.1;
    notes.push({ ok: true, msg: { en: "You attached your own lab work that fits this job: clients trust real samples.", ur: "Aap ne is job ke mutabiq apna lab kaam lagaya: client asal namoonon par bharosa karte hain." } });
  } else if (work || artId) {
    s += 0.05;
    notes.push({ ok: false, msg: work ? { en: "The attached work doesn't fit this job well (or scored under 70%). Attach a passed piece from the matching lab.", ur: "Laga hua kaam is job se kam milta hai (ya 70% se kam). Mutaliq lab ka paas shuda kaam lagayein." } : { en: "Better: attach your own work from the Design Studio, Excel Lab or Marketing Studio instead of a sample image.", ur: "Behtar: sample ki jagah Design Studio, Excel Lab ya Marketing Studio ka apna kaam lagayein." } });
  } else notes.push({ ok: false, msg: { en: "Attach a sample of the work.", ur: "Kaam ka namoona lagayein." } });
  if (hasAny(note, ["attached", "included", "here is", "please find", "delivered"])) s += 0.15;
  else notes.push({ ok: false, msg: { en: "Say clearly what you're delivering.", ur: "Saaf batayein kya deliver kar rahe hain." } });
  if (hasAny(note, ["feedback", "let me know", "changes", "revision", "questions"])) s += 0.15;
  else notes.push({ ok: false, msg: { en: "Invite feedback and remind them of the revisions included.", ur: "Feedback maangein aur shamil revisions yaad dilayein." } });
  if (hasAny(note, ["how to", "use", "upload", "schedule", "file", "format", "open", "next step"])) s += 0.15;
  else notes.push({ ok: false, msg: { en: "Explain how to use the files or what happens next.", ur: "Batayein files kaise use karein ya aage kya." } });
  if (note.trim() && isGibberish(note)) {
    s = Math.min(s, 0.3);
    notes.push({ ok: false, msg: QUALITY_MSG.gibberish });
  }
  void job;
  return { at: now(), note: note.slice(0, 2000), artId, work, done: done.filter((d) => t.scope.includes(d)), score: Math.round(Math.min(1, s) * 100), notes };
}

export function deliver(st: ContractState, job: FlJob, d: Delivery, seed: string): ContractState {
  const round = st.deliveries.length; // 0 = first delivery
  const allowed = st.terms!.revisions; // revision rounds included in the contract
  const missing = st.terms!.scope.filter((x) => !d.done.includes(x));
  let revision: Revision | undefined;
  if (round === 0) {
    if (missing.length) revision = { kind: "in_scope", request: `Thanks! A few things are missing that we agreed on: ${missing.join(", ")}. Could you add them?` };
    else if (r(`rev:${seed}`)() < 0.55) {
      const extra = { title: `${Math.max(3, Math.round(st.terms!.scope.length * 2))} extra pieces for another campaign`, price: Math.max(10, Math.round(st.terms!.price * 0.4)) };
      revision = { kind: "out_of_scope", request: `Looks good! While you're at it, could you also do ${extra.title}? Should be quick.`, extra };
    } else revision = { kind: "in_scope", request: "Nice work. Small change: can you make the main headline/colour a bit stronger so it stands out more?" };
  } else if (round < allowed && (missing.length || d.score < 80)) {
    // A second round only when something agreed is still missing or the delivery note was weak.
    const gap = missing.length ? `still missing: ${missing.join(", ")}` : (d.notes.find((n) => !n.ok)?.msg.en ?? "the files need a clearer explanation").replace(/\.$/, "").toLowerCase();
    revision = { kind: "in_scope", request: `Thanks for the update. One more round please: ${gap}.` };
  }
  const past = st.revision ? [...(st.pastRevisions ?? []), st.revision] : st.pastRevisions;
  const stage: Stage = revision ? "revision" : "completed";
  const label = round === 0 ? `Delivered (quality ${d.score}%). Client asked for a revision.` : revision ? `Delivered again (quality ${d.score}%). Client asked for revision ${round + 1} of ${allowed}.` : `Final delivery (quality ${d.score}%).`;
  return { ...st, stage, deliveries: [...st.deliveries, d], revision: revision ?? st.revision, pastRevisions: revision ? past : st.pastRevisions, chat: [...st.chat, { from: "you", text: d.note.slice(0, 1200), at: now() }, ...(revision ? [{ from: "client" as const, text: revision.request, at: now() }] : [])], events: [...st.events, { at: now(), text: label }] };
}

export function respondRevision(st: ContractState, choice: RevisionChoice, text: string): { st: ContractState; notes: Note[] } {
  const rv = st.revision!;
  const notes: Note[] = [];
  let s = 0;
  const right = rv.kind === "in_scope" ? choice === "do_it" : choice === "paid_addon";
  if (right) {
    s += 0.6;
    notes.push({ ok: true, msg: rv.kind === "in_scope" ? { en: "Right call: this is inside the agreed scope and revisions.", ur: "Sahi faisla: yeh tay shuda scope aur revisions ke andar hai." } : { en: "Right call: extra work outside the contract is offered as a paid add-on.", ur: "Sahi faisla: contract se bahar ka kaam paid add-on ke tor par." } });
  } else if (rv.kind === "out_of_scope" && choice === "free_extra") {
    s += 0.3;
    notes.push({ ok: false, msg: { en: "Doing big extras for free teaches the client that scope doesn't matter. Offer it as a paid add-on.", ur: "Bare extra kaam muft karne se client samajhta hai scope ki koi ahmiyat nahi. Paid add-on offer karein." } });
  } else notes.push({ ok: false, msg: choice === "refuse" ? { en: "Refusing outright hurts the relationship. Explain the scope and offer options.", ur: "Seedha inkaar rishta kharab karta hai. Scope samjhayein aur options dein." } : { en: "This was part of what you agreed to deliver: just do it.", ur: "Yeh tay shuda kaam ka hissa tha: bas kar dein." } });
  if (hasAny(text, ["thank", "happy", "glad", "sure", "of course"])) s += 0.2;
  else notes.push({ ok: false, msg: { en: "Keep it warm: thank them for the feedback.", ur: "Garamjoshi: feedback ka shukriya." } });
  if (rv.kind === "out_of_scope" ? hasAny(text, ["$", "price", "cost", "add-on", "extra", "custom offer", "milestone", "scope"]) : hasAny(text, ["today", "tomorrow", "hours", "by ", "shortly", "soon"])) s += 0.2;
  else notes.push({ ok: false, msg: rv.kind === "out_of_scope" ? { en: "Say it's outside the original scope and give a price or a custom offer.", ur: "Batayein yeh asal scope se bahar hai aur qeemat ya custom offer dein." } : { en: "Say when they'll have it.", ur: "Batayein kab milega." } });
  const addOn = choice === "paid_addon" && rv.extra ? rv.extra.price : 0;
  const reply = choice === "refuse" ? "Oh, okay. I'll keep that in mind." : choice === "paid_addon" ? `Fair enough, that's extra. I've added $${addOn} for it. Thanks for being clear.` : "Thank you, that's great!";
  return { st: { ...st, revision: { ...rv, response: { choice, text: text.slice(0, 1200), score: Math.round(Math.min(1, s) * 100), notes, addOn } }, chat: [...st.chat, { from: "you", text: text.slice(0, 1200), at: now() }, { from: "client", text: reply, at: now() }], events: [...st.events, { at: now(), text: `Revision handled (${choice.replace("_", " ")}).` }] }, notes };
}

export function complete(st: ContractState): ContractState {
  const t = st.terms!;
  const iv = (st.interview?.score ?? 60) / 100;
  const negPro = st.negotiation?.rounds.length ? Math.max(...st.negotiation.rounds.map((x) => x.score)) : 0.8;
  const q = Math.max(...st.deliveries.map((d) => d.score)) / 100;
  const rounds = [...(st.pastRevisions ?? []), ...(st.revision ? [st.revision] : [])].filter((x) => x.response);
  const rev = rounds.length ? rounds.reduce((a, x) => a + x.response!.score, 0) / rounds.length / 100 : 0.7;
  const late = rounds.some((x) => x.response!.choice === "free_extra") ? 0.8 : rounds.length > 1 ? 0.9 : 1;
  const parts = { communication: Math.round(Math.min(1, (iv + rev) / 2) * 100), quality: Math.round(q * 100), timeliness: Math.round(late * 100), professionalism: Math.round(Math.min(1, (negPro + rev) / 2) * 100) };
  const avg = (parts.communication + parts.quality * 1.5 + parts.timeliness + parts.professionalism) / 450;
  const rating = Math.max(1, Math.min(5, Math.round((1 + 4 * avg) * 2) / 2));
  const best = (Object.entries(parts) as [keyof typeof parts, number][]).sort((a, b) => b[1] - a[1])[0][0];
  const worst = (Object.entries(parts) as [keyof typeof parts, number][]).sort((a, b) => a[1] - b[1])[0][0];
  const praise: Record<string, string> = { communication: "Communication was clear and quick.", quality: "The work itself was excellent.", timeliness: "Delivered right on time.", professionalism: "Very professional about scope and pricing." };
  const gripe: Record<string, string> = { communication: "Some messages needed more detail.", quality: "A few parts needed more polish.", timeliness: "Took a bit longer than planned.", professionalism: "Scope and pricing could have been handled more clearly." };
  const text = rating >= 4.5 ? `${praise[best]} Would hire again!` : rating >= 3.5 ? `${praise[best]} ${gripe[worst]}` : `${gripe[worst]} ${praise[best]}`;
  const gross = t.price + rounds.reduce((a, x) => a + (x.response?.addOn ?? 0), 0);
  const fee = Math.round(gross * FEE_PCT) / 100;
  const net = Math.round((gross - fee) * 100) / 100;
  const received = Math.max(0, Math.round((net - WITHDRAW_FEE) * 100) / 100);
  return { ...st, stage: "completed", review: { rating, text, parts }, earnings: { gross, feePct: FEE_PCT, fee, net, withdrawFee: WITHDRAW_FEE, received, rate: PKR_RATE, pkr: Math.round(received * PKR_RATE) }, chat: [...st.chat, { from: "client", text: `Payment released. ${text}`, at: now() }], events: [...st.events, { at: now(), text: `Completed. Rating ${rating}★. Paid $${gross} (simulated).` }] };
}

export const CONTRACT_XP = { interview: 15, complete: 40, fiveStar: 20, safety: 10 } as const;
