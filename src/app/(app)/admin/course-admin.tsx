// Admin console: course management and monitoring, per-student progress and admin access.
// Server components; the page has already checked admin rights (requireAdmin) before rendering them.
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { courseCatalog, learnFor, learnLessonIds, lessonHref, type CatalogItem, type Level } from "@/lib/admin/courseCatalog";
import type { AdminCtx } from "@/lib/server/adminGuard";
import { getLearnCatalog } from "@/lib/server/learnCatalog";
import { ConfirmSubmit } from "@/components/admin/AdminClient";
import { GrantAdminForm, GrantAdminPrefilled, RevokeAdminForm } from "@/components/admin/AdminAccessForms";
import { DeleteUserForm, EditProfileForm, ResetPasswordForm } from "@/components/admin/UserManageForms";
import { setCourseStatus } from "./console-actions";

type Bi = { en: string; ur: string };
type Db = AdminCtx["db"];
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const LEVELS: { id: Level; label: string }[] = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
  { id: "final", label: "Final project" },
];

const Card = ({ title, sub, children, id, right }: { title: string; sub?: string; children: React.ReactNode; id?: string; right?: React.ReactNode }) => (
  <section className="card p-5" data-testid={id}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-xl font-extrabold">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
    <div className="mt-3">{children}</div>
  </section>
);
const Stat = ({ k, v, hint }: { k: string; v: string | number; hint?: string }) => (
  <div className="rounded-xl bg-sand/60 p-3">
    <div className="text-xs font-semibold text-muted">{k}</div>
    <div className="mt-0.5 text-lg font-extrabold">{v}</div>
    {hint && <div className="text-xs text-muted">{hint}</div>}
  </div>
);
const Bar = ({ value }: { value: number }) => (
  <div className="h-2 w-24 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full bg-jade-500" style={{ width: `${value}%` }} />
  </div>
);
const Sel = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} className="rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" />;

// ---------------------------------------------------------------- data

type Course = { id: string; slug: string; name: Bi; status: string; difficulty: string };
type Graded = { id: string; slug: string; title: Bi; module: Bi; course_id: string; seq: number; mseq: number };

async function loadCourses(db: Db) {
  const [courses, lessons] = await Promise.all([
    db.from("courses").select("id, slug, name, status, difficulty").order("sort_order"),
    db.from("lessons").select("id, slug, title, sequence, module:modules(course_id, title, sequence)").limit(5000),
  ]);
  const graded: Graded[] = (lessons.data ?? []).map((l) => {
    const m = l.module as unknown as { course_id: string; title: Bi; sequence: number } | null;
    return { id: l.id, slug: l.slug, title: l.title as Bi, module: m?.title ?? { en: "", ur: "" }, course_id: m?.course_id ?? "", seq: l.sequence, mseq: m?.sequence ?? 0 };
  });
  graded.sort((a, b) => a.mseq - b.mseq || a.seq - b.seq);
  return { courses: (courses.data ?? []) as Course[], graded };
}

/** Per-learner progress in one course, from real records only. */
type Progress = { learn: number; learnTotal: number; graded: number; gradedTotal: number; labPassed: number; labTotal: number; finalPassed: boolean; certificate: boolean };

