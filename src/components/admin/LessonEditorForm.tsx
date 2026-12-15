"use client";
// Admin lesson editor: every part of a Learn lesson in English and Roman Urdu, knowledge checks
// with options and the correct answer, status (draft / published / archived) and position.
import Link from "next/link";
import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { LearnLesson } from "@content/learn";
import type { Bi } from "@/lib/types";
import { saveLesson, saveModule, type ContentResult } from "@/app/(app)/admin/content-actions";
import { ConfirmSubmit } from "./AdminClient";

const E: Bi = { en: "", ur: "" };
const blank = (): LearnLesson => ({
  id: "",
  title: { ...E },
  minutes: 5,
  objective: { ...E },
  explain: [{ ...E }],
  why: { ...E },
  example: { title: { ...E }, body: [{ ...E }] },
  steps: [{ ...E }],
  mistakes: [{ mistake: { ...E }, fix: { ...E } }],
  checks: [{ q: { ...E }, options: [{ ...E }, { ...E }], correct: 0, why: { ...E } }, { q: { ...E }, options: [{ ...E }, { ...E }], correct: 0, why: { ...E } }],
  summary: [{ ...E }],
  practice: { href: "", label: { ...E } },
  tags: [],
});

function Msg({ r }: { r: ContentResult }) {
  if (!r) return null;
  return <p role="status" className={`mt-2 text-sm font-semibold ${r.ok ? "text-jade-700" : "text-coral-700"}`}>{r.message}</p>;
}

const inp = "w-full rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink";

function BiField({ label, v, on, area = false, req = false }: { label: string; v: Bi; on: (b: Bi) => void; area?: boolean; req?: boolean }) {
  const T = area ? "textarea" : "input";
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <label className="text-xs font-bold">{label} (English){req && " *"}<T className={`${inp} mt-1`} rows={area ? 3 : undefined} value={v.en} onChange={(e) => on({ ...v, en: e.target.value })} /></label>
      <label className="text-xs font-bold">{label} (Roman Urdu)<T className={`${inp} mt-1`} rows={area ? 3 : undefined} value={v.ur} onChange={(e) => on({ ...v, ur: e.target.value })} placeholder="Leave empty to reuse English" /></label>
    </div>
  );
}

