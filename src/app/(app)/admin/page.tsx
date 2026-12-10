// Owner-only admin page: usage per user, recent errors, open review queue.
// Data is read with the admin's own session; RLS only returns rows to admins.
import { ShieldAlert } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { pkMonth } from "@/lib/dates";
import { planLimit } from "@/config/plans";
import { createServerSupabase } from "@/lib/supabase/server";
import { resolveReview } from "./actions";
import { LabMetrics } from "@/components/admin/LabMetrics";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · SkillSathi" };

type Bi = { en: string; ur: string };
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });

function Denied({ text }: { text: string }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center" data-testid="admin-denied">
      <ShieldAlert className="mx-auto h-10 w-10 text-coral-500" aria-hidden />
      <h1 className="mt-3 text-2xl font-extrabold">Admins only</h1>
      <p className="mt-2 text-muted">{text}</p>
    </div>
  );
}

export default async function AdminPage() {
  if (!isSupabaseMode) return <Denied text="The admin page needs Supabase. It is not available in demo mode." />;
  const sb = await createServerSupabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return <Denied text="Please log in." />;
  const { data: me } = await sb.from("profiles").select("is_admin").eq("id", u.user.id).single();
  if (!me?.is_admin) return <Denied text="Your account does not have admin access." />;

  const month = pkMonth();
  const monthStart = new Date(`${month.slice(0, 7)}-01T00:00:00+05:00`).toISOString();
  const [profiles, stats, usage, errors, reviews, aiLogs, reports] = await Promise.all([
    sb.from("profiles").select("id, full_name, email, plan, created_at").order("created_at", { ascending: false }).limit(200),
    sb.from("user_statistics").select("user_id, total_xp, lessons_completed, current_streak, last_active_date"),
    sb.from("usage_counters").select("user_id, ai_marked_count").eq("month", month),
    sb.from("error_log").select("id, source, message, created_at").order("created_at", { ascending: false }).limit(30),
    sb
      .from("review_queue")
      .select("id, reason, created_at, submission:exercise_submissions(submitted_answer, verdict, confidence, evaluation_source, user_id, feedback, exercise:exercises(slug, question))")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(50),
    sb.from("ai_evaluation_logs").select("user_id, status, tokens, estimated_cost, actual_cost, commercial_cost_est, feature").gte("created_at", monthStart).limit(10000),
    sb.from("admin_reports").select("id, created_at, period_start, period_end, summary, source").order("created_at", { ascending: false }).limit(1),
  ]);
  const report = reports.data?.[0];
  // Two costs per call (decision D9): what the project actually pays for the course-provided
  // model, and what the same tokens would cost on a paid API. Rows from before Phase 1A only
  // have the old single estimate, which is shown as the commercial figure.
  const costBy = new Map<string, { cost: number; actual: number; tokens: number; calls: number }>();
  let totalCost = 0, totalActual = 0, totalCalls = 0, failedCalls = 0;
  for (const l of aiLogs.data ?? []) {
    totalCalls++;
    if (l.status !== "success") failedCalls++;
    const c = Number(l.commercial_cost_est ?? l.estimated_cost ?? 0);
    const a = Number(l.actual_cost ?? 0);
    totalCost += c;
    totalActual += a;
    const cur = costBy.get(l.user_id) ?? { cost: 0, actual: 0, tokens: 0, calls: 0 };
    costBy.set(l.user_id, { cost: cur.cost + c, actual: cur.actual + a, tokens: cur.tokens + (l.tokens ?? 0), calls: cur.calls + 1 });
  }
  const PKR_PER_USD = 280;
  const money = (usd: number) => `$${usd.toFixed(4)} (Rs ${(usd * PKR_PER_USD).toFixed(2)})`;
  const statBy = new Map((stats.data ?? []).map((s) => [s.user_id, s]));
  const useBy = new Map((usage.data ?? []).map((s) => [s.user_id, s.ai_marked_count as number]));
  const emailBy = new Map((profiles.data ?? []).map((p) => [p.id, p.email]));
  const loadErr = [profiles, stats, usage, errors, reviews, aiLogs, reports].find((r) => r.error)?.error?.message;

  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="admin-page">
      <h1 className="text-3xl font-extrabold">Admin</h1>
      {loadErr && <p className="rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{loadErr}</p>}

      <section className="card p-5" data-testid="weekly-report">
        <h2 className="text-xl font-extrabold">Weekly AI report</h2>
        {report ? (
          <>
            <p className="text-xs text-muted">
              Written by the n8n &quot;Weekly report&quot; workflow ·{" "}
              {new Date(report.period_start).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short" })} to{" "}
              {new Date(report.period_end).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" })}
            </p>
            <p className="mt-3 whitespace-pre-line text-sm">{report.summary}</p>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">No report yet. The n8n workflow writes one every Monday at 9am.</p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-5" data-testid="admin-totals">
        {[
          ["Sign-ups", String(profiles.data?.length ?? 0)],
          ["AI calls this month", String(totalCalls)],
          ["Failed AI calls", String(failedCalls)],
          ["AI cost this month (actual)", money(totalActual)],
          ["AI cost this month (commercial est.)", money(totalCost)],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <div className="text-xs font-semibold text-muted">{k}</div>
            <div className="mt-1 text-lg font-extrabold">{v}</div>
          </div>
        ))}
      </section>

      <LabMetrics sb={sb} />

      <section className="card overflow-x-auto p-5">
        <h2 className="text-xl font-extrabold">Usage per user ({month.slice(0, 7)})</h2>
        <table className="mt-3 w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b-2 border-line text-left text-muted">
              <th className="py-2">User</th>
              <th className="py-2">Plan</th>
              <th className="py-2 text-right">AI-marked this month</th>
              <th className="py-2 text-right">AI cost (commercial est.)</th>
              <th className="py-2 text-right">XP</th>
              <th className="py-2 text-right">Lessons</th>
              <th className="py-2 text-right">Last active</th>
            </tr>
          </thead>
          <tbody>
            {(profiles.data ?? []).map((p) => {
              const s = statBy.get(p.id);
              const used = useBy.get(p.id) ?? 0;
              const ai = costBy.get(p.id);
              return (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="py-2">
                    <div className="font-semibold">{p.full_name || "(no name)"}</div>
                    <div className="text-xs text-muted">{p.email}</div>
                  </td>
                  <td className="py-2 capitalize">{p.plan}</td>
                  <td className="py-2 text-right">
                    {used} / {planLimit(p.plan)}
                  </td>
                  <td className="py-2 text-right" data-testid="ai-cost">
                    {ai ? money(ai.cost) : "-"}
                    {ai && <div className="text-xs text-muted">{ai.tokens.toLocaleString()} tokens · actual {money(ai.actual)}</div>}
                  </td>
                  <td className="py-2 text-right">{s?.total_xp ?? 0}</td>
                  <td className="py-2 text-right">{s?.lessons_completed ?? 0}</td>
                  <td className="py-2 text-right">{s?.last_active_date ?? "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-extrabold">Open review queue ({reviews.data?.length ?? 0})</h2>
        <p className="text-sm text-muted">Answers marked &quot;unsure&quot;. Check them and resolve.</p>
        {(reviews.data ?? []).length === 0 ? (
          <p className="mt-3 text-muted">Nothing to review.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {(reviews.data ?? []).map((r) => {
              const sub = r.submission as unknown as {
                submitted_answer: string;
                confidence: number | null;
                evaluation_source: string;
                user_id: string;
                exercise: { slug: string; question: Bi } | null;
              } | null;
              return (
                <li key={r.id} className="rounded-xl border-2 border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase text-muted">
                        {sub?.exercise?.slug} · {sub?.evaluation_source} · {emailBy.get(sub?.user_id ?? "") ?? sub?.user_id} · {fmt(r.created_at)}
                      </p>
                      <p className="mt-1 font-semibold">{sub?.exercise?.question.en}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm">Answer: {sub?.submitted_answer}</p>
                      <p className="mt-1 text-xs text-muted">{r.reason}</p>
                    </div>
                    <form action={resolveReview} className="flex w-full max-w-xs flex-col gap-2" data-testid="review-form">
                      <input type="hidden" name="id" value={r.id} />
                      <label className="text-xs font-semibold text-muted">
                        Your verdict
                        <select name="admin_verdict" required defaultValue="" className="mt-1 w-full rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink">
                          <option value="" disabled>Choose…</option>
                          <option value="correct">Correct</option>
                          <option value="partly">Partly</option>
                          <option value="incorrect">Incorrect</option>
                          <option value="unsure">Still unclear</option>
                        </select>
                      </label>
                      <label className="text-xs font-semibold text-muted">
                        Note (optional)
                        <textarea name="admin_note" maxLength={1000} rows={2} className="mt-1 w-full rounded-lg border-2 border-line bg-white p-1.5 text-sm text-ink" />
                      </label>
                      <button className="btn btn-ghost btn-sm">Save and resolve</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card overflow-x-auto p-5">
        <h2 className="text-xl font-extrabold">Recent errors</h2>
        {(errors.data ?? []).length === 0 ? (
          <p className="mt-3 text-muted">No errors logged.</p>
        ) : (
          <table className="mt-3 w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b-2 border-line text-left text-muted">
                <th className="py-2">When</th>
                <th className="py-2">Source</th>
                <th className="py-2">Message</th>
              </tr>
            </thead>
            <tbody>
              {(errors.data ?? []).map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap py-2 pr-3">{fmt(e.created_at)}</td>
                  <td className="py-2 pr-3">{e.source}</td>
                  <td className="py-2">{e.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
