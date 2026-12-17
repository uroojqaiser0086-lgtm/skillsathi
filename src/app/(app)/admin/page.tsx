// Admin console. Admins only (checked on the server); reads use the service role after that check.
// Sections: Overview, Users, Courses, Access & Difficulty, Learning Analytics, AI Grading,
// Simulations, Learning Tools, Customisation, Announcements, Security & Settings, Preview as Learner.
// Every control posts to a server action that re-checks admin rights and writes an audit entry.
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { pkMonth } from "@/lib/dates";
import { planLimit } from "@/config/plans";
import { requireAdmin, type AdminCtx } from "@/lib/server/adminGuard";
import { LEARN } from "@content/learn";
import { LabMetrics } from "@/components/admin/LabMetrics";
import { ConfirmSubmit, PreviewSwitch } from "@/components/admin/AdminClient";
import { resolveReview } from "./actions";
import { AdminAccess, CourseMonitor, CoursesAdmin, StudentDetail } from "./course-admin";
import { SubmissionDetail, SubmissionsList } from "./grading-admin";
import { ContentEditor } from "./content-admin";
import { CustomisationAdmin, LearningToolsAdmin, SimulationsAdmin } from "./manage-admin";
import { FilteredAnalytics, OverviewCharts, PrereqEditor, RubricEditor, RubricList } from "./insights-admin";
import { InviteUserForm } from "@/components/admin/UserManageForms";
import { createAnnouncement, deleteAnnouncement, setAnnouncementStatus, updateAnnouncement, setCourseDifficulty, setSequential, setSwitch, setUserAdmin, setUserPlan, setUserSuspended } from "./console-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · SkillSathi" };

type Bi = { en: string; ur: string };
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
const PKR_PER_USD = 280;
const money = (usd: number) => `$${usd.toFixed(4)} (Rs ${(usd * PKR_PER_USD).toFixed(2)})`;

const SECTIONS = [
  ["overview", "Overview"],
  ["users", "Users"],
  ["admins", "Admin Access"],
  ["courses", "Courses"],
  ["access", "Access & Difficulty"],
  ["analytics", "Learning Analytics"],
  ["grading", "AI Grading"],
  ["simulations", "Simulations"],
  ["tools", "Learning Tools"],
  ["custom", "Customisation"],
  ["announcements", "Announcements"],
  ["security", "Security & Settings"],
  ["preview", "Preview as Learner"],
] as const;
type Section = (typeof SECTIONS)[number][0];

function Denied({ text }: { text: string }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center" data-testid="admin-denied">
      <ShieldAlert className="mx-auto h-10 w-10 text-coral-500" aria-hidden />
      <h1 className="mt-3 text-2xl font-extrabold">Admins only</h1>
      <p className="mt-2 text-muted">{text}</p>
    </div>
  );
}