async function progressFor(db: Db, userIds: string[] | null, course: Course, graded: Graded[]) {
  const cat = courseCatalog(course.slug);
  const learnIds = learnLessonIds(course.slug, await getLearnCatalog(false));
  const gradedIds = graded.filter((g) => g.course_id === course.id).map((g) => g.id);
  const labIds = new Set(cat.exercises.map((e) => e.id));
  const scope = <T extends { in: (c: string, v: string[]) => T }>(q: T) => (userIds ? q.in("user_id", userIds) : q);
  const [learn, up, lab, certs, labCerts] = await Promise.all([
    learnIds.length ? scope(db.from("practice_attempts").select("user_id, exercise_id").eq("lab", "learn").eq("passed", true).in("exercise_id", learnIds).limit(50000)) : Promise.resolve({ data: [] }),
    gradedIds.length ? scope(db.from("user_progress").select("user_id, lesson_id").eq("status", "completed").in("lesson_id", gradedIds).limit(50000)) : Promise.resolve({ data: [] }),
    cat.lab ? scope(db.from("practice_attempts").select("user_id, exercise_id").eq("lab", cat.lab).eq("passed", true).limit(50000)) : Promise.resolve({ data: [] }),
    scope(db.from("certificates").select("user_id").eq("course_id", course.id).limit(20000)),
    cat.lab ? scope(db.from("lab_certificates").select("user_id").eq("lab", cat.lab).limit(20000)) : Promise.resolve({ data: [] }),
  ]);
  const by = new Map<string, { learn: Set<string>; graded: Set<string>; lab: Set<string>; final: boolean; cert: boolean }>();
  const get = (u: string) => {
    if (!by.has(u)) by.set(u, { learn: new Set(), graded: new Set(), lab: new Set(), final: false, cert: false });
    return by.get(u)!;
  };
  for (const r of (learn.data ?? []) as { user_id: string; exercise_id: string }[]) get(r.user_id).learn.add(r.exercise_id);
  for (const r of (up.data ?? []) as { user_id: string; lesson_id: string }[]) get(r.user_id).graded.add(r.lesson_id);
  for (const r of (lab.data ?? []) as { user_id: string; exercise_id: string }[]) {
    if (labIds.has(r.exercise_id)) get(r.user_id).lab.add(r.exercise_id);
    if (cat.finalId && r.exercise_id === cat.finalId) get(r.user_id).final = true;
  }
  for (const r of (labCerts.data ?? []) as { user_id: string }[]) get(r.user_id).final = true;
  for (const r of (certs.data ?? []) as { user_id: string }[]) get(r.user_id).cert = true;
  const out = new Map<string, Progress>();
  for (const [u, v] of by) out.set(u, { learn: v.learn.size, learnTotal: learnIds.length, graded: v.graded.size, gradedTotal: gradedIds.length, labPassed: v.lab.size, labTotal: labIds.size, finalPassed: v.final, certificate: v.cert });
  const empty: Progress = { learn: 0, learnTotal: learnIds.length, graded: 0, gradedTotal: gradedIds.length, labPassed: 0, labTotal: labIds.size, finalPassed: false, certificate: false };
  return { map: out, empty };
}

// ---------------------------------------------------------------- courses overview

