// Admin console: graded answers and grade overrides. Admins can open any submission with its
// grading evidence and override the verdict with a reason; the original verdict is kept.
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { AdminCtx } from "@/lib/server/adminGuard";
import { ConfirmSubmit } from "@/components/admin/AdminClient";
import { overrideGrade } from "./console-actions";

type Bi = { en: string; ur: string };
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
const VERDICTS = ["correct", "partly", "incorrect", "unsure"] as const;
const tone = (v: string) => (v === "correct" ? "bg-jade-100 text-jade-800" : v === "partly" ? "bg-gold-100 text-gold-800" : v === "incorrect" ? "bg-coral-100 text-coral-700" : "bg-iris-100 text-iris-700");

const Card = ({ title, sub, children, id }: { title: string; sub?: string; children: React.ReactNode; id?: string }) => (
  <section className="card p-5" data-testid={id}>
    <h2 className="text-xl font-extrabold">{title}</h2>
    {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

/** Feedback fields are strings, bilingual objects or lists of them. */
function txt(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map(txt).filter(Boolean).join(" · ");
  if (typeof v === "object" && "en" in (v as object)) return String((v as Bi).en);
  return JSON.stringify(v);
}

type Sub = { id: string; user_id: string; verdict: string; score: number | null; created_at: string; evaluation_source: string; exercise: { slug: string; question: Bi } | null };

export async function SubmissionsList({ ctx, verdict, q }: { ctx: AdminCtx; verdict?: string; q?: string }) {
  const { db } = ctx;
  let query = db.from("exercise_submissions").select("id, user_id, verdict, score, created_at, evaluation_source, exercise:exercises!inner(slug, question)").order("created_at", { ascending: false }).limit(60);
  if (verdict && (VERDICTS as readonly string[]).includes(verdict)) query = query.eq("verdict", verdict);
  const term = (q ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 60);
  if (term) query = query.ilike("exercise.slug", `%${term}%`);
  const [{ data }, { data: ov }] = await Promise.all([query, db.from("grade_overrides").select("submission_id").limit(5000)]);
  const subs = (data ?? []) as unknown as Sub[];
  const overridden = new Set((ov ?? []).map((o) => o.submission_id));
  const ids = [...new Set(subs.map((s) => s.user_id))];
  const { data: people } = ids.length ? await db.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] as { id: string; full_name: string; email: string }[] };
  const who = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  return (
    <Card title="Graded answers" sub="Open an answer to see the grading evidence and override the verdict if the AI got it wrong. The original verdict is always kept." id="admin-submissions">
      <form action="/admin" className="mb-3 flex flex-wrap gap-2">
        <input type="hidden" name="s" value="grading" />
        <select name="verdict" defaultValue={verdict ?? ""} className="rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" aria-label="Verdict"><option value="">All verdicts</option>{VERDICTS.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <input name="q" defaultValue={term} placeholder="Exercise (e.g. sum)" className="input max-w-[200px] py-1.5" />
        <button className="btn btn-ghost btn-sm">Filter</button>
      </form>
      {subs.length === 0 ? <p className="text-muted">No graded answers match.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b-2 border-line text-left text-muted"><th className="py-2">When</th><th>Learner</th><th>Exercise</th><th>Verdict</th><th>Marked by</th><th /></tr></thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap py-2 pr-2">{fmt(s.created_at)}</td>
                  <td className="pr-2"><Link href={`/admin?s=users&u=${s.user_id}`} className="text-jade-700 hover:underline">{who.get(s.user_id) ?? s.user_id.slice(0, 8)}</Link></td>
                  <td className="pr-2">{s.exercise?.slug}</td>
                  <td className="pr-2"><span className={`rounded px-1.5 py-0.5 text-xs font-bold ${tone(s.verdict)}`}>{s.verdict}</span>{overridden.has(s.id) && <span className="ml-1 text-xs text-muted">overridden</span>}</td>
                  <td className="pr-2 text-muted">{s.evaluation_source}</td>
                  <td><Link href={`/admin?s=grading&sub=${s.id}`} className="btn btn-ghost btn-sm" data-testid={`open-sub-${s.id}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export async function SubmissionDetail({ ctx, id }: { ctx: AdminCtx; id: string }) {
  const { db } = ctx;
  const back = <Link href="/admin?s=grading" className="inline-flex items-center gap-1 text-sm font-bold text-jade-700 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All graded answers</Link>;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return back;
  const [{ data: s }, { data: hist }, { data: log }] = await Promise.all([
    db.from("exercise_submissions").select("id, user_id, submitted_answer, verdict, score, feedback, mistakes, confidence, evaluation_source, xp_awarded, created_at, exercise:exercises(slug, question, type)").eq("id", id).maybeSingle(),
    db.from("grade_overrides").select("id, original_verdict, original_score, new_verdict, new_score, reason, xp_added, admin_id, created_at").eq("submission_id", id).order("created_at", { ascending: false }),
    db.from("ai_evaluation_logs").select("model, prompt_version, rules, latency_ms, status, actual_cost").eq("submission_id", id).maybeSingle(),
  ]);
  if (!s) return <>{back}<p className="text-muted">Submission not found.</p></>;
  const ex = s.exercise as unknown as { slug: string; question: Bi; type: string } | null;
  const adminIds = [...new Set([s.user_id, ...(hist ?? []).map((h) => h.admin_id).filter(Boolean)])] as string[];
  const { data: people } = await db.from("profiles").select("id, full_name, email").in("id", adminIds);
  const who = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  const fb = (s.feedback ?? {}) as Record<string, unknown>;
  return (
    <>
      {back}
      <Card title={`${ex?.slug ?? "Exercise"} · ${who.get(s.user_id) ?? ""}`} sub={`Answered ${fmt(s.created_at)} · marked by ${s.evaluation_source}${s.confidence != null ? ` (confidence ${s.confidence})` : ""} · ${s.xp_awarded} XP paid on this answer`} id="admin-submission">
        <p className="font-semibold">{ex?.question.en}</p>
        <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-sand/70 p-3 text-sm">{s.submitted_answer}</pre>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">Current verdict: <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${tone(s.verdict)}`}>{s.verdict}</span> {s.score != null && <span>· score {s.score}</span>}</div>
        <details className="mt-3 rounded-xl border-2 border-line p-3 text-sm">
          <summary className="cursor-pointer font-bold">Grading evidence</summary>
          {txt(fb.shown) && <p className="mt-2"><b>Feedback shown:</b> {txt(fb.shown)}</p>}
          {txt(fb.fix) && <p className="mt-1"><b>Suggested fix:</b> {txt(fb.fix)}</p>}
          {Array.isArray(s.mistakes) && s.mistakes.length > 0 && <p className="mt-1"><b>Mistakes:</b> {txt(s.mistakes)}</p>}
          {log && <p className="mt-1 text-muted">Model {log.model ?? "?"} · prompt {log.prompt_version ?? "?"} · {log.latency_ms ?? "?"} ms · {log.status}</p>}
          {log?.rules != null && <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-sand/60 p-2 text-xs">{JSON.stringify(log.rules, null, 2)}</pre>}
        </details>
      </Card>
      <Card title="Override the verdict" sub="Use this when the AI marked the answer wrongly. XP is paid only for the difference not already paid; a lower verdict never removes XP. The change, reason and your name are recorded." id="admin-override">
        <form action={overrideGrade} className="grid max-w-xl gap-2">
          <input type="hidden" name="id" value={s.id} />
          <label className="text-sm font-semibold">New verdict
            <select name="verdict" required defaultValue="" className="ml-2 rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink"><option value="" disabled>Choose…</option>{VERDICTS.map((v) => <option key={v} value={v} disabled={v === s.verdict}>{v}</option>)}</select>
          </label>
          <label className="text-sm font-semibold">Reason (shown in the audit log)
            <textarea name="reason" required minLength={3} maxLength={1000} rows={3} className="mt-1 block w-full rounded-lg border-2 border-line bg-white p-2 text-sm text-ink" placeholder="e.g. The formula is correct; the AI misread the range." />
          </label>
          <div><ConfirmSubmit className="btn btn-primary btn-sm" confirm="Override this grade? The original verdict stays on record." testId="override-btn">Save override</ConfirmSubmit></div>
        </form>
      </Card>
      <Card title="Override history">
        {(hist ?? []).length === 0 ? <p className="text-muted">Not overridden yet. Original verdict: {s.verdict}.</p> : (
          <ul className="space-y-2 text-sm">
            {(hist ?? []).map((h) => (
              <li key={h.id} className="rounded-xl bg-sand/60 p-3">
                <b>{h.original_verdict}</b> (original) → <b>{h.new_verdict}</b> · {fmt(h.created_at)} · by {who.get(h.admin_id ?? "") ?? "an admin"}{h.xp_added ? ` · +${h.xp_added} XP` : ""}
                <p className="mt-1">{h.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