const Card = ({ title, sub, children, id }: { title: string; sub?: string; children: React.ReactNode; id?: string }) => (
  <section className="card p-5" data-testid={id}>
    <h2 className="text-xl font-extrabold">{title}</h2>
    {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    <div className="mt-3">{children}</div>
  </section>
);
const Stat = ({ k, v }: { k: string; v: string | number }) => (
  <div className="card p-4">
    <div className="text-xs font-semibold text-muted">{k}</div>
    <div className="mt-1 text-lg font-extrabold">{v}</div>
  </div>
);
const Sel = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} className="rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" />;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string; u?: string; c?: string; sub?: string; verdict?: string; f?: string; edit?: string; lesson?: string; module?: string; course?: string; days?: string; rubric?: string; lab?: string; ex?: string }> }) {
  if (!isSupabaseMode) return <Denied text="The admin console needs Supabase. It is not available in demo mode." />;
  const ctx = await requireAdmin();
  if (!ctx) return <Denied text="Your account does not have admin access." />;
  const sp = await searchParams;
  const s = (SECTIONS.some(([k]) => k === sp.s) ? sp.s : "overview") as Section;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 lg:flex-row" data-testid="admin-page">
      <aside className="lg:sticky lg:top-20 lg:h-fit lg:w-60 lg:shrink-0">
        <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wide text-muted">Admin console</p>
        <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
          {SECTIONS.map(([k, label]) => (
            <Link key={k} href={`/admin?s=${k}`} aria-current={s === k ? "page" : undefined} className={`shrink-0 rounded-xl px-3 py-2 text-sm font-semibold ${s === k ? "bg-jade-600 text-white" : "hover:bg-sand"}`} data-testid={`admin-nav-${k}`}>
              {label}
            </Link>
          ))}
          <Link href="/dashboard" className="shrink-0 rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-sand">← Back to SkillSathi</Link>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 space-y-6">
        <h1 className="text-3xl font-extrabold">{SECTIONS.find(([k]) => k === s)![1]}</h1>
        {s === "overview" && <><Overview ctx={ctx} /><OverviewCharts ctx={ctx} /></>}
        {s === "users" && (sp.u ? <StudentDetail ctx={ctx} id={sp.u} /> : <Users ctx={ctx} q={sp.q ?? ""} f={sp.f ?? ""} />)}
        {s === "admins" && <AdminAccess ctx={ctx} />}
        {s === "courses" && (sp.c ? (sp.edit ? <ContentEditor ctx={ctx} slug={sp.c} lessonId={sp.lesson} moduleId={sp.module} /> : <CourseMonitor ctx={ctx} slug={sp.c} />) : <CoursesAdmin ctx={ctx} />)}
        {s === "access" && <><Access ctx={ctx} /><PrereqEditor ctx={ctx} /></>}
        {s === "analytics" && <><FilteredAnalytics ctx={ctx} course={sp.course ?? ""} days={sp.days ?? "30"} /><Analytics ctx={ctx} /></>}
        {s === "grading" && (sp.rubric ? <RubricEditor ctx={ctx} slug={sp.rubric} /> : sp.sub ? <SubmissionDetail ctx={ctx} id={sp.sub} /> : <><Grading ctx={ctx} /><RubricList ctx={ctx} /><SubmissionsList ctx={ctx} verdict={sp.verdict} q={sp.q} /></>)}
        {s === "simulations" && <><SimulationsAdmin ctx={ctx} lab={sp.lab ?? "excel"} ex={sp.ex} /><LabMetrics sb={ctx.db} /></>}
        {s === "tools" && <><Tools ctx={ctx} /><LearningToolsAdmin ctx={ctx} /></>}
        {s === "custom" && <CustomisationAdmin ctx={ctx} />}
        {s === "announcements" && <Announcements ctx={ctx} />}
        {s === "security" && <Security ctx={ctx} />}
        {s === "preview" && (
          <Card title="Preview as learner" sub="Admin Preview unlocks every lesson, level, lab and final project for inspection. Work is graded but never recorded: no XP, achievements, completion or certificates. Turn it off to see exactly what a learner sees.">
            <PreviewSwitch />
          </Card>
        )}
      </main>
    </div>
  );
}

async function aiMonth(db: AdminCtx["db"]) {
  const month = pkMonth();
  const monthStart = new Date(`${month.slice(0, 7)}-01T00:00:00+05:00`).toISOString();
  const { data } = await db.from("ai_evaluation_logs").select("user_id, status, tokens, estimated_cost, actual_cost, commercial_cost_est, feature, prompt_version").gte("created_at", monthStart).limit(20000);
  return { month, rows: data ?? [] };
}

async function Overview({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  const [profiles, active, ai, reviews, reports, errors] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("user_statistics").select("user_id", { count: "exact", head: true }).gte("last_active_date", weekAgo),
    aiMonth(db),
    db.from("review_queue").select("id", { count: "exact", head: true }).eq("status", "open"),
    db.from("admin_reports").select("created_at, period_start, period_end, summary").order("created_at", { ascending: false }).limit(1),
    db.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
  ]);
  const cost = ai.rows.reduce((a, l) => a + Number(l.commercial_cost_est ?? l.estimated_cost ?? 0), 0);
  const actual = ai.rows.reduce((a, l) => a + Number(l.actual_cost ?? 0), 0);
  const failed = ai.rows.filter((l) => l.status !== "success").length;
  const report = reports.data?.[0];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="admin-totals">
        <Stat k="Learners" v={profiles.count ?? 0} />
        <Stat k="Active last 7 days" v={active.count ?? 0} />
        <Stat k="AI calls this month" v={ai.rows.length} />
        <Stat k="Failed AI calls" v={failed} />
        <Stat k="Open reviews" v={reviews.count ?? 0} />
        <Stat k="Errors (24 h)" v={errors.count ?? 0} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat k="AI cost this month (actual)" v={money(actual)} />
        <Stat k="AI cost this month (commercial est.)" v={money(cost)} />
      </div>
      <Card title="Weekly AI report" id="weekly-report">
        {report ? (
          <>
            <p className="text-xs text-muted">Written by the n8n &quot;Weekly report&quot; workflow · {fmt(report.created_at)}</p>
            <p className="mt-2 whitespace-pre-line text-sm">{report.summary}</p>
          </>
        ) : (
          <p className="text-sm text-muted">No report yet. The n8n workflow writes one every Monday at 9am.</p>
        )}
      </Card>
    </>
  );
}

