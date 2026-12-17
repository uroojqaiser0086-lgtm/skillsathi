"use client";
// One Excel Lab exercise: the brief and tasks on the left, the spreadsheet on the right, and
// Sathi Excel Mentor on demand. "Check" runs the deterministic checks instantly in the browser;
// "Submit" sends the workbook to the server, which re-grades it, stores the attempt and pays XP
// once. Work autosaves in this browser; "New dataset" gives a fresh, different dataset.
import { sathiBus } from "@/components/nav/sathiBus";
import { Archived } from "../lab/Archived";
import { isArchived } from "@/lib/labOverrides";
import { AiText } from "../AiText";
import { PanelCloseButton, PanelFrame } from "../sathi/PanelFrame";
import { ContinueNext } from "../labs/ContinueNext";
import { fingerprint } from "@/lib/lab/random";
import Link from "next/link";
import { reportMistakes } from "../learn/ConceptDrawer";
import { CapstoneCelebration } from "../cert/CapstoneCelebration";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, Circle, Download, Lightbulb, Loader2, RefreshCw, RotateCcw, Send, Shuffle, Sparkles, X, XCircle } from "lucide-react";
import { getExercise, RUBRIC } from "@content/excel-lab";
import type { Bi } from "@content/types";
import { isSupabaseMode } from "@/lib/mode";
import { grade, insightScore, seedFor, type Grade, type Instance, type Exercise } from "@/lib/excel/exercise";
import { display, parseRange, addr, type Workbook } from "@/lib/excel/engine";
import type { TaskResult } from "@/lib/excel/checks";
import { askExcelMentor, clearDraft, getVariant, loadDraft, saveDraft, setVariant, submitAttempt } from "@/services/excelService";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { Spreadsheet } from "./Spreadsheet";
import { useWorkbook } from "./useWorkbook";
import { downloadCsv, downloadXlsx } from "./xlsxIO";
import { useExcelState } from "./useExcelState";

type Msg = { role: "you" | "mentor"; text: string };

export function ExerciseWorkspace({ id }: { id: string }) {
  const { p, appSettings, adminPreview } = useApp();
  const ex = getExercise(id);
  if (ex && isArchived(ex.id, appSettings.labOverrides) && !adminPreview) return <Archived back="/excel-lab" />;
  if (!ex) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-semibold">{p({ en: "Exercise not found.", ur: "Exercise nahi mili." })}</p>
        <Link href="/excel-lab" className="mt-3 inline-block text-emerald-700 underline">{p({ en: "Back to the Excel Lab", ur: "Excel Lab par wapas" })}</Link>
      </div>
    );
  }
  return <Workspace key={id} ex={ex} />;
}

