// Admin batch A: overview charts, per-lesson prerequisites, filtered analytics with CSV export,
// and rubric editing with versions. Server components; every write goes through ./insights-actions.
import Link from "next/link";
import type { AdminCtx } from "@/lib/server/adminGuard";
import { ConfirmSubmit } from "@/components/admin/AdminClient";
import { LabMetrics } from "@/components/admin/LabMetrics";
import { restoreRubric, saveRubric, setLessonPrereqs } from "./insights-actions";

type Bi = { en: string; ur: string };
const en = (v: unknown) => (v && typeof v === "object" ? ((v as Bi).en ?? "") : String(v ?? ""));
const pkDay = (iso: string) => new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString().slice(0, 10);
const daysAgoIso = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });

const Card = ({ title, sub, children, id }: { title: string; sub?: string; children?: React.ReactNode; id?: string }) => (
  <section className="card p-5" data-testid={id}>
    <h2 className="text-xl font-extrabold">{title}</h2>
    {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

/** Simple horizontal bars (server-rendered, no chart library). */
function Bars({ rows, unit = "" }: { rows: { label: string; value: number; note?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-muted">No data yet.</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-2 text-sm">
          <span className="truncate" title={r.label}>{r.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-sand" aria-hidden><span className="block h-full rounded-full bg-jade-600" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="tabular-nums font-semibold">{r.value}{unit}{r.note ? <span className="ml-1 text-xs font-normal text-muted">{r.note}</span> : null}</span>
        </li>
      ))}
    </ul>
  );
}

/** Vertical day columns for the last N days. */
function Days({ days }: { days: { day: string; a: number; b: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.a));
  return (
    <div>
      <div className="flex h-36 items-end gap-1" role="img" aria-label={`Daily activity: ${days.map((d) => `${d.day} ${d.a} actions by ${d.b} learners`).join("; ")}`}>
        {days.map((d) => (
          <div key={d.day} className="flex flex-1 flex-col items-center justify-end" title={`${d.day}: ${d.a} actions, ${d.b} learners`}>
            <span className="text-[10px] text-muted">{d.a || ""}</span>
            <span className="w-full rounded-t bg-jade-600" style={{ height: `${(d.a / max) * 100}%`, minHeight: d.a ? 3 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-muted">{days.map((d, i) => <span key={d.day} className="flex-1 text-center">{i % 2 === 0 ? d.day.slice(5) : ""}</span>)}</div>
    </div>
  );
}

// ---------------------------------------------------------------- overview charts

export async function OverviewCharts({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const since = daysAgoIso(14);
  const [subs, attempts, picks, courses, certs, labCerts, audit] = await Promise.all([
    db.from("exercise_submissions").select("user_id, created_at").gte("created_at", since).limit(50000),
    db.from("practice_attempts").select("user_id, lab, created_at").gte("created_at", daysAgoIso(30)).limit(50000),
    db.from("user_courses").select("course_slug, active").limit(50000),
    db.from("courses").select("id, slug, name").order("sort_order"),
    db.from("certificates").select("course_id").limit(50000),
    db.from("lab_certificates").select("lab").limit(50000),
    db.from("admin_audit_log").select("action, target_type, created_at").order("created_at", { ascending: false }).limit(6),
  ]);
  const days: { day: string; a: number; b: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const day = pkDay(daysAgoIso(i));
    const rows = [...(subs.data ?? []), ...(attempts.data ?? []).filter((x) => x.created_at >= since)].filter((x) => pkDay(x.created_at) === day);
    days.push({ day, a: rows.length, b: new Set(rows.map((x) => x.user_id)).size });
  }
  const certBy = new Map<string, number>();
  for (const c of certs.data ?? []) certBy.set(c.course_id, (certBy.get(c.course_id) ?? 0) + 1);
  const enrol = (courses.data ?? []).map((c) => {
    const n = (picks.data ?? []).filter((p) => p.course_slug === c.slug && p.active).length;
    const done = certBy.get(c.id) ?? 0;
    return { label: en(c.name), value: n, note: `${done} certificate${done === 1 ? "" : "s"}${n ? ` · ${Math.round((done / n) * 100)}% complete` : ""}` };
  });
  const labs = new Map<string, number>();
  for (const a of attempts.data ?? []) if (a.lab !== "learn") labs.set(a.lab, (labs.get(a.lab) ?? 0) + 1);
  const LAB: Record<string, string> = { excel: "Excel Lab", canva: "Design Studio", marketing: "Marketing Studio", freelance: "Freelancing practice", cross: "Cross-course projects" };
  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Activity, last 14 days" sub="Graded answers and lab attempts per day (Pakistan time). Hover a column for active learners." id="admin-activity-chart">
          <Days days={days} />
        </Card>
        <Card title="Course enrolments and completion" sub="Active course choices, and course certificates issued.">
          <Bars rows={enrol} />
        </Card>
        <Card title="Practical labs, last 30 days" sub="Graded lab attempts per lab.">
          <Bars rows={[...labs].map(([k, v]) => ({ label: LAB[k] ?? k, value: v })).sort((a, b) => b.value - a.value)} />
        </Card>
        <Card title="Certificates issued">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-sand/60 p-3"><div className="text-xs font-semibold text-muted">Course certificates</div><div className="text-2xl font-extrabold">{certs.data?.length ?? 0}</div></div>
            <div className="rounded-xl bg-sand/60 p-3"><div className="text-xs font-semibold text-muted">Lab certificates</div><div className="text-2xl font-extrabold">{labCerts.data?.length ?? 0}</div></div>
          </div>
          <h3 className="mt-4 text-sm font-bold">Recent admin activity</h3>
          {(audit.data ?? []).length ? (
            <ul className="mt-1 space-y-0.5 text-sm">{(audit.data ?? []).map((a, i) => <li key={i}><span className="text-muted">{fmt(a.created_at)}</span> · {a.action}</li>)}</ul>
          ) : <p className="text-sm text-muted">No admin changes yet.</p>}
          <Link href="/admin?s=security" className="mt-2 inline-block text-sm font-semibold text-jade-700 hover:underline">Full audit log →</Link>
        </Card>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- lesson prerequisites

export async function PrereqEditor({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [courses, modules, lessons, setting] = await Promise.all([
    db.from("courses").select("id, slug, name").order("sort_order"),
    db.from("modules").select("id, course_id, title, sequence").order("sequence"),
    db.from("lessons").select("id, module_id, title, sequence").order("sequence"),
    db.from("app_settings").select("value").eq("key", "lesson_prereqs").maybeSingle(),
  ]);
  const prereqs = (setting.data?.value as Record<string, string[]>) ?? {};
  return (
    <Card title="Lesson prerequisites (graded practice)" sub="By default each graded lesson opens when the one before it is complete. Choose specific prerequisites to change that for a lesson; leave it on 'Default' to keep the usual order. Admin Preview and 'Sequential: OFF' still open everything. Existing progress is never removed." id="admin-prereqs">
      <div className="space-y-5">
        {(courses.data ?? []).map((c) => {
          const mods = (modules.data ?? []).filter((m) => m.course_id === c.id);
          const ls = mods.flatMap((m) => (lessons.data ?? []).filter((l) => l.module_id === m.id).map((l) => ({ ...l, module: en(m.title) })));
          if (!ls.length) return null;
          return (
            <details key={c.id} className="rounded-xl border-2 border-line p-3">
              <summary className="cursor-pointer font-bold">{en(c.name)} <span className="text-sm font-normal text-muted">({ls.length} graded lessons)</span></summary>
              <ul className="mt-3 space-y-2">
                {ls.map((l, i) => {
                  const cur = prereqs[l.id];
                  return (
                    <li key={l.id} className="rounded-lg bg-sand/50 p-2">
                      <form action={setLessonPrereqs} className="flex flex-wrap items-start gap-2">
                        <input type="hidden" name="lesson" value={l.id} />
                        <div className="min-w-[12rem] flex-1">
                          <p className="text-sm font-semibold">{i + 1}. {en(l.title)}</p>
                          <p className="text-xs text-muted">{l.module} · {cur ? `Opens after: ${cur.length ? cur.map((id) => en(ls.find((x) => x.id === id)?.title)).join(", ") : "nothing (always open)"}` : i ? `Default: opens after "${en(ls[i - 1].title)}"` : "Default: always open"}</p>
                        </div>
                        <select name="mode" defaultValue={cur ? "custom" : "default"} className="rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" aria-label="Rule">
                          <option value="default">Default order</option>
                          <option value="custom">Custom (choose below)</option>
                        </select>
                        <select name="prereq" multiple defaultValue={cur ?? []} size={Math.min(4, ls.length - 1)} className="min-w-[12rem] rounded-lg border-2 border-line bg-white p-1 text-xs text-ink" aria-label="Prerequisites (hold Ctrl or Cmd to pick several)">
                          {ls.filter((x) => x.id !== l.id).map((x) => <option key={x.id} value={x.id}>{en(x.title)}</option>)}
                        </select>
                        <ConfirmSubmit>Save</ConfirmSubmit>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- analytics with filters

export async function FilteredAnalytics({ ctx, course, days }: { ctx: AdminCtx; course: string; days: string }) {
  const { db } = ctx;
  const d = ["7", "30", "90", "365"].includes(days) ? Number(days) : 30;
  const since = daysAgoIso(d);
  const [courses, modules, lessons, exercises] = await Promise.all([
    db.from("courses").select("id, slug, name").order("sort_order"),
    db.from("modules").select("id, course_id, title"),
    db.from("lessons").select("id, module_id, title"),
    db.from("exercises").select("id, lesson_id, slug, question"),
  ]);
  const cs = courses.data ?? [];
  const sel = cs.find((c) => c.slug === course);
  const modIds = new Set((modules.data ?? []).filter((m) => !sel || m.course_id === sel.id).map((m) => m.id));
  const lessonIds = new Set((lessons.data ?? []).filter((l) => modIds.has(l.module_id)).map((l) => l.id));
  const exIds = (exercises.data ?? []).filter((e) => lessonIds.has(e.lesson_id)).map((e) => e.id);
  const [subs, progress, picks, stats, certs] = await Promise.all([
    exIds.length ? db.from("exercise_submissions").select("user_id, exercise_id, verdict, score, xp_awarded, created_at").in("exercise_id", exIds).gte("created_at", since).limit(50000) : Promise.resolve({ data: [] as { user_id: string; exercise_id: string; verdict: string; score: number | null; xp_awarded: number; created_at: string }[] }),
    lessonIds.size ? db.from("user_progress").select("user_id, lesson_id, status, completed_at").in("lesson_id", [...lessonIds]).eq("status", "completed").limit(50000) : Promise.resolve({ data: [] as { user_id: string; lesson_id: string; status: string; completed_at: string | null }[] }),
    db.from("user_courses").select("user_id, course_slug, confidence, active").limit(50000),
    db.from("user_statistics").select("user_id, current_streak, last_active_date").limit(50000),
    sel ? db.from("certificates").select("id, issued_at").eq("course_id", sel.id).gte("issued_at", since) : db.from("certificates").select("id, issued_at").gte("issued_at", since),
  ]);
  const S = subs.data ?? [];
  const enrolled = (picks.data ?? []).filter((p) => p.active && (!sel || p.course_slug === sel.slug));
  const conf = ["beginner", "intermediate", "advanced"].map((l) => ({ label: l, value: enrolled.filter((p) => p.confidence === l).length }));
  const learners = new Set(S.map((s) => s.user_id));
  const scored = S.filter((s) => s.score !== null);
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + Number(s.score), 0) / scored.length) : null;
  const xp = S.reduce((a, s) => a + (s.xp_awarded ?? 0), 0);
  const streakers = (stats.data ?? []).filter((s) => (s.current_streak ?? 0) >= 2 && s.last_active_date && s.last_active_date >= since.slice(0, 10)).length;
  // module completion: share of enrolled learners who completed every lesson in each module
  const P = progress.data ?? [];
  const modRows = (modules.data ?? []).filter((m) => modIds.has(m.id)).map((m) => {
    const ls = (lessons.data ?? []).filter((l) => l.module_id === m.id).map((l) => l.id);
    const users = new Map<string, number>();
    for (const p of P) if (ls.includes(p.lesson_id)) users.set(p.user_id, (users.get(p.user_id) ?? 0) + 1);
    const complete = [...users.values()].filter((n) => n >= ls.length).length;
    return { label: en(m.title), value: complete, note: enrolled.length ? `${Math.round((complete / Math.max(1, enrolled.length)) * 100)}% of enrolled` : "" };
  });
  // hardest questions: most attempts that weren't correct
  const byEx = new Map<string, { n: number; wrong: number }>();
  for (const s of S) {
    const r = byEx.get(s.exercise_id) ?? { n: 0, wrong: 0 };
    r.n++;
    if (s.verdict !== "correct") r.wrong++;
    byEx.set(s.exercise_id, r);
  }
  const exName = new Map((exercises.data ?? []).map((e) => [e.id, `${e.slug}: ${en(e.question).slice(0, 60)}`]));
  const most = [...byEx].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([id, r]) => ({ label: exName.get(id) ?? id, value: r.n }));
  const hardest = [...byEx].filter(([, r]) => r.n >= 3).sort((a, b) => b[1].wrong / b[1].n - a[1].wrong / a[1].n).slice(0, 8).map(([id, r]) => ({ label: exName.get(id) ?? id, value: Math.round((r.wrong / r.n) * 100), note: `of ${r.n}` }));
  const qs = new URLSearchParams({ course: sel?.slug ?? "", days: String(d) }).toString();
  return (
    <>
      <Card title="Filters" id="admin-analytics">
        <form action="/admin" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="s" value="analytics" />
          <label className="text-sm font-semibold">Course <select name="course" defaultValue={sel?.slug ?? ""} className="ml-1 rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink"><option value="">All courses</option>{cs.map((c) => <option key={c.slug} value={c.slug}>{en(c.name)}</option>)}</select></label>
          <label className="text-sm font-semibold">Period <select name="days" defaultValue={String(d)} className="ml-1 rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select></label>
          <button className="btn btn-ghost btn-sm">Apply</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="font-semibold text-muted">Download CSV:</span>
          <a className="font-semibold text-jade-700 hover:underline" href={`/api/admin/export?type=learners&${qs}`}>Learners</a>
          <a className="font-semibold text-jade-700 hover:underline" href={`/api/admin/export?type=questions&${qs}`}>Questions</a>
          <a className="font-semibold text-jade-700 hover:underline" href={`/api/admin/export?type=labs&${qs}`}>Lab exercises</a>
          <a className="font-semibold text-jade-700 hover:underline" href={`/api/admin/export?type=courses&${qs}`}>Courses</a>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[["Enrolled", enrolled.length], ["Active learners", learners.size], ["Graded answers", S.length], ["Average score", avg === null ? "-" : `${avg}%`], ["XP from answers", xp], ["Learners on a streak", streakers]].map(([k, v]) => (
          <div key={String(k)} className="card p-4"><div className="text-xs font-semibold text-muted">{k}</div><div className="mt-1 text-lg font-extrabold">{v}</div></div>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Enrolled learners by starting level"><Bars rows={conf} /></Card>
        <Card title="Module completion" sub="Learners who completed every graded lesson in the module."><Bars rows={modRows} /></Card>
        <Card title="Most attempted questions"><Bars rows={most} /></Card>
        <Card title="Difficult questions" sub="Share of answers that weren't fully correct (questions with 3+ answers)."><Bars rows={hardest} unit="%" /></Card>
      </div>
      <Card title={`Certificates issued in this period: ${(certs.data ?? []).length}`} sub="Only real records are counted; there is no sample data here." />
      <LabMetrics sb={db} />
    </>
  );
}

// ---------------------------------------------------------------- rubrics

type Point = { any: string[]; label: Bi; fix: Bi };
type Rubric = { minWords?: number; points: Point[]; followUp?: Bi; version?: number };

export async function RubricList({ ctx }: { ctx: AdminCtx }) {
  const { data } = await ctx.db.from("exercises").select("id, slug, question, evaluation_criteria, lesson:lessons(title)").eq("check_type", "rubric").order("slug");
  return (
    <Card title="Rubrics for rule-marked written answers" sub="Edit the points each written answer is checked for. Every save creates a new version; past answers keep the version they were marked with. Questions marked by the AI use rubrics inside the n8n workflow and are not listed here." id="admin-rubrics">
      <ul className="divide-y divide-line">
        {(data ?? []).map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1"><b>{e.slug}</b> · {en(e.question).slice(0, 90)}</span>
            <span className="text-xs text-muted">v{(e.evaluation_criteria as Rubric | null)?.version ?? 1}</span>
            <Link href={`/admin?s=grading&rubric=${e.slug}`} className="btn btn-ghost btn-sm">Edit</Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export async function RubricEditor({ ctx, slug }: { ctx: AdminCtx; slug: string }) {
  const { data: ex } = await ctx.db.from("exercises").select("id, slug, question, evaluation_criteria").eq("slug", slug).maybeSingle();
  if (!ex) return <Card title="Rubric not found"><Link href="/admin?s=grading" className="btn btn-ghost btn-sm">Back</Link></Card>;
  const { data: versions } = await ctx.db.from("rubric_versions").select("version, note, created_at, criteria").eq("exercise_id", ex.id).order("version", { ascending: false });
  const r = (ex.evaluation_criteria as Rubric | null) ?? { points: [] };
  const rows = [...r.points, { any: [], label: { en: "", ur: "" }, fix: { en: "", ur: "" } }];
  return (
    <>
      <Link href="/admin?s=grading" className="text-sm font-semibold text-jade-700 hover:underline">← AI Grading</Link>
      <Card title={`Rubric: ${ex.slug} (current v${r.version ?? 1})`} sub={en(ex.question)} id="admin-rubric-editor">
        <form action={saveRubric} className="space-y-3">
          <input type="hidden" name="slug" value={ex.slug} />
          <label className="block text-sm font-semibold">Minimum words for full marks <input name="minWords" type="number" min={0} max={300} defaultValue={r.minWords ?? 0} className="ml-1 w-20 rounded-lg border-2 border-line p-1 text-sm" /></label>
          {rows.map((p, i) => (
            <fieldset key={i} className="grid gap-2 rounded-xl border-2 border-line p-3 sm:grid-cols-2">
              <legend className="px-1 text-sm font-bold">{i < r.points.length ? `Point ${i + 1}` : "Add a point (optional)"}</legend>
              <label className="text-xs font-semibold sm:col-span-2">Accepted words or phrases (comma-separated, lower case; any one counts)<input name={`any${i}`} defaultValue={p.any.join(", ")} maxLength={600} className="input mt-1 py-1.5 font-normal" /></label>
              <label className="text-xs font-semibold">Name (English)<input name={`label_en${i}`} defaultValue={p.label.en} maxLength={80} className="input mt-1 py-1.5 font-normal" /></label>
              <label className="text-xs font-semibold">Name (Roman Urdu)<input name={`label_ur${i}`} defaultValue={p.label.ur} maxLength={80} className="input mt-1 py-1.5 font-normal" /></label>
              <label className="text-xs font-semibold">Tip when missing (English)<input name={`fix_en${i}`} defaultValue={p.fix.en} maxLength={200} className="input mt-1 py-1.5 font-normal" /></label>
              <label className="text-xs font-semibold">Tip when missing (Roman Urdu)<input name={`fix_ur${i}`} defaultValue={p.fix.ur} maxLength={200} className="input mt-1 py-1.5 font-normal" /></label>
            </fieldset>
          ))}
          <input type="hidden" name="count" value={rows.length} />
          <label className="block text-sm font-semibold">What changed and why (saved with the version)<input name="note" required minLength={3} maxLength={300} className="input mt-1 py-1.5 font-normal" /></label>
          <p className="text-xs text-muted">To remove a point, clear its accepted words. Rude, nonsense and dismissive answers always fail, whatever the rubric says.</p>
          <ConfirmSubmit className="btn btn-primary btn-sm" confirm="Save as a new rubric version? New answers will be marked with it; past answers keep their version.">Save new version</ConfirmSubmit>
        </form>
      </Card>
      <Card title="Version history">
        {(versions ?? []).length === 0 ? <p className="text-sm text-muted">Only the original rubric so far.</p> : (
          <ul className="space-y-2 text-sm">
            {(versions ?? []).map((v) => (
              <li key={v.version} className="flex flex-wrap items-center gap-2 rounded-lg bg-sand/50 p-2">
                <b>v{v.version}</b>
                <span className="text-muted">{fmt(v.created_at)}</span>
                <span className="min-w-0 flex-1">{v.note}</span>
                <span className="text-xs text-muted">{((v.criteria as Rubric).points ?? []).map((p) => p.label.en).join(" · ")}</span>
                {v.version !== r.version && (
                  <form action={restoreRubric}>
                    <input type="hidden" name="slug" value={ex.slug} />
                    <input type="hidden" name="version" value={v.version} />
                    <ConfirmSubmit confirm={`Restore v${v.version} as a new version?`}>Restore</ConfirmSubmit>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
