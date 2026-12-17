"use client";
// Workspace for practice activities: the brief and data on the left, questions on the right.
// "Check" runs the rules instantly; "Submit" re-grades on the server, saves and pays XP once.
import { sathiBus } from "@/components/nav/sathiBus";
import { Archived } from "../lab/Archived";
import { isArchived } from "@/lib/labOverrides";
import { AiText } from "../AiText";
import { PanelCloseButton, PanelFrame } from "../sathi/PanelFrame";
import { ContinueNext } from "../labs/ContinueNext";
import { fingerprint } from "@/lib/lab/random";
import { instanceFor } from "@/lib/activity/instance";
import { reportMistakes } from "../learn/ConceptDrawer";
import { CapstoneCelebration } from "../cert/CapstoneCelebration";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, Loader2, MessageCircle, RotateCcw, Send, Shuffle, Sparkles, X, XCircle } from "lucide-react";
import { getActivity } from "@content/activities";
import type { Bi } from "@content/types";
import { isSupabaseMode } from "@/lib/mode";
import { gradeItem } from "@/lib/activity/grade";
import type { ActGrade, ActInstance, Activity, Answer, Answers, Block, Item, ItemOutcome } from "@/lib/activity/types";
import { askActivityMentor, clearDraft, getVariant, loadDraft, saveDraft, setVariant, submitAttempt } from "@/services/activityService";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { useActivityState } from "./useActivityState";

const TAGS: Record<string, Bi> = { strategy: { en: "Strategy", ur: "Strategy" }, copy: { en: "Copywriting", ur: "Copywriting" }, community: { en: "Community", ur: "Community" }, ads: { en: "Ads analysis", ur: "Ads tajziya" }, report: { en: "Reporting", ur: "Reporting" }, safety: { en: "Safety", ur: "Hifazat" }, interview: { en: "Interview", ur: "Interview" }, money: { en: "Money", ur: "Paisa" }, business: { en: "Business", ur: "Business" } };

export function ActivityWorkspace({ id, back }: { id: string; back: { href: string; label: Bi } }) {
  const { p, appSettings, adminPreview } = useApp();
  const act = getActivity(id);
  if (act && isArchived(act.id, appSettings.labOverrides) && !adminPreview) return <Archived back={back.href} />;
  if (!act) return <div className="rounded-xl border bg-white p-8 text-center">{p({ en: "Activity not found.", ur: "Activity nahi mili." })} <Link href={back.href} className="text-indigo-700 underline">{p(back.label)}</Link></div>;
  return <Inner key={id} act={act} back={back} />;
}