async function Users({ ctx, q, f }: { ctx: AdminCtx; q: string; f: string }) {
  const { db } = ctx;
  let query = db.from("profiles").select("id, full_name, email, plan, is_admin, suspended, suspended_reason, created_at").order("created_at", { ascending: false }).limit(200);
  const term = q.replace(/[^\w@.\- ]/g, "").slice(0, 60);
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
  if (f === "admins") query = query.eq("is_admin", true);
  if (f === "suspended") query = query.eq("suspended", true);
  if (f === "premium") query = query.eq("plan", "premium");
  if (f === "free") query = query.eq("plan", "free");
  const [profiles, stats, usage, ai] = await Promise.all([
    query,
    db.from("user_statistics").select("user_id, total_xp, lessons_completed, current_streak, last_active_date"),
    db.from("usage_counters").select("user_id, ai_marked_count").eq("month", pkMonth()),
    aiMonth(db),
  ]);
  const statBy = new Map((stats.data ?? []).map((s) => [s.user_id, s]));
  const useBy = new Map((usage.data ?? []).map((s) => [s.user_id, s.ai_marked_count as number]));
  const costBy = new Map<string, number>();
  for (const l of ai.rows) costBy.set(l.user_id, (costBy.get(l.user_id) ?? 0) + Number(l.commercial_cost_est ?? l.estimated_cost ?? 0));
  return (
    <Card title={`Learners (${profiles.data?.length ?? 0}${term ? ` matching "${term}"` : ""})`} sub="Suspending blocks all app APIs for that account; their work is kept. You can't change your own role or suspend yourself." id="admin-users">
      <div className="mb-4 rounded-xl border-2 border-line p-3"><p className="mb-2 text-sm font-bold">Add a user</p><InviteUserForm /></div>
      <form className="mb-3 flex gap-2" action="/admin">
        <input type="hidden" name="s" value="users" />
        <input name="q" defaultValue={term} placeholder="Search name or email" className="input max-w-xs py-1.5" />
        <Sel name="f" defaultValue={f} aria-label="Filter"><option value="">Everyone</option><option value="admins">Admins</option><option value="suspended">Suspended</option><option value="premium">Premium plan</option><option value="free">Free plan</option></Sel>
        <button className="btn btn-ghost btn-sm">Search</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="border-b-2 border-line text-left text-muted">
              <th className="py-2">User</th><th>Plan</th><th className="text-right">AI-marked</th><th className="text-right">AI cost</th><th className="text-right">XP</th><th className="text-right">Last active</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(profiles.data ?? []).map((u) => {
              const st = statBy.get(u.id);
              const me = u.id === ctx.adminId;
              return (
                <tr key={u.id} className={`border-b border-line align-top last:border-0 ${u.suspended ? "bg-coral-50" : ""}`}>
                  <td className="py-2 pr-2">
                    <div className="font-semibold"><Link href={`/admin?s=users&u=${u.id}`} className="text-jade-700 hover:underline">{u.full_name || "(no name)"}</Link> {u.is_admin && <span className="rounded bg-iris-100 px-1 text-[10px] font-bold text-iris-700">ADMIN</span>} {u.suspended && <span className="rounded bg-coral-100 px-1 text-[10px] font-bold text-coral-700">SUSPENDED</span>}</div>
                    <div className="text-xs text-muted">{u.email} · joined {new Date(u.created_at).toLocaleDateString("en-GB")}</div>
                    {u.suspended && u.suspended_reason && <div className="text-xs text-coral-700">Reason: {u.suspended_reason}</div>}
                  </td>
                  <td className="py-2">
                    <form action={setUserPlan} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={u.id} />
                      <Sel name="plan" defaultValue={u.plan} aria-label="Plan"><option value="free">Free</option><option value="premium">Premium</option></Sel>
                      <ConfirmSubmit className="btn btn-ghost btn-sm" confirm={`Change ${u.email}'s plan?`}>Set</ConfirmSubmit>
                    </form>
                  </td>
                  <td className="py-2 text-right">{useBy.get(u.id) ?? 0} / {planLimit(u.plan)}</td>
                  <td className="py-2 text-right">{costBy.has(u.id) ? money(costBy.get(u.id)!) : "-"}</td>
                  <td className="py-2 text-right">{st?.total_xp ?? 0}</td>
                  <td className="py-2 text-right">{st?.last_active_date ?? "-"}</td>
                  <td className="py-2 pl-2">
                    {me ? (
                      <span className="text-xs text-muted">This is you</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        <form action={setUserSuspended} className="flex gap-1">
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="on" value={u.suspended ? "0" : "1"} />
                          {!u.suspended && <input name="reason" placeholder="Reason" maxLength={300} className="w-28 rounded-lg border-2 border-line px-1.5 text-xs" />}
                          <ConfirmSubmit confirm={u.suspended ? `Restore ${u.email}?` : `Suspend ${u.email}? They will be blocked until restored.`} testId={`suspend-${u.id}`}>{u.suspended ? "Restore" : "Suspend"}</ConfirmSubmit>
                        </form>
                        <form action={setUserAdmin}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="on" value={u.is_admin ? "0" : "1"} />
                          <ConfirmSubmit confirm={u.is_admin ? `Remove admin rights from ${u.email}?` : `Give ${u.email} full admin rights?`}>{u.is_admin ? "Remove admin" : "Make admin"}</ConfirmSubmit>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

async function courseRows(db: AdminCtx["db"]) {
  const [courses, picks] = await Promise.all([
    db.from("courses").select("id, slug, name, status, difficulty, sort_order").order("sort_order"),
    db.from("user_courses").select("course_slug, confidence, active").limit(20000),
  ]);
  return { courses: courses.data ?? [], picks: picks.data ?? [] };
}

async function Access({ ctx }: { ctx: AdminCtx }) {
  const { courses, picks } = await courseRows(ctx.db);
  const { data: seq } = await ctx.db.from("app_settings").select("value").eq("key", "sequential_lessons").maybeSingle();
  const sequential = (seq?.value as Record<string, boolean>) ?? {};
  return (
    <>
      <Card title="Access and difficulty" sub="Difficulty is the label learners see when choosing courses. Sequential unlocking makes graded lessons open one after another; turning it off lets learners open any graded lesson. Labs and Learn lessons are always open." id="admin-access">
        <div className="space-y-3">
          {courses.map((c) => {
            const on = sequential[c.slug] !== false;
            const conf = ["beginner", "intermediate", "advanced"].map((l) => picks.filter((p) => p.course_slug === c.slug && p.confidence === l).length);
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-line p-3">
                <div className="min-w-[200px] flex-1"><p className="font-semibold">{(c.name as Bi).en}</p><p className="text-xs text-muted">Learner confidence: {conf[0]} beginner · {conf[1]} intermediate · {conf[2]} advanced</p></div>
                <form action={setCourseDifficulty} className="flex items-center gap-1">
                  <input type="hidden" name="slug" value={c.slug} />
                  <Sel name="difficulty" defaultValue={c.difficulty} aria-label="Difficulty"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></Sel>
                  <ConfirmSubmit>Save</ConfirmSubmit>
                </form>
                <form action={setSequential}>
                  <input type="hidden" name="slug" value={c.slug} />
                  <input type="hidden" name="on" value={on ? "0" : "1"} />
                  <ConfirmSubmit confirm={on ? "Let learners open any graded lesson in this course?" : "Make graded lessons unlock in order again?"}>{on ? "Sequential: ON" : "Sequential: OFF"}</ConfirmSubmit>
                </form>
              </div>
            );
          })}
        </div>
      </Card>
      <Card title="Admin access" sub="Admins can unlock everything for inspection with Preview as Learner. That never changes learner records.">
        <Link href="/admin?s=preview" className="btn btn-ghost btn-sm">Open Preview as Learner</Link>
      </Card>
    </>
  );
}

async function Analytics({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [learn, picks, subs] = await Promise.all([
    db.from("practice_attempts").select("user_id, exercise_id").eq("lab", "learn").eq("passed", true).limit(50000),
    db.from("user_courses").select("course_slug, active").limit(20000),
    db.from("exercise_submissions").select("verdict").gte("created_at", new Date(Date.now() - 30 * 86_400_000).toISOString()).limit(20000),
  ]);
  const rows = learn.data ?? [];
  const verdicts = ["correct", "partly", "incorrect", "unsure"].map((v) => [v, (subs.data ?? []).filter((s) => s.verdict === v).length] as const);
  return (
    <>
      <Card title="Learn lessons (all time)" sub="Lesson completion (reading + knowledge checks). This is not mastery; mastery comes from graded practice and labs." id="admin-learn-analytics">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="border-b-2 border-line text-left text-muted"><th className="py-2">Course</th><th className="text-right">Learners picked</th><th className="text-right">Learners started</th><th className="text-right">Lessons completed</th><th>Most completed lesson</th></tr></thead>
            <tbody>
              {LEARN.map((c) => {
                const ids = new Set(c.modules.flatMap((m) => m.lessons.map((l) => l.id)));
                const r = rows.filter((x) => ids.has(x.exercise_id));
                const top = [...ids].map((id) => [id, r.filter((x) => x.exercise_id === id).length] as const).sort((a, b) => b[1] - a[1])[0];
                const title = top && top[1] ? c.modules.flatMap((m) => m.lessons).find((l) => l.id === top[0])?.title.en : "-";
                return (
                  <tr key={c.slug} className="border-b border-line last:border-0">
                    <td className="py-2 font-semibold">{c.slug}</td>
                    <td className="py-2 text-right">{(picks.data ?? []).filter((p) => p.course_slug === c.slug && p.active).length}</td>
                    <td className="py-2 text-right">{new Set(r.map((x) => x.user_id)).size}</td>
                    <td className="py-2 text-right">{r.length}</td>
                    <td className="py-2">{title}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Graded practice, last 30 days">
        <div className="grid gap-3 sm:grid-cols-4">{verdicts.map(([v, n]) => <Stat key={v} k={v} v={n} />)}</div>
      </Card>
    </>
  );
}

async function Grading({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [reviews, ai, sw, errors] = await Promise.all([
    db.from("review_queue").select("id, reason, created_at, submission:exercise_submissions(submitted_answer, verdict, confidence, evaluation_source, user_id, exercise:exercises(slug, question))").eq("status", "open").order("created_at", { ascending: false }).limit(50),
    aiMonth(db),
    db.from("app_settings").select("value").eq("key", "ai_enabled").maybeSingle(),
    db.from("error_log").select("id, source, message, created_at").order("created_at", { ascending: false }).limit(15),
  ]);
  const aiOn = sw.data?.value !== false;
  const byVersion = new Map<string, number>();
  for (const l of ai.rows) byVersion.set(`${l.feature ?? "?"} · ${l.prompt_version ?? "unknown"}`, (byVersion.get(`${l.feature ?? "?"} · ${l.prompt_version ?? "unknown"}`) ?? 0) + 1);
  return (
    <>
      <Card title="AI switch" sub="Pausing AI stops all AI marking, mentors and Ask Sathi immediately (rule-based checks keep working). Learners see a friendly message." id="admin-ai-switch">
        <form action={setSwitch} className="flex items-center gap-3">
          <input type="hidden" name="key" value="ai_enabled" />
          <input type="hidden" name="on" value={aiOn ? "0" : "1"} />
          <span className={`rounded-lg px-2 py-1 text-xs font-bold ${aiOn ? "bg-jade-100 text-jade-800" : "bg-coral-100 text-coral-700"}`}>{aiOn ? "AI is ON" : "AI is PAUSED"}</span>
          <ConfirmSubmit confirm={aiOn ? "Pause every AI feature now?" : "Turn AI features back on?"}>{aiOn ? "Pause AI" : "Resume AI"}</ConfirmSubmit>
        </form>
      </Card>
      <Card title={`AI calls this month by feature and prompt version (${ai.rows.length})`}>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">{[...byVersion].sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k} className="flex justify-between rounded-lg bg-sand/60 px-3 py-1.5"><span>{k}</span><b>{n}</b></li>)}</ul>
      </Card>
      <Card title={`Open review queue (${reviews.data?.length ?? 0})`} sub='Answers the AI marked "unsure". Your verdict is stored as the human label and the item is resolved.'>
        {(reviews.data ?? []).length === 0 ? (
          <p className="text-muted">Nothing to review.</p>
        ) : (
          <ul className="space-y-3">
            {(reviews.data ?? []).map((r) => {
              const sub = r.submission as unknown as { submitted_answer: string; evaluation_source: string; exercise: { slug: string; question: Bi } | null } | null;
              return (
                <li key={r.id} className="rounded-xl border-2 border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase text-muted">{sub?.exercise?.slug} · {sub?.evaluation_source} · {fmt(r.created_at)}</p>
                      <p className="mt-1 font-semibold">{sub?.exercise?.question.en}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm">Answer: {sub?.submitted_answer}</p>
                      <p className="mt-1 text-xs text-muted">{r.reason}</p>
                    </div>
                    <form action={resolveReview} className="flex w-full max-w-xs flex-col gap-2" data-testid="review-form">
                      <input type="hidden" name="id" value={r.id} />
                      <Sel name="admin_verdict" required defaultValue="" aria-label="Your verdict"><option value="" disabled>Choose…</option><option value="correct">Correct</option><option value="partly">Partly</option><option value="incorrect">Incorrect</option><option value="unsure">Still unclear</option></Sel>
                      <textarea name="admin_note" maxLength={1000} rows={2} placeholder="Note (optional)" className="rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" />
                      <ConfirmSubmit>Save and resolve</ConfirmSubmit>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card title="Recent errors">
        <ul className="space-y-1 text-sm">{(errors.data ?? []).map((e) => <li key={e.id}><span className="text-muted">{fmt(e.created_at)} · {e.source}:</span> {e.message}</li>)}</ul>
      </Card>
    </>
  );
}

async function Tools({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [sw, ai] = await Promise.all([db.from("app_settings").select("value").eq("key", "ask_sathi_enabled").maybeSingle(), aiMonth(db)]);
  const on = sw.data?.value !== false;
  const tutor = ai.rows.filter((r) => r.feature === "tutor");
  return (
    <>
      <Card title="Ask Sathi" sub="The global AI learning companion. It only links to real lessons and pages (checked by the app) and never sees private CVs." id="admin-tools">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat k="Questions this month" v={tutor.length} />
          <Stat k="Failed" v={tutor.filter((r) => r.status !== "success").length} />
          <Stat k="Webhook configured" v={process.env.N8N_ASK_SATHI_URL ? "Yes" : "No"} />
        </div>
        <form action={setSwitch} className="mt-3 flex items-center gap-3">
          <input type="hidden" name="key" value="ask_sathi_enabled" />
          <input type="hidden" name="on" value={on ? "0" : "1"} />
          <span className={`rounded-lg px-2 py-1 text-xs font-bold ${on ? "bg-jade-100 text-jade-800" : "bg-coral-100 text-coral-700"}`}>{on ? "Ask Sathi is ON" : "Ask Sathi is OFF"}</span>
          <ConfirmSubmit confirm={on ? "Turn Ask Sathi off for everyone?" : "Turn Ask Sathi back on?"}>{on ? "Turn off" : "Turn on"}</ConfirmSubmit>
        </form>
      </Card>
      <Card title="Lab mentors">
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {[["Excel mentor", "N8N_EXCEL_MENTOR_URL"], ["Design mentor", "N8N_DESIGN_MENTOR_URL"], ["Activity mentor", "N8N_ACTIVITY_MENTOR_URL"], ["Freelancing mentor", "N8N_FREELANCE_MENTOR_URL"], ["Marketing mentor", "N8N_MENTOR_URL"], ["Freelance AI client", "N8N_FREELANCE_CLIENT_URL"]].map(([k, env]) => (
            <li key={k} className="flex justify-between rounded-lg bg-sand/60 px-3 py-1.5"><span>{k}</span><b>{process.env[env] ? "Configured" : "Not configured"}</b></li>
          ))}
        </ul>
      </Card>
    </>
  );
}

/** Value for a datetime-local input, in Pakistan time. */
const pkLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString().slice(0, 16) : "");

function AnnouncementFields({ a, courses }: { a?: Record<string, unknown>; courses: { slug: string; name: unknown }[] }) {
  const t = (a?.title ?? {}) as Partial<Bi>, b = (a?.body ?? {}) as Partial<Bi>;
  return (
    <>
      <input name="title_en" required maxLength={120} placeholder="Title (English)" defaultValue={t.en ?? ""} className="input py-1.5" />
      <input name="title_ur" maxLength={120} placeholder="Title (Roman Urdu, optional)" defaultValue={t.ur && t.ur !== t.en ? t.ur : ""} className="input py-1.5" />
      <textarea name="body_en" required maxLength={400} placeholder="Message (English)" defaultValue={b.en ?? ""} className="input min-h-[70px] py-1.5" />
      <textarea name="body_ur" maxLength={400} placeholder="Message (Roman Urdu, optional)" defaultValue={b.ur && b.ur !== b.en ? b.ur : ""} className="input min-h-[70px] py-1.5" />
      <label className="text-sm font-semibold">Audience <Sel name="audience" defaultValue={(a?.audience as string) ?? "all"}><option value="all">All learners</option>{courses.map((c) => <option key={c.slug} value={c.slug}>{(c.name as Bi).en} learners</option>)}</Sel></label>
      <label className="text-sm font-semibold">Priority <Sel name="priority" defaultValue={(a?.priority as string) ?? "normal"}><option value="normal">Normal (bell and home card)</option><option value="important">Important (also a banner)</option></Sel></label>
      <label className="text-sm font-semibold">Tone <Sel name="tone" defaultValue={(a?.tone as string) ?? "info"}><option value="info">Info</option><option value="success">Good news</option><option value="warning">Warning</option></Sel></label>
      <span />
      <label className="text-sm font-semibold">Show from (PKT, optional) <input type="datetime-local" name="starts_at" defaultValue={pkLocal((a?.starts_at as string) ?? null)} className="rounded-lg border-2 border-line p-1 text-sm" /></label>
      <label className="text-sm font-semibold">Hide after (PKT, optional) <input type="datetime-local" name="ends_at" defaultValue={pkLocal((a?.ends_at as string) ?? null)} className="rounded-lg border-2 border-line p-1 text-sm" /></label>
    </>
  );
}

async function Announcements({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [{ data: list }, { courses }, reads] = await Promise.all([
    db.from("announcements").select("*").order("created_at", { ascending: false }).limit(50),
    courseRows(db),
    db.from("announcement_reads").select("announcement_id"),
  ]);
  const readCount = new Map<string, number>();
  for (const r of reads.data ?? []) readCount.set(r.announcement_id as string, (readCount.get(r.announcement_id as string) ?? 0) + 1);
  const now = Date.now();
  const state = (a: Record<string, unknown>) => {
    const st = (a.status as string) ?? "published";
    if (st !== "published") return st;
    if (!a.active) return "off";
    if (Date.parse(a.starts_at as string) > now) return "scheduled";
    if (a.ends_at && Date.parse(a.ends_at as string) <= now) return "expired";
    return "live";
  };
  const badge: Record<string, string> = { live: "bg-jade-100 text-jade-800", scheduled: "bg-iris-100 text-iris-800", draft: "bg-sand text-muted", archived: "bg-sand text-muted", expired: "bg-gold-100 text-gold-800", off: "bg-sand text-muted" };
  return (
    <>
      <Card title="New announcement" sub="Learners see it in the bell at the top and on their home page; important ones also show as a banner. Course announcements reach only learners who chose that course." id="admin-announcements">
        <form action={createAnnouncement} className="grid gap-2 sm:grid-cols-2">
          <AnnouncementFields courses={courses} />
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button name="status" value="draft" className="btn btn-ghost btn-sm">Save as draft</button>
            <ConfirmSubmit className="btn btn-primary btn-sm" confirm="Publish this announcement to learners?" name="status" value="published">Publish</ConfirmSubmit>
          </div>
        </form>
      </Card>
      <Card title="All announcements">
        {(list ?? []).length === 0 ? <p className="text-muted">None yet.</p> : (
          <ul className="space-y-2">
            {(list ?? []).map((a) => {
              const s = state(a);
              const status = (a.status as string) ?? "published";
              return (
                <li key={a.id} className="rounded-xl border-2 border-line p-3" data-testid={`admin-ann-${a.id}`}>
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        <span className={`mr-1.5 rounded px-1.5 py-0.5 text-[11px] font-bold uppercase ${badge[s]}`}>{s}</span>
                        {a.priority === "important" && <span className="mr-1.5 rounded bg-gold-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-gold-800">important</span>}
                        {(a.title as Bi).en}
                      </p>
                      <p className="text-sm">{(a.body as Bi).en}</p>
                      <p className="mt-1 text-xs text-muted">{a.audience === "all" ? "All learners" : `${a.audience} learners`} · from {fmt(a.starts_at)}{a.ends_at ? ` · until ${fmt(a.ends_at)}` : ""} · read by {readCount.get(a.id) ?? 0}</p>
                    </div>
                    {status !== "published" && <form action={setAnnouncementStatus}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value="published" /><ConfirmSubmit confirm="Publish this announcement to learners?">{status === "archived" ? "Restore" : "Publish"}</ConfirmSubmit></form>}
                    {status === "published" && <form action={setAnnouncementStatus}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value="archived" /><ConfirmSubmit confirm="Archive this announcement? Learners will no longer see it.">Archive</ConfirmSubmit></form>}
                    <form action={deleteAnnouncement}><input type="hidden" name="id" value={a.id} /><ConfirmSubmit confirm="Delete this announcement permanently?">Delete</ConfirmSubmit></form>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm font-semibold text-jade-700">Edit</summary>
                    <form action={updateAnnouncement} className="mt-2 grid gap-2 sm:grid-cols-2">
                      <input type="hidden" name="id" value={a.id} />
                      <AnnouncementFields a={a} courses={courses} />
                      <div className="sm:col-span-2"><ConfirmSubmit className="btn btn-primary btn-sm" confirm="Save the changes to this announcement?">Save changes</ConfirmSubmit></div>
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}

async function Security({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [logs, admins, suspended] = await Promise.all([
    db.from("admin_audit_log").select("id, admin_id, action, target_type, target_id, details, created_at").order("created_at", { ascending: false }).limit(100),
    db.from("profiles").select("id, full_name, email").eq("is_admin", true),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("suspended", true),
  ]);
  const who = new Map((admins.data ?? []).map((a) => [a.id, a.email]));
  const configured = (k: string) => (process.env[k] ? "Set" : "Missing");
  return (
    <>
      <Card title="Configuration status" sub="Shows only whether each secret is set. Values are never displayed here." id="admin-security">
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "N8N_API_KEY", "N8N_GRADE_URL", "N8N_ASK_SATHI_URL", "N8N_EMAIL_URL"].map((k) => <li key={k} className="flex justify-between rounded-lg bg-sand/60 px-3 py-1.5"><code>{k}</code><b>{configured(k)}</b></li>)}
          <li className="flex justify-between rounded-lg bg-sand/60 px-3 py-1.5"><span>Password reset email (SMTP)</span><b>Check Supabase dashboard</b></li>
        </ul>
        <p className="mt-2 text-xs text-muted">See docs/password-reset-setup.md for the email setup steps.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat k="Admins" v={(admins.data ?? []).map((a) => a.email).join(", ") || "-"} />
        <Stat k="Suspended accounts" v={suspended.count ?? 0} />
      </div>
      <Card title="Audit log (latest 100)" sub="Every change made from this console.">
        {(logs.data ?? []).length === 0 ? <p className="text-muted">No admin changes yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="border-b-2 border-line text-left text-muted"><th className="py-2">When</th><th>Admin</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
              <tbody>
                {(logs.data ?? []).map((l) => (
                  <tr key={l.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap py-1.5 pr-2">{fmt(l.created_at)}</td>
                    <td className="pr-2">{who.get(l.admin_id ?? "") ?? l.admin_id?.slice(0, 8)}</td>
                    <td className="pr-2 font-semibold">{l.action}</td>
                    <td className="pr-2">{l.target_type}:{l.target_id?.slice(0, 36)}</td>
                    <td className="max-w-xs truncate text-xs text-muted">{JSON.stringify(l.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