function BiList({ label, items, on, area = false, max = 8 }: { label: string; items: Bi[]; on: (x: Bi[]) => void; area?: boolean; max?: number }) {
  return (
    <fieldset className="space-y-2 rounded-xl border-2 border-line p-3">
      <legend className="px-1 text-sm font-bold">{label}</legend>
      {items.map((it, i) => (
        <div key={i} className="flex gap-2">
          <div className="flex-1"><BiField label={`${label} ${i + 1}`} v={it} area={area} on={(b) => on(items.map((x, j) => (j === i ? b : x)))} /></div>
          <button type="button" aria-label="Remove" className="self-start rounded p-1 text-muted hover:text-coral-700" onClick={() => on(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" aria-hidden /></button>
        </div>
      ))}
      {items.length < max && <button type="button" className="btn btn-ghost btn-sm" onClick={() => on([...items, { ...E }])}><Plus className="h-4 w-4" aria-hidden /> Add</button>}
    </fieldset>
  );
}

export function LessonEditorForm({ course, modules, lesson, moduleId, sort, status, isNew, origin }: { course: string; modules: { id: string; title: string }[]; lesson: LearnLesson | null; moduleId: string; sort: number; status: string; isNew: boolean; origin: string }) {
  const [l, setL] = useState<LearnLesson>(() => (lesson ? structuredClone({ ...blank(), ...lesson, practice: lesson.practice ?? { href: "", label: { ...E } } }) : blank()));
  const [visual, setVisual] = useState(lesson?.visual ? JSON.stringify(lesson.visual, null, 2) : "");
  const [r, action] = useActionState(saveLesson, null);
  const set = <K extends keyof LearnLesson>(k: K, v: LearnLesson[K]) => setL((x) => ({ ...x, [k]: v }));
  const data = JSON.stringify({ ...l, visual: visual.trim() ? visual : null });

  return (
    <form action={action} className="space-y-4" data-testid="lesson-editor">
      <input type="hidden" name="course" value={course} />
      <input type="hidden" name="data" value={data} />
      <div className="grid gap-3 md:grid-cols-4">
        <label className="text-xs font-bold">Lesson id {isNew ? "*" : ""}
          <input name="id" className={`${inp} mt-1`} defaultValue={lesson?.id ?? ""} readOnly={!isNew} required pattern="[a-z0-9-]{2,80}" placeholder="le-xl-8-new-topic" />
        </label>
        <label className="text-xs font-bold">Module
          <select name="module_id" defaultValue={moduleId} className={`${inp} mt-1`}>{modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
        </label>
        <label className="text-xs font-bold">Position (lower = earlier)<input name="sort" type="number" defaultValue={sort} className={`${inp} mt-1`} /></label>
        <label className="text-xs font-bold">Status
          <select name="status" defaultValue={status} className={`${inp} mt-1`}><option value="draft">Draft (admins only)</option><option value="published">Published</option><option value="archived">Archived (hidden)</option></select>
        </label>
      </div>
      <p className="text-xs text-muted">Source: {origin === "code" ? "written in code (saving stores your edited copy; you can restore the original later)" : origin === "edited" ? "edited copy of a code lesson" : "added by an admin"}.</p>

      <BiField label="Title" v={l.title} on={(v) => set("title", v)} req />
      <div className="grid gap-3 md:grid-cols-4"><label className="text-xs font-bold">Minutes<input type="number" min={1} max={15} className={`${inp} mt-1`} value={l.minutes} onChange={(e) => set("minutes", Number(e.target.value))} /></label></div>
      <BiField label="Learning objective" v={l.objective} on={(v) => set("objective", v)} area req />
      <BiList label="Explanation paragraph" items={l.explain} on={(v) => set("explain", v)} area max={6} />
      <BiField label="Why it matters" v={l.why} on={(v) => set("why", v)} area req />
      <fieldset className="space-y-2 rounded-xl border-2 border-line p-3">
        <legend className="px-1 text-sm font-bold">Worked example</legend>
        <BiField label="Example title" v={l.example.title} on={(v) => set("example", { ...l.example, title: v })} req />
        <BiList label="Example paragraph" items={l.example.body} on={(v) => set("example", { ...l.example, body: v })} area max={6} />
      </fieldset>
      <BiList label="Step" items={l.steps} on={(v) => set("steps", v)} max={10} />
      <fieldset className="space-y-3 rounded-xl border-2 border-line p-3">
        <legend className="px-1 text-sm font-bold">Common mistakes</legend>
        {l.mistakes.map((m, i) => (
          <div key={i} className="space-y-2 rounded-lg bg-sand/50 p-2">
            <BiField label="Mistake" v={m.mistake} on={(v) => set("mistakes", l.mistakes.map((x, j) => (j === i ? { ...x, mistake: v } : x)))} />
            <BiField label="Fix" v={m.fix} on={(v) => set("mistakes", l.mistakes.map((x, j) => (j === i ? { ...x, fix: v } : x)))} />
            <button type="button" className="text-xs font-bold text-coral-700" onClick={() => set("mistakes", l.mistakes.filter((_, j) => j !== i))}>Remove mistake</button>
          </div>
        ))}
        {l.mistakes.length < 6 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("mistakes", [...l.mistakes, { mistake: { ...E }, fix: { ...E } }])}><Plus className="h-4 w-4" aria-hidden /> Add mistake</button>}
      </fieldset>
      <fieldset className="space-y-3 rounded-xl border-2 border-line p-3">
        <legend className="px-1 text-sm font-bold">Knowledge checks (2 to 4)</legend>
        {l.checks.map((c, i) => {
          const upd = (patch: Partial<typeof c>) => set("checks", l.checks.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="space-y-2 rounded-lg bg-sand/50 p-2">
              <BiField label={`Question ${i + 1}`} v={c.q} on={(v) => upd({ q: v })} req />
              {c.options.map((o, oi) => (
                <div key={oi} className="flex items-start gap-2">
                  <label className="mt-6 flex items-center gap-1 text-xs font-bold"><input type="radio" name={`correct-${i}`} checked={c.correct === oi} onChange={() => upd({ correct: oi })} /> correct</label>
                  <div className="flex-1"><BiField label={`Option ${oi + 1}`} v={o} on={(v) => upd({ options: c.options.map((x, k) => (k === oi ? v : x)) })} /></div>
                  {c.options.length > 2 && <button type="button" aria-label="Remove option" className="mt-6 text-muted hover:text-coral-700" onClick={() => upd({ options: c.options.filter((_, k) => k !== oi), correct: c.correct >= oi && c.correct > 0 ? c.correct - 1 : c.correct })}><Trash2 className="h-4 w-4" aria-hidden /></button>}
                </div>
              ))}
              {c.options.length < 6 && <button type="button" className="text-xs font-bold text-jade-700" onClick={() => upd({ options: [...c.options, { ...E }] })}>+ Add option</button>}
              <BiField label="Explanation of the answer" v={c.why} on={(v) => upd({ why: v })} area req />
              {l.checks.length > 1 && <button type="button" className="text-xs font-bold text-coral-700" onClick={() => set("checks", l.checks.filter((_, j) => j !== i))}>Remove question</button>}
            </div>
          );
        })}
        {l.checks.length < 4 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("checks", [...l.checks, { q: { ...E }, options: [{ ...E }, { ...E }], correct: 0, why: { ...E } }])}><Plus className="h-4 w-4" aria-hidden /> Add question</button>}
      </fieldset>
      <BiList label="Summary point" items={l.summary} on={(v) => set("summary", v)} max={6} />
      <fieldset className="space-y-2 rounded-xl border-2 border-line p-3">
        <legend className="px-1 text-sm font-bold">Practice link and tags</legend>
        <label className="block text-xs font-bold">Practice page (SkillSathi path)<input className={`${inp} mt-1`} value={l.practice?.href ?? ""} onChange={(e) => set("practice", { href: e.target.value, label: l.practice?.label ?? { ...E } })} placeholder="/excel-lab/xl-b1" /></label>
        <BiField label="Practice button label" v={l.practice?.label ?? E} on={(v) => set("practice", { href: l.practice?.href ?? "", label: v })} />
        <label className="block text-xs font-bold">Tags (comma separated; link labs and mistakes to this lesson)<input className={`${inp} mt-1`} value={(l.tags ?? []).join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} placeholder="vlookup, lookup" /></label>
      </fieldset>
      <details className="rounded-xl border-2 border-line p-3">
        <summary className="cursor-pointer text-sm font-bold">Visual (advanced, JSON)</summary>
        <p className="mt-1 text-xs text-muted">Diagram data drawn by the lesson page (spreadsheet, chart, design comparison…). Leave empty for none.</p>
        <textarea className={`${inp} mt-2 font-mono text-xs`} rows={10} value={visual} onChange={(e) => setVisual(e.target.value)} />
      </details>
      <div className="flex flex-wrap items-center gap-2">
        <ConfirmSubmit className="btn btn-primary" testId="save-lesson">Save lesson</ConfirmSubmit>
        {!isNew && lesson && <Link href={`/learn/${course}/learn/${lesson.id}`} target="_blank" className="btn btn-ghost">Preview</Link>}
      </div>
      <Msg r={r} />
    </form>
  );
}

export function ModuleForm({ course, mod, sort, status, isNew }: { course: string; mod: { id: string; title: Bi; blurb: Bi } | null; sort: number; status: string; isNew: boolean }) {
  const [r, action] = useActionState(saveModule, null);
  return (
    <form action={action} className="space-y-2" data-testid="module-form">
      <input type="hidden" name="course" value={course} />
      <div className="grid gap-2 md:grid-cols-3">
        <label className="text-xs font-bold">Module id<input name="id" defaultValue={mod?.id ?? ""} readOnly={!isNew} required pattern="[a-z0-9-]{2,60}" className={`${inp} mt-1`} placeholder="xl-m8" /></label>
        <label className="text-xs font-bold">Position<input name="sort" type="number" defaultValue={sort} className={`${inp} mt-1`} /></label>
        <label className="text-xs font-bold">Status<select name="status" defaultValue={status} className={`${inp} mt-1`}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <label className="text-xs font-bold">Title (English) *<input name="title_en" defaultValue={mod?.title.en ?? ""} required maxLength={120} className={`${inp} mt-1`} /></label>
        <label className="text-xs font-bold">Title (Roman Urdu)<input name="title_ur" defaultValue={mod?.title.ur ?? ""} maxLength={120} className={`${inp} mt-1`} /></label>
        <label className="text-xs font-bold">Short description (English)<input name="blurb_en" defaultValue={mod?.blurb.en ?? ""} maxLength={300} className={`${inp} mt-1`} /></label>
        <label className="text-xs font-bold">Short description (Roman Urdu)<input name="blurb_ur" defaultValue={mod?.blurb.ur ?? ""} maxLength={300} className={`${inp} mt-1`} /></label>
      </div>
      <ConfirmSubmit className="btn btn-primary btn-sm">{isNew ? "Add module" : "Save module"}</ConfirmSubmit>
      <Msg r={r} />
    </form>
  );
}