function Inner({ act, back }: { act: Activity; back: { href: string; label: Bi } }) {
  const { p, user, lang, refresh } = useApp();
  const userKey = isSupabaseMode ? (user?.id ?? "anon") : "demo";
  const [variant, setVar] = useState(() => getVariant(userKey, act.id));
  const inst = useMemo<ActInstance>(() => instanceFor(act, userKey, variant), [act, userKey, variant]);
  const [answers, setAnswers] = useState<Answers>(() => loadDraft(userKey, act.id, variant)?.answers ?? {});
  const [checked, setChecked] = useState<Record<string, ItemOutcome>>({});
  const [server, setServer] = useState<null | { grade: ActGrade; xp: number; prev: number | null; best: number; cert?: string | null }>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mentor, setMentor] = useState<string | null>(null);
  const { state, reload } = useActivityState(act.lab);

  useEffect(() => {
    setAnswers(loadDraft(userKey, act.id, variant)?.answers ?? {});
    setChecked({});
    setServer(null);
  }, [variant]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => saveDraft(userKey, act.id, variant, { answers, savedAt: new Date().toISOString() }), 600);
    return () => clearTimeout(t);
  }, [answers, userKey, act.id, variant]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Only ask for confirmation when there is something to lose.
  const hasWork = Object.values(answers).some((v) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.trim() !== "" : v != null));
  const set = (id: string, v: Answer) => setAnswers((a) => ({ ...a, [id]: v }));
  const submit = async () => {
    setBusy(true);
    const res = await submitAttempt({ activityId: act.id, variant, answers, fp: fingerprint(inst) });
    setBusy(false);
    if (!res.ok) return setToast(p(res.message));
    setChecked(Object.fromEntries(res.grade.items.map((i) => [i.id, i])));
    setServer({ grade: res.grade, xp: res.xpAwarded, prev: res.previousPercent, best: res.bestPercent, cert: res.certificateId ?? null });
    if (!res.grade.passed) reportMistakes(act.id, res.grade);
    sathiBus.emit(res.grade.passed ? "celebrate" : "sad");
    if (res.xpAwarded) setToast(p({ en: `+${res.xpAwarded} XP earned!`, ur: `+${res.xpAwarded} XP mila!` }));
    void refresh();
    reload();
  };
  const crit = useMemo(() => {
    if (!server) return [];
    const m = new Map<string, { e: number; p: number }>();
    server.grade.items.forEach((o) => {
      const tag = inst.items.find((i) => i.id === o.id)?.tag ?? "other";
      const v = m.get(tag) ?? { e: 0, p: 0 };
      v.e += o.score * o.points;
      v.p += o.points;
      m.set(tag, v);
    });
    return [...m.entries()].map(([k, v]) => ({ k, label: TAGS[k] ?? { en: k, ur: k }, pct: Math.round((v.e / v.p) * 100) }));
  }, [server, inst]);
  const pr = state?.progress[act.id];

  return (
    <div className="space-y-3 pb-8">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={back.href} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"><ArrowLeft className="h-4 w-4" aria-hidden /> {p(back.label)}</Link>
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">{act.code}</span>
        <h1 className="text-lg font-extrabold">{p(inst.title ?? act.title)}</h1>
        <span className="text-sm text-slate-500">· {inst.business} · #{variant + 1}</span>
        {pr && <span className="text-sm font-semibold text-emerald-700">· best {pr.best}%{pr.passed ? " ✓" : ""}</span>}
        <div className="ml-auto flex max-w-full flex-wrap justify-end gap-1.5">
          {pr?.passed && !server && <ContinueNext compact id={act.id} lab={act.lab} />}
          <span id="concept-slot" className="contents" />
          <button onClick={() => { if (!hasWork || window.confirm(p({ en: "Try a new, different version? Your answers for this version stay saved.", ur: "Naya, mukhtalif version? Is version ke jawab mehfooz rahenge." }))) { const v = variant + 1; setVariant(userKey, act.id, v); setVar(v); } }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><Shuffle className="h-4 w-4" aria-hidden /> {p({ en: "New version", ur: "Naya version" })}</button>
          <button onClick={() => { if (!hasWork || window.confirm(p({ en: "Clear your answers?", ur: "Jawab mitayein?" }))) { clearDraft(userKey, act.id, variant); setAnswers({}); setChecked({}); setServer(null); } }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><RotateCcw className="h-4 w-4" aria-hidden /> {p({ en: "Reset", ur: "Reset" })}</button>
          <button onClick={() => setMentor("")} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-100" data-testid="act-sathi-open"><Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <aside className="min-w-0 space-y-3 lg:sticky lg:top-16 lg:max-h-[calc(100vh-80px)] lg:self-start lg:overflow-auto">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-sm font-bold">{p({ en: "The brief", ur: "Brief" })}</div>
            <p className="mt-1 text-[14px] text-slate-700">{p(inst.brief)}</p>
            <ul className="mt-2 list-inside list-disc text-[12px] text-slate-600">{act.objectives.map((o, i) => <li key={i}>{p(o)}</li>)}</ul>
            <p className="mt-1 text-[12px] text-slate-500">{act.minutes} min · {p({ en: `pass at ${act.passMark}%`, ur: `${act.passMark}% par pass` })} · +{act.xp} XP {p({ en: "once", ur: "ek baar" })}</p>
          </div>
          {inst.blocks.map((b, i) => <BlockView key={i} b={b} />)}
        </aside>

        <div className="min-w-0 space-y-3">
          {inst.items.map((it, i) => (
            <ItemCard key={it.id} n={i + 1} it={it} value={answers[it.id]} onChange={(v) => set(it.id, v)} outcome={checked[it.id]} onCheck={() => setChecked((c) => ({ ...c, [it.id]: gradeItem(it, answers[it.id], { lab: act.lab }) }))} onAsk={() => setMentor(it.id)} />
          ))}
          <div className="rounded-xl border border-indigo-200 bg-white p-4">
            <button onClick={submit} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60" data-testid="act-submit">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />} {p({ en: "Submit for grading", ur: "Grading ke liye jama karein" })}
            </button>
            {server && (
              <div className="mt-3 space-y-2 text-[13px]" data-testid="act-grade">
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold ${server.grade.passed ? "text-emerald-700" : "text-amber-700"}`}>{server.grade.percent}%</span>
                  <span className="font-semibold">{server.grade.passed ? p({ en: "Passed", ur: "Pass" }) : p({ en: "Not passed yet", ur: "Abhi pass nahi" })}</span>
                  {server.xp > 0 && <span className="ml-auto font-bold text-amber-700">+{server.xp} XP</span>}
                </div>
                {server.grade.blocked && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 font-semibold text-rose-800" data-testid="act-blocked">
                    {p({ en: "Can't pass yet: fix the problem marked below first, whatever the score.", ur: "Abhi pass nahi: pehle neeche wala masla theek karein, score jo bhi ho." })}
                  </p>
                )}
                {server.prev !== null && <p className="text-slate-600">{p({ en: `Previous ${server.prev}% → now ${server.grade.percent}%. Best ${server.best}%.`, ur: `Pichhla ${server.prev}% → ab ${server.grade.percent}%. Best ${server.best}%.` })}</p>}
                {server.cert && <CapstoneCelebration certId={server.cert} />}
                {server.grade.passed && <ContinueNext id={act.id} lab={act.lab} />}
                {crit.length > 1 && crit.map((c) => (
                  <div key={c.k} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 text-[12px] text-slate-600">{p(c.label)}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-indigo-600" style={{ width: `${c.pct}%` }} /></span>
                    <span className="w-9 text-right text-[12px] font-semibold">{c.pct}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {mentor !== null && <Mentor act={act} variant={variant} itemId={mentor || undefined} answers={answers} lang={lang} onClose={() => setMentor(null)} />}
      {toast && <Portal><div role="status" className="fixed bottom-20 left-1/2 z-[78] w-max max-w-[92vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg lg:bottom-5">{toast}</div></Portal>}
    </div>
  );
}

export function BlockView({ b }: { b: Block }) {
  const { p } = useApp();
  if (b.k === "text") return <div className="rounded-xl border border-slate-200 bg-white p-4 text-[13px] text-slate-700">{p(b.body)}</div>;
  if (b.k === "metrics")
    return (
      <div className="grid grid-cols-2 gap-2">
        {b.items.map((m, i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-white p-2.5">
            <div className="text-[11px] text-slate-500">{p(m.label)}</div>
            <div className="text-[14px] font-semibold">{m.value}</div>
          </div>
        ))}
      </div>
    );
  if (b.k === "table")
    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {b.title && <div className="border-b border-slate-100 px-3 py-2 text-[13px] font-semibold">{p(b.title)}</div>}
        <table className="w-full text-[12px]">
          <thead className="bg-slate-50 text-left text-slate-600"><tr>{b.head.map((h) => <th key={h} className="px-3 py-1.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-slate-100">{r.map((c, j) => <td key={j} className="px-3 py-1.5">{typeof c === "number" ? c.toLocaleString("en-US") : c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  if (b.k === "messages")
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        {b.title && <div className="mb-2 flex items-center gap-1 text-[13px] font-semibold"><MessageCircle className="h-4 w-4" aria-hidden /> {p(b.title)}</div>}
        <div className="space-y-2">
          {b.items.map((m, i) => (
            <div key={i} className="rounded-lg bg-slate-50 px-3 py-2">
              <div className="text-[12px] font-semibold">{m.from}{m.meta ? <span className="ml-1 font-normal text-slate-500">· {m.meta}</span> : null}</div>
              <div className="text-[13px] text-slate-700">{m.text}</div>
            </div>
          ))}
        </div>
      </div>
    );
  const max = Math.max(...b.series.flatMap((s) => s.values), 1);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 text-[13px] font-semibold">{p(b.title)}</div>
      <div className="flex h-32 items-end gap-2">
        {b.labels.map((l, i) => (
          <div key={l} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[10px] text-slate-600">{b.series[0].values[i]}</span>
            <span className="w-full rounded-t bg-indigo-500" style={{ height: `${(b.series[0].values[i] / max) * 96}px` }} />
            <span className="text-[10px] text-slate-500">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ItemCard({ n, it, value, onChange, outcome, onCheck, onAsk }: { n: number; it: Item; value: Answer | undefined; onChange: (v: Answer) => void; outcome?: ItemOutcome; onCheck: () => void; onAsk: () => void }) {
  const { p } = useApp();
  const icon = outcome ? (outcome.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="correct" /> : <XCircle className="h-4 w-4 text-rose-500" aria-label="not yet" />) : <Circle className="h-4 w-4 text-slate-300" aria-hidden />;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" data-testid={`act-item-${it.id}`}>
      <div className="flex items-start gap-2">
        <span className="mt-0.5">{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold">{n}. {p(it.q)}</div>
          {it.k === "text" && it.hint && <div className="text-[12px] text-slate-500">{p(it.hint)}</div>}
        </div>
        <span className="text-[11px] text-slate-400">{it.points} pt</span>
      </div>
      <div className="mt-2 pl-6">
        {it.k === "choice" && (
          <div className="space-y-1">
            {it.options.map((o) => {
              const arr = Array.isArray(value) ? (value as string[]) : typeof value === "string" ? [value] : [];
              const on = arr.includes(o.id);
              return (
                <label key={o.id} className={`flex cursor-pointer items-start gap-2 rounded-md border px-2.5 py-1.5 text-[13px] ${on ? "border-indigo-400 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
                  <input type={it.multi ? "checkbox" : "radio"} name={it.id} checked={on} onChange={(e) => onChange(it.multi ? (e.target.checked ? [...arr, o.id] : arr.filter((x) => x !== o.id)) : o.id)} className="mt-0.5" />
                  <span>{p(o.label)}</span>
                </label>
              );
            })}
          </div>
        )}
        {it.k === "number" && <div className="flex items-center gap-2"><input inputMode="decimal" className="h-9 w-40 rounded-md border border-slate-300 px-2 text-[14px]" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value.slice(0, 30))} aria-label={p(it.q)} />{it.unit && <span className="text-slate-500">{it.unit}</span>}</div>}
        {it.k === "text" && (
          <>
            <textarea className="w-full rounded-md border border-slate-300 p-2 text-[13px] focus:border-indigo-500 focus:outline-none" rows={it.rows ?? 4} value={typeof value === "string" ? value : ""} placeholder={it.placeholder} onChange={(e) => onChange(e.target.value.slice(0, 4000))} aria-label={p(it.q)} />
            <div className="text-[11px] text-slate-500">{typeof value === "string" && value.trim() ? value.trim().split(/\s+/).length : 0} {p({ en: "words", ur: "alfaz" })} · {it.minWords}–{it.maxWords}</div>
          </>
        )}
        {it.k === "grid" && <Grid it={it} value={Array.isArray(value) ? (value as string[][]) : []} onChange={onChange} />}
        {it.k === "grid" && <p className="mt-2 text-[12px] text-slate-500">{p({ en: "Check looks at the rules. When you submit, Sathi also reads each row and checks that the idea is specific and fits the business.", ur: "Check sirf rules dekhta hai. Submit par Sathi har row parh kar dekhta hai ke idea wazeh aur business ke mutabiq hai." })}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button onClick={onCheck} className="rounded-md bg-indigo-700 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-indigo-800">{p({ en: "Check", ur: "Check" })}</button>
          <button onClick={onAsk} className="rounded-md border border-indigo-200 px-2.5 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Ask Sathi about this", ur: "Is ke baare mein Sathi se poochein" })}</button>
        </div>
        {outcome && (
          <div className="mt-2 space-y-1 text-[12px]">
            {outcome.notes.map((n, i) => <p key={i} className={`rounded px-2 py-1 ${n.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{n.ok ? "✓ " : "• "}{p(n.msg)}</p>)}
            {outcome.explain && (it.k === "choice" || it.k === "number") && <p className={`rounded px-2 py-1 ${outcome.ok ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700"}`}>{outcome.ok ? p({ en: "Correct. ", ur: "Sahi. " }) : p({ en: "Not quite. ", ur: "Bilkul nahi. " })}{outcome.ok || it.k === "choice" ? p(outcome.explain) : ""}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function Grid({ it, value, onChange }: { it: Extract<Item, { k: "grid" }>; value: string[][]; onChange: (v: Answer) => void }) {
  const { p } = useApp();
  const rows = Array.from({ length: it.rows }, (_, r) => it.cols.map((_, c) => value[r]?.[c] ?? ""));
  const set = (r: number, c: number, v: string) => onChange(rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v.slice(0, 300) : x)) : row)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-[12px]">
        <thead><tr>{it.cols.map((c) => <th key={c.id} className="px-1 py-1 text-left font-semibold text-slate-600">{p(c.label)}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {it.cols.map((c, j) => (
                <td key={c.id} className="p-0.5">
                  {c.options ? (
                    <select className="h-8 w-full rounded border border-slate-300 bg-white px-1" value={row[j]} onChange={(e) => set(r, j, e.target.value)} aria-label={`${p(c.label)} ${r + 1}`}>
                      <option value="">—</option>
                      {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input className="h-8 w-full rounded border border-slate-300 px-1.5" value={row[j]} onChange={(e) => set(r, j, e.target.value)} aria-label={`${p(c.label)} ${r + 1}`} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Mentor({ act, variant, itemId, answers, lang, onClose }: { act: Activity; variant: number; itemId?: string; answers: Answers; lang: "en" | "ur"; onClose: () => void }) {
  const { p } = useApp();
  const [msgs, setMsgs] = useState<{ role: "you" | "mentor"; text: string }[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Bi | null>(null);
  const ask = async (question: string, mode: "chat" | "hint" | "review") => {
    if (!question.trim() || busy) return;
    setBusy(true);
    setErr(null);
    setMsgs((m) => [...m, { role: "you", text: question }]);
    const res = await askActivityMentor({ activityId: act.id, variant, mode, question, itemId, answers, lang, requestId: crypto.randomUUID(), history: msgs.slice(-6) });
    setBusy(false);
    if (res.ok) setMsgs((m) => [...m, { role: "mentor", text: res.reply }]);
    else setErr(res.message);
    setQ("");
  };
  return (
    <PanelFrame label="Sathi" onClose={onClose}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <Sparkles className="h-5 w-5 text-indigo-600" aria-hidden />
        <div className="flex-1 font-bold">{p({ en: "Sathi", ur: "Sathi" })}</div>
        <PanelCloseButton onClose={onClose} />
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-4 text-[14px]">
        {!msgs.length && <p className="rounded-lg bg-slate-50 p-3 text-[13px] text-slate-600">{p({ en: "Sathi sees the brief, the data and your answers with the automatic checks. It explains and gives hints; it won't hand you the answer.", ur: "Sathi brief, data aur aap ke jawab automatic checks ke saath dekhta hai. Woh samjhata aur hint deta hai; jawab nahi deta." })}</p>}
        {msgs.map((m, i) => <div key={i} className={m.role === "you" ? "ml-8 rounded-lg bg-indigo-50 p-2.5" : "mr-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5"} data-testid={m.role === "mentor" ? "act-mentor-reply" : undefined}>{m.role === "you" ? m.text : <AiText text={m.text} />}</div>)}
        {busy && <p className="flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Thinking…", ur: "Soch raha hai…" })}</p>}
        {err && <p className="rounded-lg bg-rose-50 p-2.5 text-[13px] text-rose-800" data-testid="act-mentor-error">{p(err)}</p>}
      </div>
      <div className="space-y-2 border-t border-slate-200 p-3">
        <div className="flex flex-wrap gap-1.5">
          {itemId && <button disabled={busy} onClick={() => ask(p({ en: "How can I improve my answer to this question? Give me a hint, not the answer.", ur: "Is sawal ka jawab kaise behtar karun? Hint dein, jawab nahi." }), "hint")} className="rounded-full border border-indigo-200 px-3 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Hint for this question", ur: "Is sawal ka hint" })}</button>}
          <button disabled={busy} onClick={() => ask(p({ en: "Review my written answers: what's strong and what to improve?", ur: "Mere likhe jawab dekhein: kya acha hai aur kya behtar karun?" }), "review")} className="rounded-full border border-indigo-200 px-3 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Review my answers", ur: "Jawab review karein" })}</button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void ask(q, "chat"); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 600))} placeholder={p({ en: "Ask a question…", ur: "Sawal poochein…" })} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm" data-testid="act-mentor-input" />
          <button disabled={busy || !q.trim()} className="rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white disabled:opacity-50"><Send className="h-4 w-4" aria-label="Send" /></button>
        </form>
      </div>
    </PanelFrame>
  );
}
