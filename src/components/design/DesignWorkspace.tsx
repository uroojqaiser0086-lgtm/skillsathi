"use client";
// One Design Studio exercise: brief, tasks and checks on the left, the editor on the right,
// Sathi Design Mentor on demand. "Check" runs the rule-based checks instantly; "Submit" sends
// the design to the server, which re-checks it, stores the attempt and pays XP once.
import { sathiBus } from "@/components/nav/sathiBus";
import { Archived } from "../lab/Archived";
import { isArchived } from "@/lib/labOverrides";
import { readStart, secondsLeft, timerKey } from "@/lib/design/timer";
import { AiText } from "../AiText";
import { PanelCloseButton, PanelFrame } from "../sathi/PanelFrame";
import { ContinueNext } from "../labs/ContinueNext";
import Link from "next/link";
import { reportMistakes } from "../learn/ConceptDrawer";
import { CapstoneCelebration } from "../cert/CapstoneCelebration";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, Circle, Clock, Lightbulb, Loader2, MessageSquareQuote, RefreshCw, RotateCcw, Send, Shuffle, Sparkles, X, XCircle } from "lucide-react";
import { DESIGN_RUBRIC, getDesignExercise } from "@content/design-lab";
import type { Bi } from "@content/types";
import { isSupabaseMode } from "@/lib/mode";
import { seedFor } from "@/lib/excel/exercise";
import { designFingerprint, designWords, gradeDesign, rationaleScore, type DExercise, type DGrade, type DInstance } from "@/lib/design/exercise";
import type { DResult } from "@/lib/design/checks";
import { askDesignMentor, clearDraft, getVariant, loadDraft, saveDraft, setVariant, submitAttempt } from "@/services/designService";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { Editor } from "./Editor";
import { useDesign } from "./useDesign";
import { useDesignState } from "./useDesignState";
import { pageJpeg } from "./exportDesign";

type Msg = { role: "you" | "mentor"; text: string; saw?: "image" | "description" };

export function DesignWorkspace({ id }: { id: string }) {
  const { p, appSettings, adminPreview } = useApp();
  const ex = getDesignExercise(id);
  if (ex && isArchived(ex.id, appSettings.labOverrides) && !adminPreview) return <Archived back="/design-lab" />;
  if (!ex) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-semibold">{p({ en: "This brief doesn't exist or has expired.", ur: "Yeh brief mojood nahi ya khatam ho chuka." })}</p>
        <Link href="/design-lab" className="mt-3 inline-block text-violet-700 underline">{p({ en: "Back to the Design Studio", ur: "Design Studio par wapas" })}</Link>
      </div>
    );
  }
  return <Workspace key={id} ex={ex} />;
}