export async function CoursesAdmin({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const { courses, graded } = await loadCourses(db);
  const { data: picks } = await db.from("user_courses").select("course_slug, active").limit(20000);
  const lcat = await getLearnCatalog(false);
  const rows = await Promise.all(
    courses.map(async (c) => {
      const { map } = await progressFor(db, null, c, graded);
      const vals = [...map.values()];
      const enrolled = (picks ?? []).filter((p) => p.course_slug === c.slug && p.active).length;
      return { c, vals, enrolled };
    }),
  );
  return (
    <>
      <p className="text-muted">Pick a course to see every student&apos;s progress and open any lesson, exercise, simulation or final project. As an admin you open them in Admin Preview: everything is unlocked and nothing you do is recorded.</p>
      <div className="grid gap-4 md:grid-cols-2" data-testid="admin-courses">
        {rows.map(({ c, vals, enrolled }) => {
          const cat = courseCatalog(c.slug);
          const learn = learnFor(c.slug, lcat);
          const lt = learnLessonIds(c.slug, lcat).length;
          const avgLearn = vals.length ? Math.round(vals.reduce((a, v) => a + pct(v.learn, v.learnTotal), 0) / vals.length) : 0;
          return (
            <section key={c.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold">{c.name.en}</h2>
                  <p className="text-xs text-muted">{c.slug} · {c.difficulty} · {c.status}</p>
                </div>
                <Link href={`/admin?s=courses&c=${c.slug}`} className="btn btn-primary btn-sm" data-testid={`admin-course-${c.slug}`}>Manage and monitor</Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat k="Students enrolled" v={enrolled} />
                <Stat k="Students active" v={vals.length} hint="any lesson or lab work" />
                <Stat k="Avg Learn progress" v={`${avgLearn}%`} hint="of active students" />
                <Stat k="Content" v={`${learn?.modules.length ?? 0} modules`} hint={`${lt} lessons · ${cat.exercises.length} exercises`} />
                <Stat k="Final project passed" v={vals.filter((v) => v.finalPassed).length} />
                <Stat k="Course certificates" v={vals.filter((v) => v.certificate).length} />
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- one course

export async function CourseMonitor({ ctx, slug }: { ctx: AdminCtx; slug: string }) {
  const { db } = ctx;
  const { courses, graded } = await loadCourses(db);
  const c = courses.find((x) => x.slug === slug);
  if (!c) return <Card title="Course not found"><Link href="/admin?s=courses" className="btn btn-ghost btn-sm">Back to courses</Link></Card>;
  const cat = courseCatalog(c.slug);
  const learn = learnFor(c.slug, await getLearnCatalog(false));
  const { data: picks } = await db.from("user_courses").select("user_id, confidence, active").eq("course_slug", c.slug).limit(20000);
  const { map, empty } = await progressFor(db, null, c, graded);
  const ids = [...new Set([...(picks ?? []).filter((p) => p.active).map((p) => p.user_id as string), ...map.keys()])];
  const [{ data: profs }, { data: stats }] = await Promise.all([
    ids.length ? db.from("profiles").select("id, full_name, email, is_admin").in("id", ids) : Promise.resolve({ data: [] as { id: string; full_name: string; email: string; is_admin: boolean }[] }),
    ids.length ? db.from("user_statistics").select("user_id, total_xp, last_active_date").in("user_id", ids) : Promise.resolve({ data: [] as { user_id: string; total_xp: number; last_active_date: string | null }[] }),
  ]);
  const st = new Map((stats ?? []).map((s) => [s.user_id, s]));
  const students = (profs ?? [])
    .map((p) => ({ p, pr: map.get(p.id) ?? empty, conf: (picks ?? []).find((x) => x.user_id === p.id && x.active)?.confidence as string | undefined, s: st.get(p.id) }))
    .sort((a, b) => (b.s?.last_active_date ?? "").localeCompare(a.s?.last_active_date ?? ""));
  const courseGraded = graded.filter((g) => g.course_id === c.id);
  const byLevel = (l: Level) => cat.exercises.filter((e) => e.level === l);

  return (
    <>
      <Link href="/admin?s=courses" className="inline-flex items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All courses</Link>
      <Card title={c.name.en} sub={`${c.slug} · difficulty ${c.difficulty}`} id="admin-course-monitor"
        right={
          <form action={setCourseStatus} className="flex items-center gap-1">
            <input type="hidden" name="slug" value={c.slug} />
            <Sel name="status" defaultValue={c.status} aria-label="Status"><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></Sel>
            <ConfirmSubmit confirm={`Change the status of ${c.slug}? Draft or archived hides it from learners (their work is kept).`}>Save status</ConfirmSubmit>
            <Link href={`/admin?s=courses&c=${c.slug}&edit=1`} className="btn btn-primary btn-sm" data-testid="edit-lessons">Edit lessons</Link>
          </form>
        }>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat k="Students" v={students.length} hint={`${(picks ?? []).filter((p) => p.active).length} enrolled`} />
          <Stat k="Learn lessons" v={empty.learnTotal} hint={`${learn?.modules.length ?? 0} modules`} />
          <Stat k="Graded lessons" v={empty.gradedTotal} />
          <Stat k="Lab exercises" v={empty.labTotal} />
        </div>
      </Card>

      <Card title="Student progress" sub="Every student who enrolled in or worked on this course. Click a name for their full record." id="admin-course-students">
        {students.length === 0 ? <p className="text-muted">No students yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead><tr className="border-b-2 border-line text-left text-muted"><th className="py-2">Student</th><th>Confidence</th><th>Learn lessons</th><th>Graded lessons</th><th>Lab passed</th><th>Final project</th><th>Certificate</th><th className="text-right">XP</th><th className="text-right">Last active</th></tr></thead>
              <tbody>
                {students.map(({ p, pr, conf, s }) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-2"><Link href={`/admin?s=users&u=${p.id}`} className="font-semibold text-jade-700 hover:underline">{p.full_name || "(no name)"}</Link><div className="text-xs text-muted">{p.email}{p.is_admin ? " · admin" : ""}</div></td>
                    <td className="py-2">{conf ?? <span className="text-muted">not enrolled</span>}</td>
                    <td className="py-2"><div className="flex items-center gap-2"><Bar value={pct(pr.learn, pr.learnTotal)} />{pr.learn}/{pr.learnTotal}</div></td>
                    <td className="py-2"><div className="flex items-center gap-2"><Bar value={pct(pr.graded, pr.gradedTotal)} />{pr.graded}/{pr.gradedTotal}</div></td>
                    <td className="py-2">{pr.labPassed}/{pr.labTotal}</td>
                    <td className="py-2">{cat.finalId ? (pr.finalPassed ? "Passed" : "-") : "Live report"}</td>
                    <td className="py-2">{pr.certificate ? "Issued" : "-"}</td>
                    <td className="py-2 text-right">{s?.total_xp ?? 0}</td>
                    <td className="py-2 text-right">{s?.last_active_date ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Course content" sub="Open anything directly. Admin Preview unlocks every level and records nothing." id="admin-course-content">
        <div className="space-y-3">
          {learn && (
            <details className="rounded-xl border-2 border-line p-3" open>
              <summary className="cursor-pointer font-bold">Learn: {learn.modules.length} modules, {empty.learnTotal} lessons</summary>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {learn.modules.map((m, i) => (
                  <div key={m.id}>
                    <p className="text-sm font-bold">{i + 1}. {m.title.en}</p>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {m.lessons.map((l) => <li key={l.id}><Link href={lessonHref(c.slug, l.id)} className="text-jade-700 hover:underline">{l.title.en}</Link> <span className="text-xs text-muted">· {l.minutes} min</span></li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          )}
          {courseGraded.length > 0 && (
            <details className="rounded-xl border-2 border-line p-3">
              <summary className="cursor-pointer font-bold">Graded practice: {courseGraded.length} lessons</summary>
              <ul className="mt-2 grid gap-1 text-sm md:grid-cols-2">
                {courseGraded.map((g) => <li key={g.id}><span className="text-xs text-muted">{g.module.en} · </span><Link href={`/learn/${c.slug}/${g.slug}`} className="text-jade-700 hover:underline">{g.title.en}</Link></li>)}
              </ul>
            </details>
          )}
          {LEVELS.map(({ id, label }) => byLevel(id).length > 0 && (
            <details key={id} className="rounded-xl border-2 border-line p-3">
              <summary className="cursor-pointer font-bold">Practical lab, {label}: {byLevel(id).length}</summary>
              <ItemList items={byLevel(id)} />
            </details>
          ))}
          <div className="rounded-xl border-2 border-line p-3">
            <p className="font-bold">Simulations and final project</p>
            <ul className="mt-2 flex flex-wrap gap-2 text-sm">
              {cat.simulations.map((s) => <li key={s.href}><Link href={s.href} className="btn btn-ghost btn-sm">{s.title.en} <ExternalLink className="h-3.5 w-3.5" aria-hidden /></Link></li>)}
              {cat.final && <li><Link href={cat.final.href} className="btn btn-gold btn-sm">Final project: {cat.final.title.en}</Link></li>}
            </ul>
          </div>
        </div>
      </Card>
    </>
  );
}

function ItemList({ items }: { items: CatalogItem[] }) {
  return (
    <ul className="mt-2 grid gap-1 text-sm md:grid-cols-2">
      {items.map((e) => <li key={e.id}><Link href={e.href} className="text-jade-700 hover:underline">{e.title.en}</Link> <span className="text-xs text-muted">· {e.id}</span></li>)}
    </ul>
  );
}

// ---------------------------------------------------------------- one student

export async function StudentDetail({ ctx, id }: { ctx: AdminCtx; id: string }) {
  const { db } = ctx;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return <Card title="Student not found"><Link href="/admin?s=users" className="btn btn-ghost btn-sm">Back to users</Link></Card>;
  const [{ data: p }, { data: s }, { data: picks }, { data: recent }, { data: subs }, { data: certs }, { data: labCerts }, loaded] = await Promise.all([
    db.from("profiles").select("id, full_name, email, plan, is_admin, suspended, suspended_reason, created_at, skill_level, preferred_language").eq("id", id).maybeSingle(),
    db.from("user_statistics").select("total_xp, current_streak, longest_streak, lessons_completed, last_active_date").eq("user_id", id).maybeSingle(),
    db.from("user_courses").select("course_slug, confidence, active, selected_at").eq("user_id", id),
    db.from("practice_attempts").select("lab, exercise_id, percent, passed, xp_awarded, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(15),
    db.from("exercise_submissions").select("id, verdict, xp_awarded, created_at, exercise:exercises(slug)").eq("user_id", id).order("created_at", { ascending: false }).limit(10),
    db.from("certificates").select("id, course_id, issued_at").eq("user_id", id),
    db.from("lab_certificates").select("id, lab, score, issued_at").eq("user_id", id),
    loadCourses(db),
  ]);
  if (!p) return <Card title="Student not found"><Link href="/admin?s=users" className="btn btn-ghost btn-sm">Back to users</Link></Card>;
  const per = await Promise.all(
    loaded.courses.map(async (c) => {
      const r = await progressFor(db, [id], c, loaded.graded);
      return { c, pr: r.map.get(id) ?? r.empty };
    }),
  );
  const courseName = new Map(loaded.courses.map((c) => [c.id, c.name.en]));
  return (
    <>
      <Link href="/admin?s=users" className="inline-flex items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All users</Link>
      <Card title={p.full_name || "(no name)"} sub={`${p.email} · joined ${new Date(p.created_at).toLocaleDateString("en-GB")} · ${p.plan} plan${p.is_admin ? " · admin" : ""}${p.suspended ? " · suspended" : ""}`} id="admin-student">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Stat k="XP" v={s?.total_xp ?? 0} />
          <Stat k="Streak" v={s?.current_streak ?? 0} hint={`best ${s?.longest_streak ?? 0}`} />
          <Stat k="Graded lessons done" v={s?.lessons_completed ?? 0} />
          <Stat k="Last active" v={s?.last_active_date ?? "-"} />
          <Stat k="Language" v={p.preferred_language === "ur" ? "Roman Urdu" : "English"} />
        </div>
        {p.suspended && p.suspended_reason && <p className="mt-2 text-sm text-coral-700">Suspended: {p.suspended_reason}</p>}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border-2 border-line p-3"><p className="mb-2 text-sm font-bold">Edit profile</p><EditProfileForm id={p.id} name={p.full_name ?? ""} lang={p.preferred_language ?? "en"} /></div>
          <div className="rounded-xl border-2 border-line p-3"><p className="mb-2 text-sm font-bold">Password</p><p className="mb-2 text-xs text-muted">Admins never see passwords. This emails the learner a secure reset link.</p><ResetPasswordForm id={p.id} email={p.email} /></div>
          <div className="rounded-xl border-2 border-coral-200 p-3"><p className="mb-2 text-sm font-bold text-coral-700">Delete account</p>{p.id === ctx.adminId ? <p className="text-xs text-muted">You can&apos;t delete your own account here.</p> : <DeleteUserForm id={p.id} email={p.email} />}</div>
        </div>
        <div className="mt-4 rounded-xl border-2 border-line p-3">
          <p className="text-sm font-bold">Admin access</p>
          <p className="text-sm text-muted">{p.is_admin ? "This person is an admin." : "This person is a learner."}</p>
          <div className="mt-2">{p.is_admin ? (p.id === ctx.adminId ? <p className="text-xs text-muted">You can&apos;t remove your own admin access.</p> : <RevokeAdminForm email={p.email} compact />) : <GrantAdminPrefilled email={p.email} />}</div>
        </div>
      </Card>
      <Card title="Progress by course" id="admin-student-courses">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b-2 border-line text-left text-muted"><th className="py-2">Course</th><th>Enrolled</th><th>Learn lessons</th><th>Graded lessons</th><th>Lab passed</th><th>Final project</th><th>Certificate</th></tr></thead>
            <tbody>
              {per.map(({ c, pr }) => {
                const pick = (picks ?? []).find((x) => x.course_slug === c.slug);
                const cat = courseCatalog(c.slug);
                return (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="py-2 font-semibold"><Link href={`/admin?s=courses&c=${c.slug}`} className="text-jade-700 hover:underline">{c.name.en}</Link></td>
                    <td className="py-2">{pick?.active ? `Yes · ${pick.confidence}` : pick ? "Removed (work kept)" : "-"}</td>
                    <td className="py-2"><div className="flex items-center gap-2"><Bar value={pct(pr.learn, pr.learnTotal)} />{pr.learn}/{pr.learnTotal}</div></td>
                    <td className="py-2"><div className="flex items-center gap-2"><Bar value={pct(pr.graded, pr.gradedTotal)} />{pr.graded}/{pr.gradedTotal}</div></td>
                    <td className="py-2">{pr.labPassed}/{pr.labTotal}</td>
                    <td className="py-2">{cat.finalId ? (pr.finalPassed ? "Passed" : "-") : "Live report"}</td>
                    <td className="py-2">{pr.certificate ? "Issued" : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent lab and lesson work">
          {(recent ?? []).length === 0 ? <p className="text-muted">Nothing yet.</p> : (
            <ul className="space-y-1 text-sm">
              {(recent ?? []).map((r, i) => <li key={i} className="flex justify-between gap-2"><span><b>{r.exercise_id}</b> <span className="text-muted">({r.lab})</span></span><span className="shrink-0">{r.percent}% {r.passed ? "passed" : "not yet"} · {fmt(r.created_at)}</span></li>)}
            </ul>
          )}
        </Card>
        <Card title="Recent graded answers">
          {(subs ?? []).length === 0 ? <p className="text-muted">Nothing yet.</p> : (
            <ul className="space-y-1 text-sm">
              {(subs ?? []).map((r, i) => <li key={i} className="flex justify-between gap-2"><span><Link href={`/admin?s=grading&sub=${r.id}`} className="font-bold text-jade-700 hover:underline">{(r.exercise as unknown as { slug: string } | null)?.slug ?? "exercise"}</Link> · {r.verdict}</span><span className="shrink-0">+{r.xp_awarded} XP · {fmt(r.created_at)}</span></li>)}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Certificates">
        {(certs ?? []).length + (labCerts ?? []).length === 0 ? <p className="text-muted">None yet.</p> : (
          <ul className="space-y-1 text-sm">
            {(certs ?? []).map((x) => <li key={x.id}><Link href={`/certificate/${x.id}`} className="text-jade-700 hover:underline">{courseName.get(x.course_id) ?? "Course"} certificate</Link> · {fmt(x.issued_at)}</li>)}
            {(labCerts ?? []).map((x) => <li key={x.id}><Link href={`/certificate/lab/${x.id}`} className="text-jade-700 hover:underline">{x.lab} capstone ({x.score}%)</Link> · {fmt(x.issued_at)}</li>)}
          </ul>
        )}
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- admin access

export async function AdminAccess({ ctx }: { ctx: AdminCtx }) {
  const { db } = ctx;
  const [{ data: admins }, { data: invites }, { data: log }] = await Promise.all([
    db.from("profiles").select("id, full_name, email, suspended, created_at").eq("is_admin", true).order("created_at"),
    db.from("admin_invites").select("email, created_at, invited_by").order("created_at", { ascending: false }),
    db.from("admin_audit_log").select("id, admin_id, action, target_id, details, created_at").in("action", ["user.grant_admin", "user.revoke_admin", "admin.invite", "admin.invite_cancel", "admin.invite_applied"]).order("created_at", { ascending: false }).limit(30),
  ]);
  const who = new Map((admins ?? []).map((a) => [a.id, a.email]));
  return (
    <>
      <Card title="Grant or remove admin access" sub="Admins can open every course, level, exercise, simulation and final project, manage users and settings, and see all student progress. Enter an email to decide who gets access. Every change is recorded in the audit log, and SkillSathi always keeps at least one active admin." id="admin-access-forms">
        <div className="grid gap-6 lg:grid-cols-2">
          <GrantAdminForm />
          <RevokeAdminForm />
        </div>
        <p className="mt-3 text-xs text-muted">If no account uses the email yet, it is saved as an invite and the person becomes an admin as soon as they sign up and verify that email.</p>
      </Card>
      <Card title={`Current admins (${admins?.length ?? 0})`} id="admin-list">
        <ul className="divide-y divide-line">
          {(admins ?? []).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <Link href={`/admin?s=users&u=${a.id}`} className="font-semibold text-jade-700 hover:underline">{a.full_name || a.email}</Link>
                <span className="text-sm text-muted"> · {a.email}{a.suspended ? " · suspended" : ""}{a.id === ctx.adminId ? " · you" : ""}</span>
              </div>
              {a.id !== ctx.adminId && <RevokeAdminForm email={a.email} compact />}
            </li>
          ))}
        </ul>
      </Card>
      <Card title={`Pending invites (${invites?.length ?? 0})`}>
        {(invites ?? []).length === 0 ? <p className="text-muted">No pending invites.</p> : (
          <ul className="divide-y divide-line">
            {(invites ?? []).map((i) => (
              <li key={i.email} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><b>{i.email}</b> <span className="text-sm text-muted">· invited {fmt(i.created_at)}{i.invited_by ? ` by ${who.get(i.invited_by) ?? "an admin"}` : ""}</span></span>
                <RevokeAdminForm email={i.email} compact />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Admin access history">
        {(log ?? []).length === 0 ? <p className="text-muted">No changes yet.</p> : (
          <ul className="space-y-1 text-sm">
            {(log ?? []).map((l) => (
              <li key={l.id}><span className="text-muted">{fmt(l.created_at)}</span> · <b>{l.action}</b> · {(l.details as { email?: string })?.email ?? l.target_id} {l.admin_id ? <span className="text-muted">by {who.get(l.admin_id) ?? "a former admin"}</span> : <span className="text-muted">(system)</span>}</li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
