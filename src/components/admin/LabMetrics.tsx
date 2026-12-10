// Admin: genuine practical-lab metrics read from the database (no estimates). Server component.
import type { SupabaseClient } from "@supabase/supabase-js";
import { CATALOG, LAB_META, type Lab } from "@/lib/portfolio/catalog";

export async function LabMetrics({ sb }: { sb: SupabaseClient }) {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [att, con, saf, pf] = await Promise.all([
    sb.from("practice_attempts").select("user_id, lab, exercise_id, percent, passed").gte("created_at", since).limit(20000),
    sb.from("freelance_contracts").select("stage, rating, earnings_usd").limit(5000),
    sb.from("freelance_safety").select("action, correct").limit(5000),
    sb.from("portfolios").select("is_public").limit(5000),
  ]);
  const err = [att, con, saf, pf].find((r) => r.error)?.error?.message;
  const rows = att.data ?? [];
  const labs = ["excel", "canva", "marketing", "freelance", "cross"] as Lab[];
  const per = labs.map((lab) => {
    const r = rows.filter((x) => x.lab === lab);
    const learners = new Set(r.map((x) => x.user_id)).size;
    const pass = r.length ? Math.round((r.filter((x) => x.passed).length / r.length) * 100) : 0;
    const avg = r.length ? Math.round(r.reduce((a, x) => a + x.percent, 0) / r.length) : 0;
    const capIds = CATALOG.filter((c) => c.lab === lab && c.kind === "capstone").map((c) => c.id);
    const caps = new Set(r.filter((x) => capIds.includes(x.exercise_id) && x.passed).map((x) => x.user_id)).size;
    return { lab, attempts: r.length, learners, pass, avg, caps };
  });
  const byEx = new Map<string, { n: number; pass: number; sum: number }>();
  for (const x of rows) {
    const c = byEx.get(x.exercise_id) ?? { n: 0, pass: 0, sum: 0 };
    byEx.set(x.exercise_id, { n: c.n + 1, pass: c.pass + (x.passed ? 1 : 0), sum: c.sum + x.percent });
  }
  const hardest = [...byEx.entries()].filter(([, v]) => v.n >= 3).map(([id, v]) => ({ id, n: v.n, pass: Math.round((v.pass / v.n) * 100), avg: Math.round(v.sum / v.n) })).sort((a, b) => a.pass - b.pass).slice(0, 8);
  const contracts = con.data ?? [];
  const done = contracts.filter((c) => c.stage === "completed");
  const avgRating = done.length ? (done.reduce((a, c) => a + Number(c.rating ?? 0), 0) / done.length).toFixed(2) : "-";
  const declined = contracts.filter((c) => c.stage === "declined").length;
  const s = saf.data ?? [];
  const reported = s.filter((x) => x.action === "reported" && x.correct).length;
  const falseAlarms = s.filter((x) => x.action === "reported" && !x.correct).length;
  const applied = s.filter((x) => x.action === "applied").length;
  const pubs = (pf.data ?? []).filter((x) => x.is_public).length;
  return (
    <section className="card overflow-x-auto p-5" data-testid="admin-labs">
      <h2 className="text-xl font-extrabold">Practical labs (last 30 days)</h2>
      {err && <p className="mt-2 rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{err} (run the staging migration 20261211000002 if a table is missing)</p>}
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-muted"><tr><th>Lab</th><th>Attempts</th><th>Learners</th><th>Pass rate</th><th>Avg score</th><th>Capstone passes</th></tr></thead>
        <tbody>
          {per.map((r) => (
            <tr key={r.lab} className="border-t border-line"><td className="py-1.5 font-semibold">{LAB_META[r.lab].label.en}</td><td>{r.attempts}</td><td>{r.learners}</td><td>{r.pass}%</td><td>{r.avg}%</td><td>{r.caps}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          ["Contracts started", String(contracts.length)],
          ["Completed / not hired", `${done.length} / ${declined}`],
          ["Avg client rating", avgRating],
          ["Public portfolios", String(pubs)],
          ["Scams reported", String(reported)],
          ["Scams applied to", String(applied)],
          ["False alarms", String(falseAlarms)],
          ["Weekly challenge attempts", String(rows.filter((x) => x.exercise_id.startsWith("wk-")).length)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line p-3"><div className="text-xs font-semibold text-muted">{k}</div><div className="mt-1 text-lg font-extrabold">{v}</div></div>
        ))}
      </div>
      <h3 className="mt-5 font-bold">Hardest exercises (3+ attempts, lowest pass rate)</h3>
      {hardest.length === 0 ? <p className="text-sm text-muted">Not enough attempts yet.</p> : (
        <table className="mt-2 w-full text-sm">
          <thead className="text-left text-muted"><tr><th>Exercise</th><th>Attempts</th><th>Pass rate</th><th>Avg</th></tr></thead>
          <tbody>
            {hardest.map((h) => (
              <tr key={h.id} className="border-t border-line"><td className="py-1.5">{CATALOG.find((c) => c.id === h.id)?.title.en ?? h.id}</td><td>{h.n}</td><td>{h.pass}%</td><td>{h.avg}%</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