function Workspace({ ex }: { ex: Exercise }) {
  const { p, user, lang, refresh } = useApp();
  const userKey = isSupabaseMode ? (user?.id ?? "anon") : "demo";
  const [variant, setVar] = useState(() => getVariant(userKey, ex.id));
  const inst = useMemo<Instance>(() => ex.make(seedFor(userKey, ex.id, variant)), [ex, userKey, variant]);
  const draft = useMemo(() => loadDraft(userKey, ex.id, variant), [userKey, ex.id, variant]);
  const api = useWorkbook(draft?.wb ?? inst.wb);
  const [insight, setInsight] = useState(draft?.insight ?? "");
  const [restored, setRestored] = useState(!!draft);
  const [results, setResults] = useState<Record<string, TaskResult>>({});
  const [hints, setHints] = useState<Record<string, number>>({});
  const [taskId, setTaskId] = useState(inst.tasks[0]?.id ?? "");
  const [server, setServer] = useState<null | { grade: Grade; xp: number; prev: number | null; best: number; cert?: string | null }>(null);
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToast] = useState<string | null>(null);
  const [briefOpen, setBriefOpen] = useState(true);
  const [mentorOpen, setMentorOpen] = useState(false);
  const { state, reload } = useExcelState();
  const first = useRef(true);

  // reload the workbook when the dataset changes
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const d = loadDraft(userKey, ex.id, variant);
    api.load(d?.wb ?? inst.wb);
    setInsight(d?.insight ?? "");
    setResults({});
    setServer(null);
    setHints({});
  }, [variant]); // eslint-disable-line react-hooks/exhaustive-deps

  // autosave
  useEffect(() => {
    const t = setTimeout(() => saveDraft(userKey, ex.id, variant, { wb: api.wb, insight, savedAt: new Date().toISOString() }), 700);
    return () => clearTimeout(t);
  }, [api.wb, insight, userKey, ex.id, variant]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const task = inst.tasks.find((t) => t.id === taskId);
  const goToTask = (tid: string) => {
    setTaskId(tid);
    const t = inst.tasks.find((x) => x.id === tid);
    const first = t?.cells?.[0];
    if (!first) return;
    const [sh, rg] = first.includes("!") ? first.split("!") : [api.sheet.name, first];
    const si = api.wb.sheets.findIndex((s) => s.name.toLowerCase() === sh.toLowerCase());
    const g = parseRange(rg);
    if (si >= 0) api.setActive(si);
    if (g) api.setSel({ r1: g.r1, c1: g.c1, r2: g.r1, c2: g.c1, ar: g.r1, ac: g.c1 });
  };

  const checkOne = (tid: string) => {
    const t = inst.tasks.find((x) => x.id === tid);
    if (!t) return;
    let r: TaskResult;
    try {
      r = t.check(api.wb);
    } catch {
      r = { ok: false, score: 0, code: "structure", msg: { en: "We couldn't check this. Try Reset if the sheet looks broken.", ur: "Check nahi ho saka. Sheet kharab lagay to Reset karein." } };
    }
    setResults((x) => ({ ...x, [tid]: r }));
  };
  const checkAll = () => {
    const g = grade(ex, inst, api.wb, insight);
    const next: Record<string, TaskResult> = {};
    g.tasks.forEach((t) => (next[t.id] = { ok: t.ok, score: t.score, code: t.code as TaskResult["code"], msg: t.msg, got: t.got, want: t.want }));
    setResults(next);
    return g;
  };

  const submit = async () => {
    setBusy(true);
    const res = await submitAttempt({ exerciseId: ex.id, variant, workbook: api.wb, insight, fp: fingerprint(inst) });
    setBusy(false);
    if (!res.ok) return setToast(p(res.message));
    const next: Record<string, TaskResult> = {};
    res.grade.tasks.forEach((t) => (next[t.id] = { ok: t.ok, score: t.score, code: t.code as TaskResult["code"], msg: t.msg, got: t.got, want: t.want }));
    setResults(next);
    setServer({ grade: res.grade, xp: res.xpAwarded, prev: res.previousPercent, best: res.bestPercent, cert: res.certificateId ?? null });
    if (!res.grade.passed) reportMistakes(ex.id, res.grade);
    sathiBus.emit(res.grade.passed ? "celebrate" : "sad");
    if (res.xpAwarded) setToast(p({ en: `+${res.xpAwarded} XP earned!`, ur: `+${res.xpAwarded} XP mila!` }));
    void refresh();
    reload();
  };

  const newDataset = () => {
    if (!window.confirm(p({ en: "Start again with a new, different dataset? Your current work stays saved for this dataset.", ur: "Naye, mukhtalif dataset ke saath dobara shuru karein? Is dataset par aap ka kaam save rahega." }))) return;
    const v = variant + 1;
    setVariant(userKey, ex.id, v);
    setVar(v);
    setRestored(false);
  };
  const reset = () => {
    if (!window.confirm(p({ en: "Reset this workbook to the original data? Your changes to it will be lost.", ur: "Workbook ko asal data par reset karein? Is ki tabdeeliyan khatam ho jayengi." }))) return;
    clearDraft(userKey, ex.id, variant);
    api.load(inst.wb);
    setInsight("");
    setResults({});
    setServer(null);
    setRestored(false);
  };

  const local = useMemo(() => (inst.insight ? insightScore(insight, { ...inst.insight, mustMention: inst.insight.mentionsFrom ? inst.insight.mentionsFrom(api.wb) : inst.insight.mustMention }) : null), [insight, inst, api.wb]);
  const doneCount = inst.tasks.filter((t) => results[t.id]?.ok).length;
  const pr = state?.progress[ex.id];
  const criteria = useMemo(() => (server ? byCriterion(ex, inst, server.grade) : []), [server, ex, inst]);

  return (
    <div className="space-y-3 pb-8">
      {/* header */}
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/excel-lab" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "All exercises", ur: "Tamam exercises" })}</Link>
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">{ex.code}</span>
        <h1 className="text-lg font-extrabold">{p(ex.title)}</h1>
        <span className="text-sm text-slate-600">· {inst.business} · {p({ en: `Dataset #${variant + 1}`, ur: `Dataset #${variant + 1}` })}</span>
        {pr && <span className="text-sm font-semibold text-emerald-700">· {p({ en: `best ${pr.best}%`, ur: `best ${pr.best}%` })}{pr.passed ? " ✓" : ""}</span>}
        <div className="ml-auto flex flex-wrap gap-1.5">
          {pr?.passed && !server && <ContinueNext compact id={ex.id} lab={"excel"} />}
          <span id="concept-slot" className="contents" />
          <button onClick={newDataset} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50" data-testid="xl-new-dataset"><Shuffle className="h-4 w-4" aria-hidden /> {p({ en: "New dataset", ur: "Naya dataset" })}</button>
          <button onClick={reset} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><RotateCcw className="h-4 w-4" aria-hidden /> {p({ en: "Reset", ur: "Reset" })}</button>
          <button onClick={() => downloadXlsx(api.wb, `${ex.code.replace(/\s+/g, "-")}-${inst.business.replace(/\W+/g, "-")}`).catch(() => setToast("Download failed"))} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><Download className="h-4 w-4" aria-hidden /> .xlsx</button>
          <button onClick={() => downloadCsv(api.wb, api.active, api.sheet.name)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"><Download className="h-4 w-4" aria-hidden /> CSV</button>
          <button onClick={() => setMentorOpen(true)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-100" data-testid="xl-sathi-open"><Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</button>
        </div>
      </div>
      {restored && (
        <div className="flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-[13px] text-sky-900">
          {p({ en: "Your saved work on this dataset was restored.", ur: "Is dataset par aap ka save kiya kaam wapas aa gaya." })}
          <button aria-label="Dismiss" className="ml-auto" onClick={() => setRestored(false)}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* left: brief and tasks */}
        <aside className="space-y-3 lg:max-h-[calc(100vh-130px)] lg:overflow-auto lg:pr-1">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <button className="flex w-full items-center justify-between text-left text-sm font-bold" onClick={() => setBriefOpen((o) => !o)}>
              {p({ en: "The brief", ur: "Brief" })} <ChevronDown className={`h-4 w-4 transition ${briefOpen ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {briefOpen && (
              <div className="mt-2 space-y-2 text-[13px] text-slate-700">
                <p>{p(inst.brief)}</p>
                <div>
                  <div className="font-semibold text-slate-800">{p({ en: "You'll learn to", ur: "Aap seekhenge" })}</div>
                  <ul className="list-inside list-disc">{ex.objectives.map((o, i) => <li key={i}>{p(o)}</li>)}</ul>
                </div>
                <p className="text-[12px] text-slate-500">{p({ en: `${ex.minutes} min · ${ex.kind === "lesson" ? "every task right to pass" : `pass at ${ex.passMark}%`} · +${ex.xp} XP once`, ur: `${ex.minutes} min · ${ex.kind === "lesson" ? "pass ke liye har task sahi" : `${ex.passMark}% par pass`} · +${ex.xp} XP ek baar` })}</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
              <span className="text-sm font-bold">{p({ en: "Tasks", ur: "Tasks" })} <span className="font-normal text-slate-500">{doneCount}/{inst.tasks.length}</span></span>
              <button onClick={() => { checkAll(); setToast(p({ en: "Checked. This doesn't save a score: press Submit for that.", ur: "Check ho gaya. Is se score save nahi hota: us ke liye Submit dabayein." })); }} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-semibold text-emerald-800 hover:bg-emerald-50"><RefreshCw className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Check all", ur: "Sab check" })}</button>
            </div>
            <ol className="divide-y divide-slate-100">
              {inst.tasks.map((t) => {
                const r = results[t.id];
                const open = t.id === taskId;
                const shown = hints[t.id] ?? 0;
                return (
                  <li key={t.id} className={open ? "bg-emerald-50/40" : ""}>
                    <button className="flex w-full items-start gap-2 px-3 py-2 text-left" onClick={() => goToTask(t.id)} data-testid={`xl-task-${t.id}`}>
                      {r?.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="done" /> : r ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-label="not yet" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-hidden />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold text-slate-900">{p(t.title)}</span>
                        {open && <span className="mt-0.5 block text-[13px] text-slate-700">{p(t.text)}</span>}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-600">{t.points} pt</span>
                    </button>
                    {open && (
                      <div className="space-y-2 px-3 pb-3 pl-9">
                        {r && <p className={`rounded-md px-2 py-1.5 text-[12px] ${r.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`} data-testid="xl-task-result">{p(r.msg)}</p>}
                        {t.hints.slice(0, shown).map((h, i) => <p key={i} className="rounded-md bg-amber-50 px-2 py-1.5 text-[12px] text-amber-900"><Lightbulb className="mr-1 inline h-3.5 w-3.5" aria-hidden />{p({ en: `Hint ${i + 1}: `, ur: `Hint ${i + 1}: ` })}<span className="font-mono">{p(h)}</span></p>)}
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => checkOne(t.id)} className="rounded-md bg-emerald-700 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-emerald-800" data-testid="xl-check-task">{p({ en: "Check", ur: "Check" })}</button>
                          {shown < 3 && <button onClick={() => setHints((x) => ({ ...x, [t.id]: shown + 1 }))} className="rounded-md border border-amber-300 px-2.5 py-1 text-[12px] text-amber-800 hover:bg-amber-50">{p({ en: shown ? "Next hint" : "Hint", ur: shown ? "Agla hint" : "Hint" })}</button>}
                          {r && !r.ok && <button onClick={() => setMentorOpen(true)} className="rounded-md border border-indigo-200 px-2.5 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Why is this wrong?", ur: "Yeh ghalat kyun hai?" })}</button>}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {inst.insight && (
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <label htmlFor="xl-insight" className="text-sm font-bold">{p({ en: "Your insights and recommendation", ur: "Aap ki insights aur recommendation" })}</label>
              <p className="mt-0.5 text-[12px] text-slate-600">{p(inst.insight.prompt)}</p>
              <textarea id="xl-insight" className="mt-2 h-36 w-full rounded-md border border-slate-300 p-2 text-[13px] focus:border-emerald-600 focus:outline-none" value={insight} onChange={(e) => setInsight(e.target.value.slice(0, 3000))} data-testid="xl-insight" />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{insight.trim() ? insight.trim().split(/\s+/).length : 0} {p({ en: "words", ur: "alfaz" })} · {inst.insight.minWords}–{inst.insight.maxWords}</span>
                {local && insight.trim() && <span>{p({ en: `Quick check ${Math.round(local.score * 100)}%`, ur: `Fori check ${Math.round(local.score * 100)}%` })}</span>}
              </div>
              {local && insight.trim() && local.notes.length > 0 && <ul className="mt-1 list-inside list-disc text-[12px] text-amber-800">{local.notes.map((n, i) => <li key={i}>{p(n)}</li>)}</ul>}
            </div>
          )}

          <div className="rounded-xl border border-emerald-200 bg-white p-3">
            <button onClick={submit} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60" data-testid="xl-submit">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />} {p({ en: "Submit for grading", ur: "Grading ke liye jama karein" })}
            </button>
            {server && (
              <div className="mt-3 space-y-2 text-[13px]" data-testid="xl-grade">
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold ${server.grade.passed ? "text-emerald-700" : "text-amber-700"}`}>{server.grade.percent}%</span>
                  <span className="font-semibold">{server.grade.passed ? p({ en: "Passed", ur: "Pass" }) : p({ en: "Not passed yet", ur: "Abhi pass nahi" })}</span>
                  {server.xp > 0 && <span className="ml-auto font-bold text-amber-700">+{server.xp} XP</span>}
                </div>
                {server.prev !== null && <p className="text-slate-600">{p({ en: `Previous attempt ${server.prev}% → now ${server.grade.percent}% (${server.grade.percent - server.prev >= 0 ? "+" : ""}${server.grade.percent - server.prev}). Best ${server.best}%.`, ur: `Pichhli koshish ${server.prev}% → ab ${server.grade.percent}% (${server.grade.percent - server.prev >= 0 ? "+" : ""}${server.grade.percent - server.prev}). Best ${server.best}%.` })}</p>}
                {server.cert && <CapstoneCelebration certId={server.cert} />}
                {server.grade.passed && <ContinueNext id={ex.id} lab={"excel"} />}
                {criteria.length > 1 && (
                  <div className="space-y-1">
                    {criteria.map((c) => (
                      <div key={c.key} className="flex items-center gap-2">
                        <span className="w-28 shrink-0 text-[12px] text-slate-600">{p(c.label)}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-emerald-600" style={{ width: `${c.percent}%` }} /></span>
                        <span className="w-9 text-right text-[12px] font-semibold">{c.percent}%</span>
                      </div>
                    ))}
                  </div>
                )}
                {!server.grade.passed && <p className="text-slate-600">{p({ en: "Fix the tasks marked ✗ and submit again. Your best score is kept.", ur: "✗ wale tasks theek karke dobara jama karein. Aap ka best score rehta hai." })}</p>}
                {ex.kind !== "lesson" && inst.insight && <button onClick={() => setMentorOpen(true)} className="text-[12px] font-semibold text-indigo-700 underline">{p({ en: "Get Sathi's feedback on your insights", ur: "Apni insights par Sathi ka feedback lein" })}</button>}
              </div>
            )}
          </div>
        </aside>

        {/* right: spreadsheet */}
        <div className="min-w-0">
          <Spreadsheet api={api} focus={task?.cells ?? []} onToast={setToast} />
        </div>
      </div>

      {mentorOpen && <MentorDrawer ex={ex} inst={inst} variant={variant} taskId={taskId} wbCells={cellsFor(api.wb, api.calc, task?.cells ?? [])} result={results[taskId]} insight={insight} grade={server ? { percent: server.grade.percent, criteria: criteria.map((c) => ({ name: c.label.en, percent: c.percent })) } : undefined} onClose={() => setMentorOpen(false)} lang={lang} />}
      {toastMsg && <Portal><div role="status" className="fixed bottom-20 left-1/2 z-[78] w-max max-w-[92vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg lg:bottom-5">{toastMsg}</div></Portal>}
    </div>
  );
}

function byCriterion(ex: Exercise, inst: Instance, g: Grade) {
  const m = new Map<string, { earned: number; possible: number }>();
  for (const t of g.tasks) {
    const def = inst.tasks.find((x) => x.id === t.id);
    const key = def?.criterion ?? (ex.kind === "lesson" ? "formulas" : "formulas");
    const e = m.get(key) ?? { earned: 0, possible: 0 };
    e.earned += t.score * t.points;
    e.possible += t.points;
    m.set(key, e);
  }
  if (g.insight) m.set("insights", { earned: g.insight.score * g.insight.points, possible: g.insight.points });
  return [...m.entries()].map(([key, v]) => ({ key, label: RUBRIC[key]?.label ?? { en: key, ur: key }, percent: v.possible ? Math.round((v.earned / v.possible) * 100) : 0 }));
}

function cellsFor(wb: Workbook, calc: ReturnType<typeof useWorkbook>["calc"], ranges: string[]) {
  const out: { at: string; input: string; shown: string }[] = [];
  for (const rg of ranges) {
    const [sh, r] = rg.includes("!") ? rg.split("!") : [wb.sheets[0].name, rg];
    const si = wb.sheets.findIndex((s) => s.name.toLowerCase() === sh.toLowerCase());
    const g = parseRange(r);
    if (si < 0 || !g) continue;
    for (let rr = g.r1; rr <= g.r2 && out.length < 12; rr++)
      for (let cc = g.c1; cc <= g.c2 && out.length < 12; cc++) {
        const k = addr(rr, cc);
        const cell = wb.sheets[si].cells[k];
        out.push({ at: `${wb.sheets[si].name}!${k}`, input: cell?.input ?? "", shown: display(calc.value(si, rr, cc), cell?.fmt) });
      }
  }
  return out;
}

function MentorDrawer(props: { ex: Exercise; inst: Instance; variant: number; taskId: string; wbCells: { at: string; input: string; shown: string }[]; result?: TaskResult; insight: string; grade?: { percent: number; criteria: { name: string; percent: number }[] }; onClose: () => void; lang: "en" | "ur" }) {
  const { p } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Bi | null>(null);
  const task = props.inst.tasks.find((t) => t.id === props.taskId);
  const ask = async (question: string, mode: "chat" | "hint" | "review") => {
    if (!question.trim() || busy) return;
    setBusy(true);
    setErr(null);
    setMsgs((m) => [...m, { role: "you", text: question }]);
    const res = await askExcelMentor({
      exerciseId: props.ex.id,
      variant: props.variant,
      mode,
      question,
      taskId: props.taskId,
      cells: props.wbCells,
      result: props.result ? { ok: props.result.ok, code: props.result.code, got: props.result.got } : undefined,
      insight: mode === "review" ? props.insight : undefined,
      grade: props.grade,
      lang: props.lang,
      requestId: crypto.randomUUID(),
      history: msgs.slice(-6),
    });
    setBusy(false);
    if (res.ok) setMsgs((m) => [...m, { role: "mentor", text: res.reply }]);
    else setErr(res.message);
    setQ("");
  };
  return (
    <PanelFrame label="Sathi Excel Mentor" onClose={props.onClose}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <Sparkles className="h-5 w-5 text-indigo-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{p({ en: "Sathi Excel Mentor", ur: "Sathi Excel Mentor" })}</div>
          <div className="truncate text-[12px] text-slate-500">{task ? p(task.title) : p(props.ex.title)}</div>
        </div>
        <PanelCloseButton onClose={props.onClose} />
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-4 text-[14px]">
        {!msgs.length && <p className="rounded-lg bg-slate-50 p-3 text-[13px] text-slate-600">{p({ en: "Sathi can see this task, your formulas in its cells and your last check. Ask why something is wrong, what a function does, or for feedback on your insights. The automatic checks decide your score; Sathi explains.", ur: "Sathi yeh task, is ke cells mein aap ke formulas aur aakhri check dekh sakta hai. Poochein kuch ghalat kyun hai, function kya karta hai, ya insights par feedback. Score automatic checks dete hain; Sathi samjhata hai." })}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "you" ? "ml-8 rounded-lg bg-emerald-50 p-2.5" : "mr-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5"}>{m.role === "you" ? m.text : <AiText text={m.text} />}</div>
        ))}
        {busy && <p className="flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Sathi is thinking…", ur: "Sathi soch raha hai…" })}</p>}
        {err && <p className="rounded-lg bg-rose-50 p-2.5 text-[13px] text-rose-800" data-testid="xl-mentor-error">{p(err)}</p>}
      </div>
      <div className="space-y-2 border-t border-slate-200 p-3">
        <div className="flex flex-wrap gap-1.5">
          {props.result && !props.result.ok && <button disabled={busy} onClick={() => ask(p({ en: "Why is my answer to this task wrong? Give me a hint, not the full answer.", ur: "Is task ka mera jawab ghalat kyun hai? Hint dein, poora jawab nahi." }), "hint")} className="rounded-full border border-indigo-200 px-3 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Explain my mistake", ur: "Meri ghalti samjhayein" })}</button>}
          <button disabled={busy} onClick={() => ask(p({ en: "Which function should I use here, and why?", ur: "Yahan kaun sa function use karun, aur kyun?" }), "hint")} className="rounded-full border border-indigo-200 px-3 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Which function?", ur: "Kaun sa function?" })}</button>
          {props.inst.insight && props.insight.trim() && <button disabled={busy} onClick={() => ask(p({ en: "Review my insights and recommendation: what's strong, what's missing, and one improvement.", ur: "Meri insights aur recommendation dekhein: kya acha hai, kya missing hai, aur ek behtari." }), "review")} className="rounded-full border border-indigo-200 px-3 py-1 text-[12px] text-indigo-700 hover:bg-indigo-50">{p({ en: "Review my insights", ur: "Insights review karein" })}</button>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void ask(q, "chat"); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 600))} placeholder={p({ en: "Ask about this task…", ur: "Is task ke baare mein poochein…" })} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-indigo-500 focus:outline-none" data-testid="xl-mentor-input" />
          <button disabled={busy || !q.trim()} className="rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><Send className="h-4 w-4" aria-label="Send" /></button>
        </form>
      </div>
    </PanelFrame>
  );
}
