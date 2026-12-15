// Admin console: the Learn content editor for one course (modules and lessons, with drafts,
// publishing, archiving, reordering, previews and "restore original" for code lessons).
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LEARN_BASE, mergeLearn, type MergedModule } from "@content/learn";
import type { AdminCtx } from "@/lib/server/adminGuard";
import { learnRows } from "@/lib/server/learnCatalog";
import { ConfirmSubmit } from "@/components/admin/AdminClient";
import { LessonEditorForm, ModuleForm } from "@/components/admin/LessonEditorForm";
import { restoreLesson, setLessonStatus } from "./content-actions";

const badge = (s: string) => (s === "published" ? "bg-jade-100 text-jade-800" : s === "draft" ? "bg-gold-100 text-gold-800" : "bg-slate-100 text-slate-600");

export async function ContentEditor({ ctx, slug, lessonId, moduleId }: { ctx: AdminCtx; slug: string; lessonId?: string; moduleId?: string }) {
  void ctx;
  if (!LEARN_BASE.some((c) => c.slug === slug)) return <p className="text-muted">This course has no Learn content yet.</p>;
  const { modules, lessons } = await learnRows();
  const course = mergeLearn(modules, lessons, true, true).find((c) => c.slug === slug)!;
  const mods = course.modules as MergedModule[];
  const base = `/admin?s=courses&c=${slug}&edit=1`;
  const back = <Link href={base} className="inline-flex items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All modules and lessons</Link>;

  if (lessonId) {
    const isNew = lessonId === "new";
    const found = isNew ? null : mods.flatMap((m) => m.lessons.map((l) => ({ m, l }))).find((x) => x.l.id === lessonId);
    if (!isNew && !found) return <>{back}<p className="text-muted">Lesson not found.</p></>;
    const m = found?.m ?? mods.find((x) => x.id === moduleId) ?? mods[0];
    const nextSort = ((m?.lessons.at(-1)?.sort ?? 0) as number) + 10;
    const { sort, status, origin, moduleId: _mid, ...lesson } = (found?.l ?? {}) as Record<string, unknown>;
    void _mid;
    return (
      <>
        {back}
        <section className="card p-5" data-testid="admin-lesson-edit">
          <h2 className="text-xl font-extrabold">{isNew ? "New lesson" : `Edit: ${found!.l.title.en}`}</h2>
          <div className="mt-4">
            <LessonEditorForm course={slug} modules={mods.map((x) => ({ id: x.id, title: x.title.en }))} lesson={isNew ? null : (lesson as never)} moduleId={m?.id ?? ""} sort={isNew ? nextSort : Number(sort ?? 0)} status={isNew ? "draft" : String(status ?? "published")} isNew={isNew} origin={isNew ? "new" : String(origin ?? "code")} />
          </div>
        </section>
      </>
    );
  }

  if (moduleId) {
    const isNew = moduleId === "new";
    const m = mods.find((x) => x.id === moduleId);
    return (
      <>
        {back}
        <section className="card p-5">
          <h2 className="text-xl font-extrabold">{isNew ? "New module" : `Edit module: ${m?.title.en}`}</h2>
          <div className="mt-4"><ModuleForm course={slug} mod={isNew ? null : (m ?? null)} sort={isNew ? (mods.at(-1)?.sort ?? 0) + 10 : (m?.sort ?? 0)} status={isNew ? "draft" : (m?.status ?? "published")} isNew={isNew} /></div>
        </section>
      </>
    );
  }

  return (
    <section className="card p-5" data-testid="admin-content-editor">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold">Learn content</h2>
          <p className="mt-0.5 text-sm text-muted">Edit any module or lesson in English and Roman Urdu. Drafts are visible only to admins in Admin Preview; archiving hides content without deleting it. Learner progress is kept by lesson id, so edits never lose it.</p>
        </div>
        <Link href={`${base}&module=new`} className="btn btn-primary btn-sm">Add module</Link>
      </div>
      <div className="mt-4 space-y-3">
        {mods.map((m) => (
          <div key={m.id} className="rounded-xl border-2 border-line p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 font-bold">{m.title.en} <span className="text-xs font-normal text-muted">· {m.id} · position {m.sort} · {m.origin}</span></p>
              <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${badge(m.status)}`}>{m.status}</span>
              <Link href={`${base}&module=${m.id}`} className="btn btn-ghost btn-sm">Edit module</Link>
              <Link href={`${base}&lesson=new&module=${m.id}`} className="btn btn-ghost btn-sm">Add lesson</Link>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {m.lessons.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2 py-1.5 text-sm">
                  <span className="min-w-0 flex-1"><b>{l.title.en}</b> <span className="text-xs text-muted">· {l.id} · {l.minutes} min · {l.checks.length} checks · {l.origin}</span></span>
                  <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${badge(l.status ?? "published")}`}>{l.status}</span>
                  <Link href={`${base}&lesson=${l.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                  <Link href={`/learn/${slug}/learn/${l.id}`} target="_blank" className="btn btn-ghost btn-sm">Preview</Link>
                  {l.status !== "published" && <form action={setLessonStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="published" /><ConfirmSubmit confirm="Publish this lesson to learners?">Publish</ConfirmSubmit></form>}
                  {l.status === "published" && <form action={setLessonStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="draft" /><ConfirmSubmit confirm="Unpublish this lesson (back to draft)? Learners stop seeing it; their progress is kept.">Unpublish</ConfirmSubmit></form>}
                  {l.status !== "archived" && <form action={setLessonStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="archived" /><ConfirmSubmit confirm="Archive this lesson? It is hidden, not deleted.">Archive</ConfirmSubmit></form>}
                  {l.origin === "edited" && <form action={restoreLesson}><input type="hidden" name="id" value={l.id} /><ConfirmSubmit confirm="Throw away the admin edits and restore the original lesson?">Restore original</ConfirmSubmit></form>}
                </li>
              ))}
              {m.lessons.length === 0 && <li className="py-1.5 text-sm text-muted">No lessons in this module yet.</li>}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