function Workspace({ ex }: { ex: DExercise }) {
  const { p, user, lang, refresh } = useApp();
  const userKey = isSupabaseMode ? (user?.id ?? "anon") : "demo";
  const daily = ex.kind === "daily";
  const [variant, setVar] = useState(() => (daily ? 0 : getVariant(userKey, ex.id)));
  const seed = daily ? Number(ex.id.split("-").pop()) : seedFor(userKey, ex.id, variant);
  const inst = useMemo<DInstance>(() => ex.make(seed), [ex, seed]);
  const draft = useMemo(() => loadDraft(userKey, ex.id, variant), [userKey, ex.id, variant]);
  const api = useDesign(draft?.project ?? inst.project);
  const [rationale, setRationale] = useState(draft?.rationale ?? "");
  const [spot, setSpot] = useState<string[]>(draft?.spot ?? []);
  const [restored, setRestored] = useState(!!draft);
  const [results, setResults] = useState<Record<string, DResult>>({});
  const [hints, setHints] = useState<Record<string, number>>({});
  const [taskId, setTaskId] = useState(inst.tasks[0]?.id ?? "");
  const [server, setServer] = useState<null | { grade: DGrade; xp: number; prev: number | null; best: number; cert?: string | null }>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [briefOpen, setBriefOpen] = useState(true);
  const [mentor, setMentor] = useState(false);
  // Timed briefs: the start time is saved per attempt, so a refresh doesn't restart the clock.
  // Only a new attempt (New version or Reset) starts it again.
  const tKey = timerKey(userKey, ex.id, variant);
  const [started, setStarted] = useState(() => (inst.timerMin ? readStart(tKey) : Date.now()));
  const [now, setNow] = useState(Date.now());
  const { state, reload } = useDesignState();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const d = loadDraft(userKey, ex.id, variant);
    api.load(d?.project ?? inst.project);
    setRationale(d?.rationale ?? "");
    setSpot(d?.spot ?? []);
    setResults({});
    setServer(null);
    setHints({});
    setStarted(inst.timerMin ? readStart(tKey) : Date.now());
  }, [variant]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => saveDraft(userKey, ex.id, variant, { project: api.project, rationale, spot, savedAt: new Date().toISOString() }), 800);
    return () => clearTimeout(t);
  }, [api.project, rationale, spot, userKey, ex.id, variant]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!inst.timerMin) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inst.timerMin]);

  const task = inst.tasks.find((t) => t.id === taskId);
  const checkOne = (tid: string) => {
    const t = inst.tasks.find((x) => x.id === tid);
    if (!t) return;
    let r: DResult;
    try {
      r = t.check(api.project);
    } catch {
      r = { ok: false, score: 0, code: "empty", msg: { en: "We couldn't check this.", ur: "Check nahi ho saka." } };
    }
    setResults((x) => ({ ...x, [tid]: r }));
  };
  const checkAll = () => {
    const g = gradeDesign(ex, inst, api.project, { spot, rationale });
    const n: Record<string, DResult> = {};
    g.tasks.forEach((t) => (n[t.id] = { ok: t.ok, score: t.score, code: t.code as DResult["code"], msg: t.msg }));
    setResults(n);
    setToast(p({ en: `Quick check: about ${g.percent}%. Submit to save your score.`, ur: `Fori check: taqreeban ${g.percent}%. Score save karne ke liye Submit karein.` }));
  };
  const submit = async () => {
    setBusy(true);
    const res = await submitAttempt({ exerciseId: ex.id, variant, project: api.project, spot, rationale, fp: designFingerprint(inst) });
    setBusy(false);
    if (!res.ok) return setToast(p(res.message));
    const n: Record<string, DResult> = {};
    res.grade.tasks.forEach((t) => (n[t.id] = { ok: t.ok, score: t.score, code: t.code as DResult["code"], msg: t.msg }));
    setResults(n);
    setServer({ grade: res.grade, xp: res.xpAwarded, prev: res.previousPercent, best: res.bestPercent, cert: res.certificateId ?? null });
    if (!res.grade.passed) reportMistakes(ex.id, res.grade);
    sathiBus.emit(res.grade.passed ? "celebrate" : "sad");
    if (res.xpAwarded) setToast(p({ en: `+${res.xpAwarded} XP earned!`, ur: `+${res.xpAwarded} XP mila!` }));
    void refresh();
    reload();
  };
  const newDataset = () => {
    if (!window.confirm(p({ en: "Start a new, different brief? Your current work stays saved for this one.", ur: "Naya, mukhtalif brief shuru karein? Is ka kaam save rahega." }))) return;
    const v = variant + 1;
    setVariant(userKey, ex.id, v);
    setVar(v);
    setRestored(false);
  };
  const reset = () => {
    if (!window.confirm(p({ en: "Reset to the starting design? Your changes will be lost.", ur: "Shuru wale design par reset karein? Tabdeeliyan khatam ho jayengi." }))) return;
    clearDraft(userKey, ex.id, variant);
    try {
      localStorage.removeItem(tKey);
    } catch {}
    setStarted(inst.timerMin ? readStart(tKey) : Date.now());
    api.load(inst.project);
    setRationale("");
    setSpot([]);
    setResults({});
    setServer(null);
    setRestored(false);
  };

  const pr = state?.progress[ex.id];
  const done = inst.tasks.filter((t) => results[t.id]?.ok).length;
  const crit = useMemo(() => {
    if (!server) return [];
    const m = new Map<string, { e: number; p: number }>();
    for (const t of server.grade.tasks) {
      const k = inst.tasks.find((x) => x.id === t.id)?.criterion ?? "layout";
      const v = m.get(k) ?? { e: 0, p: 0 };
      v.e += t.score * t.points;
      v.p += t.points;
      m.set(k, v);
    }
    if (server.grade.spot) m.set("spot", { e: server.grade.spot.score * server.grade.spot.points, p: server.grade.spot.points });
    if (server.grade.rationale) m.set("rationale", { e: server.grade.rationale.score * server.grade.rationale.points, p: server.grade.rationale.points });
    return [...m.entries()].map(([k, v]) => ({ key: k, label: DESIGN_RUBRIC[k] ?? { en: k, ur: k }, percent: Math.round((v.e / v.p) * 100) }));
  }, [server, inst]);
  const left = inst.timerMin ? secondsLeft(inst.timerMin, started, now) : 0;
  const ratLocal = inst.rationale && rationale.trim() ? rationaleScore(rationale, inst.rationale, designWords(api.project)) : null;

  return (
    <div className="space-y-3 pb-8">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/design-lab" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "All briefs", ur: "Tamam briefs" })}</Link>
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">{ex.code}</span>
        <h1 className="text-lg font-extrabold">{p(ex.title)}</h1>
        <span className="text-sm text-slate-500">· {inst.business}{daily ? "" : ` · ${p({ en: `Brief #${variant + 1}`, ur: `Brief #${variant + 1}` })}`}</span>
        {pr && <span className="text-sm font-semibold text-emerald-700">· best {pr.best}%{pr.passed ? " ✓" : ""}</span>}
        {inst.timerMin ? <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold ${left ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-800"}`}><Clock className="h-4 w-4" aria-hidden /> {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : p({ en: "Time's up (you can still submit)", ur: "Waqt khatam (phir bhi submit kar sakte hain)" })}</span> : null}
        <div className="ml-auto flex flex-wrap gap-1.5">
          {pr?.passed && !server && <ContinueNext compact id={ex.id} lab={"canva"} />}
          <span id="concept-slot" className="contents" />
          {!daily && <button onClick={newDataset} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><Shuffle className="h-4 w-4" aria-hidden /> {p({ en: "New brief", ur: "Naya brief" })}</button>}
          <button onClick={reset} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><RotateCcw className="h-4 w-4" aria-hidden /> {p({ en: "Reset", ur: "Reset" })}</button>
          <button onClick={() => setMentor(true)} className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1.5 text-sm font-semibold text-violet-700 ring-1 ring-violet-100 hover:bg-violet-100" data-testid="ds-sathi-open"><Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</button>
        </div>
      </div>
      {restored && (
        <div className="flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-[13px] text-sky-900">
          {p({ en: "Your saved design was restored.", ur: "Aap ka save kiya design wapas aa gaya." })}
          <button aria-label={p({ en: "Dismiss", ur: "Band karein" })} className="ml-auto" onClick={() => setRestored(false)}><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="grid gap-3 xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="space-y-3 xl:max-h-[calc(100vh-130px)] xl:overflow-auto xl:pr-1">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <button className="flex w-full items-center justify-between text-left text-sm font-bold" onClick={() => setBriefOpen((o) => !o)}>{p({ en: "The brief", ur: "Brief" })} <ChevronDown className={`h-4 w-4 transition ${briefOpen ? "rotate-180" : ""}`} aria-hidden /></button>
            {briefOpen && (
              <div className="mt-2 space-y-2 text-[13px] text-slate-700">
                <p>{p(inst.brief)}</p>
                {inst.feedback && (
                  <div className="space-y-1.5 rounded-lg bg-emerald-50 p-2">
                    <div className="flex items-center gap-1 text-[12px] font-semibold text-emerald-900"><MessageSquareQuote className="h-4 w-4" aria-hidden /> {p({ en: `${inst.business} (client)`, ur: `${inst.business} (client)` })}</div>
                    {inst.feedback.map((f, i) => <p key={i} className="rounded-lg bg-white px-2 py-1 text-[12px] shadow-sm">{p(f)}</p>)}
                  </div>
                )}
                <ul className="list-inside list-disc text-[12px]">{ex.objectives.map((o, i) => <li key={i}>{p(o)}</li>)}</ul>
                <p className="text-[12px] text-slate-500">{ex.minutes} min · {ex.kind === "lesson" ? p({ en: "every task right to pass", ur: "pass ke liye har task sahi" }) : p({ en: `pass at ${ex.passMark}%`, ur: `${ex.passMark}% par pass` })} · +{ex.xp} XP {daily ? p({ en: "today", ur: "aaj" }) : p({ en: "once", ur: "ek baar" })}</p>
              </div>
            )}
          </div>

          {inst.spot && (
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-sm font-bold">{p(inst.spot.question)}</div>
              <div className="mt-2 space-y-1">
                {inst.spot.options.map((o) => (
                  <label key={o.id} className="flex items-start gap-2 text-[13px]">
                    <input type="checkbox" checked={spot.includes(o.id)} onChange={(e) => setSpot((s) => (e.target.checked ? [...s, o.id] : s.filter((x) => x !== o.id)))} data-testid={`spot-${o.id}`} />
                    <span>{p(o.label)}</span>
                  </label>
                ))}
              </div>
              {server?.grade.spot && <p className={`mt-2 text-[12px] ${server.grade.spot.score === 1 ? "text-emerald-700" : "text-amber-800"}`}>{server.grade.spot.score === 1 ? p({ en: "You spotted all three.", ur: "Aap ne teeno pehchan liye." }) : p({ en: `${server.grade.spot.missed.length} missed, ${server.grade.spot.wrong.length} wrong. Compare with the checks below.`, ur: `${server.grade.spot.missed.length} reh gaye, ${server.grade.spot.wrong.length} ghalat. Neeche checks se milayein.` })}</p>}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
              <span className="text-sm font-bold">{p({ en: "Tasks", ur: "Tasks" })} <span className="font-normal text-slate-500">{done}/{inst.tasks.length}</span></span>
              <button onClick={checkAll} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-semibold text-violet-800 hover:bg-violet-50"><RefreshCw className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Check all", ur: "Sab check" })}</button>
            </div>
            <ol className="divide-y divide-slate-100">
              {inst.tasks.map((t, ti) => {
                // "Spot it": don't give the answer away. Task names stay neutral until the problems are ticked.
                const masked = !!inst.spot && !server && spot.length < inst.spot.correct.length && !results[t.id];
                const r = results[t.id];
                const open = t.id === taskId;
                const shown = hints[t.id] ?? 0;
                return (
                  <li key={t.id} className={open ? "bg-violet-50/40" : ""}>
                    <button className="flex w-full items-start gap-2 px-3 py-2 text-left" onClick={() => { setTaskId(t.id); if (t.page !== undefined) api.setPageIdx(t.page); }} data-testid={`ds-task-${t.id}`}>
                      {r?.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="done" /> : r ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-label="not yet" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-hidden />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold text-slate-900">{masked ? p({ en: `Problem ${ti + 1}`, ur: `Masla ${ti + 1}` }) : p(t.title)}</span>
                        {open && <span className="mt-0.5 block text-[13px] text-slate-700">{masked ? p({ en: "Tick the problems you can see first; this task's name appears after that.", ur: "Pehle jo masle nazar aayen unhein tick karein; phir is task ka naam dikhega." }) : p(t.text)}</span>}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-400">{t.points} pt</span>
                    </button>
                    {open && (
                      <div className="space-y-2 px-3 pb-3 pl-9">
                        {r && <p className={`rounded-md px-2 py-1.5 text-[12px] ${r.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`} data-testid="ds-task-result">{p(r.msg)}</p>}
                        {!masked && t.hints.slice(0, shown).map((h, i) => <p key={i} className="rounded-md bg-amber-50 px-2 py-1.5 text-[12px] text-amber-900"><Lightbulb className="mr-1 inline h-3.5 w-3.5" aria-hidden />{p(h)}</p>)}
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => checkOne(t.id)} className="rounded-md bg-violet-700 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-violet-800" data-testid="ds-check-task">{p({ en: "Check", ur: "Check" })}</button>
                          {shown < 3 && <button onClick={() => setHints((x) => ({ ...x, [t.id]: shown + 1 }))} className="rounded-md border border-amber-300 px-2.5 py-1 text-[12px] text-amber-800 hover:bg-amber-50">{p({ en: shown ? "Next hint" : "Hint", ur: shown ? "Agla hint" : "Hint" })}</button>}
                          {r && !r.ok && <button onClick={() => setMentor(true)} className="rounded-md border border-violet-200 px-2.5 py-1 text-[12px] text-violet-700 hover:bg-violet-50">{p({ en: "Ask Sathi why", ur: "Sathi se poochein kyun" })}</button>}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {inst.rationale && (
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <label htmlFor="ds-rat" className="text-sm font-bold">{p({ en: "Explain your design", ur: "Apna design samjhayein" })}</label>
              <p className="mt-0.5 text-[12px] text-slate-600">{p(inst.rationale.prompt)}</p>
              <textarea id="ds-rat" className="mt-2 h-32 w-full rounded-md border border-slate-300 p-2 text-[13px] focus:border-violet-600 focus:outline-none" value={rationale} onChange={(e) => setRationale(e.target.value.slice(0, 3000))} data-testid="ds-rationale" />
              <div className="text-[11px] text-slate-500">{rationale.trim() ? rationale.trim().split(/\s+/).length : 0} {p({ en: "words", ur: "alfaz" })} · {inst.rationale.minWords}–{inst.rationale.maxWords}</div>
              {ratLocal && ratLocal.notes.length > 0 && <ul className="mt-1 list-inside list-disc text-[12px] text-amber-800">{ratLocal.notes.map((n, i) => <li key={i}>{p(n)}</li>)}</ul>}
            </div>
          )}

          <div className="rounded-xl border border-violet-200 bg-white p-3">
            <button onClick={submit} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-60" data-testid="ds-submit">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />} {p({ en: "Submit for review", ur: "Review ke liye jama karein" })}
            </button>
            {server && (
              <div className="mt-3 space-y-2 text-[13px]" data-testid="ds-grade">
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold ${server.grade.passed ? "text-emerald-700" : "text-amber-700"}`}>{server.grade.percent}%</span>
                  <span className="font-semibold">{server.grade.passed ? p({ en: "Passed", ur: "Pass" }) : p({ en: "Not passed yet", ur: "Abhi pass nahi" })}</span>
                  {server.xp > 0 && <span className="ml-auto font-bold text-amber-700">+{server.xp} XP</span>}
                </div>
                {server.prev !== null && <p className="text-slate-600">{p({ en: `Previous ${server.prev}% → now ${server.grade.percent}%. Best ${server.best}%.`, ur: `Pichhla ${server.prev}% → ab ${server.grade.percent}%. Best ${server.best}%.` })}</p>}
                {server.cert && <CapstoneCelebration certId={server.cert} />}
                {server.grade.passed && <ContinueNext id={ex.id} lab={"canva"} />}
                {crit.length > 1 && crit.map((c) => (
                  <div key={c.key} className="flex items-center gap-2">
                    <span className="w-32 shrink-0 text-[12px] text-slate-600">{p(c.label)}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-violet-600" style={{ width: `${c.percent}%` }} /></span>
                    <span className="w-9 text-right text-[12px] font-semibold">{c.percent}%</span>
                  </div>
                ))}
                {!server.grade.passed && <p className="text-slate-600">{p({ en: "Fix the tasks marked ✗ and submit again. Your best score is kept.", ur: "✗ wale tasks theek karke dobara jama karein. Best score rehta hai." })}</p>}
              </div>
            )}
          </div>
        </aside>
        <div className="min-w-0">
          <Editor api={api} kit={inst.kit} onToast={setToast} title={`${inst.business} ${ex.code}`} focusPage={task?.page} hideChecks={!!inst.spot && !server} />
        </div>
      </div>
      {mentor && <MentorDrawer ex={ex} variant={variant} api={api} taskId={taskId} result={results[taskId]} rationale={rationale} onClose={() => setMentor(false)} lang={lang} title={task ? p(task.title) : p(ex.title)} />}
      {toast && <Portal><div role="status" className="fixed bottom-20 left-1/2 z-[78] w-max max-w-[92vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg lg:bottom-5">{toast}</div></Portal>}
    </div>
  );
}

function MentorDrawer(props: { ex: DExercise; variant: number; api: ReturnType<typeof useDesign>; taskId: string; result?: DResult; rationale: string; onClose: () => void; lang: "en" | "ur"; title: string }) {
  const { p } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Bi | null>(null);
  const ask = async (question: string, mode: "chat" | "hint" | "review") => {
    if (!question.trim() || busy) return;
    setBusy(true);
    setErr(null);
    setMsgs((m) => [...m, { role: "you", text: question }]);
    let image: string | undefined;
    try {
      image = await pageJpeg(props.api.page);
      if (image.length > 215_000) image = await pageJpeg(props.api.page, 420);
    } catch {
      image = undefined;
    }
    const res = await askDesignMentor({ exerciseId: props.ex.id, variant: props.variant, mode, question, pageIdx: props.api.pageIdx, project: props.api.project, image, taskId: props.taskId, result: props.result ? { ok: props.result.ok, code: props.result.code } : undefined, rationale: mode === "review" ? props.rationale : undefined, lang: props.lang, requestId: crypto.randomUUID(), history: msgs.slice(-6).map(({ role, text }) => ({ role, text })) });
    setBusy(false);
    if (res.ok) setMsgs((m) => [...m, { role: "mentor", text: res.reply, saw: res.saw }]);
    else setErr(res.message);
    setQ("");
  };
  return (
    <PanelFrame label={p({ en: "Sathi Design Mentor", ur: "Sathi Design Mentor" })} onClose={props.onClose}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <Sparkles className="h-5 w-5 text-violet-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{p({ en: "Sathi Design Mentor", ur: "Sathi Design Mentor" })}</div>
          <div className="truncate text-[12px] text-slate-500">{props.title} · {p({ en: `page ${props.api.pageIdx + 1}`, ur: `page ${props.api.pageIdx + 1}` })}</div>
        </div>
        <PanelCloseButton onClose={props.onClose} />
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-4 text-[14px]">
        {!msgs.length && <p className="rounded-lg bg-slate-50 p-3 text-[13px] text-slate-600">{p({ en: "Sathi gets a picture of the page you're on (when the AI service supports images) plus a precise description and the automatic check results. Your score comes from the checks; Sathi explains and suggests.", ur: "Sathi ko aap ke mojooda page ki tasveer (jab AI service images support kare), ek bariki se likhi tafseel aur automatic checks ke nataij milte hain. Score checks se aata hai; Sathi samjhata aur mashwara deta hai." })}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "you" ? "ml-8 rounded-lg bg-violet-50 p-2.5" : "mr-4 rounded-lg bg-slate-50 p-2.5"}>
            <div className="whitespace-pre-wrap" data-testid={m.role === "mentor" ? "ds-mentor-reply" : undefined}>{m.role === "you" ? m.text : <AiText text={m.text} />}</div>
            {m.saw && <div className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{m.saw === "image" ? p({ en: "Sathi looked at an image of your page", ur: "Sathi ne aap ke page ki tasveer dekhi" }) : p({ en: "Sathi read a description of your page (no image)", ur: "Sathi ne page ki tafseel parhi (tasveer nahi)" })}</div>}
          </div>
        ))}
        {busy && <p className="flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Sathi is looking…", ur: "Sathi dekh raha hai…" })}</p>}
        {err && <p className="rounded-lg bg-rose-50 p-2.5 text-[13px] text-rose-800" data-testid="ds-mentor-error">{p(err)}</p>}
      </div>
      <div className="space-y-2 border-t border-slate-200 p-3">
        <div className="flex flex-wrap gap-1.5">
          <button disabled={busy} onClick={() => ask(p({ en: "Critique my design: what's working and the two changes that would improve it most?", ur: "Mere design par tanqeed: kya acha hai aur do sab se zaroori tabdeeliyan?" }), "chat")} className="rounded-full border border-violet-200 px-3 py-1 text-[12px] text-violet-700 hover:bg-violet-50">{p({ en: "Critique my design", ur: "Design par tanqeed" })}</button>
          {props.result && !props.result.ok && <button disabled={busy} onClick={() => ask(p({ en: "Why isn't this task passing? Give me the next step.", ur: "Yeh task pass kyun nahi? Agla qadam batayein." }), "hint")} className="rounded-full border border-violet-200 px-3 py-1 text-[12px] text-violet-700 hover:bg-violet-50">{p({ en: "Why is this failing?", ur: "Yeh fail kyun?" })}</button>}
          {props.rationale.trim() && <button disabled={busy} onClick={() => ask(p({ en: "Review my design explanation.", ur: "Meri design wazahat review karein." }), "review")} className="rounded-full border border-violet-200 px-3 py-1 text-[12px] text-violet-700 hover:bg-violet-50">{p({ en: "Review my explanation", ur: "Wazahat review" })}</button>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void ask(q, "chat"); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 600))} placeholder={p({ en: "Ask about your design…", ur: "Apne design ke baare mein poochein…" })} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-violet-500 focus:outline-none" data-testid="ds-mentor-input" />
          <button disabled={busy || !q.trim()} className="rounded-lg bg-violet-600 px-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"><Send className="h-4 w-4" aria-label="Send" /></button>
        </form>
      </div>
    </PanelFrame>
  );
}

