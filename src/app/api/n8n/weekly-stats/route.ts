// Called every Monday by the n8n "SkillSathi - Weekly report" workflow (Schedule trigger).
// Returns last week's numbers for the AI to summarise. Protected by the shared X-Api-Key.
import { NextResponse } from "next/server";
import { isFromN8n } from "@/lib/server/n8nAuth";
import { createAdminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isFromN8n(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = createAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });

  const days = Math.min(31, Math.max(1, Number(new URL(req.url).searchParams.get("days") ?? 7)));
  const end = new Date();
  const start = new Date(end.getTime() - days * 86_400_000);
  const since = start.toISOString();

  const [signups, subs, logs, errors, exercises, profiles] = await Promise.all([
    sb.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since),
    sb.from("exercise_submissions").select("user_id, exercise_id, verdict, score, xp_awarded, evaluation_source").gte("created_at", since).limit(20000),
    sb.from("ai_evaluation_logs").select("status, estimated_cost, latency_ms").gte("created_at", since).limit(20000),
    sb.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", since),
    sb.from("exercises").select("id, slug, question"),
    sb.from("profiles").select("id, full_name"),
  ]);
  const failed = [signups, subs, logs, errors, exercises, profiles].find((r) => r.error);
  if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 });

  const s = subs.data ?? [];
  const l = logs.data ?? [];
  const exById = new Map((exercises.data ?? []).map((e) => [e.id, e]));
  const nameById = new Map((profiles.data ?? []).map((p) => [p.id, (p.full_name || "Learner").split(" ")[0]]));

  const missCount = new Map<string, number>();
  const xpBy = new Map<string, number>();
  for (const x of s) {
    if (x.verdict === "incorrect" || x.verdict === "partly") missCount.set(x.exercise_id, (missCount.get(x.exercise_id) ?? 0) + 1);
    xpBy.set(x.user_id, (xpBy.get(x.user_id) ?? 0) + (x.xp_awarded ?? 0));
  }
  const verdicts = { correct: 0, partly: 0, incorrect: 0, unsure: 0 } as Record<string, number>;
  s.forEach((x) => (verdicts[x.verdict] = (verdicts[x.verdict] ?? 0) + 1));
  const scored = s.filter((x) => x.score != null);
  const ok = l.filter((x) => x.status === "success");

  return NextResponse.json({
    period: { start: since, end: end.toISOString(), days },
    newSignups: signups.count ?? 0,
    activeLearners: new Set(s.map((x) => x.user_id)).size,
    answers: s.length,
    averageScore: scored.length ? Math.round(scored.reduce((a, x) => a + (x.score ?? 0), 0) / scored.length) : null,
    verdicts,
    ai: {
      calls: l.length,
      failed: l.length - ok.length,
      costUsd: Math.round(l.reduce((a, x) => a + Number(x.estimated_cost ?? 0), 0) * 1e4) / 1e4,
      avgLatencyMs: ok.length ? Math.round(ok.reduce((a, x) => a + (x.latency_ms ?? 0), 0) / ok.length) : null,
    },
    errorsLogged: errors.count ?? 0,
    topLearners: [...xpBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, xp]) => ({ name: nameById.get(id) ?? "Learner", xp })),
    mostMissed: [...missCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => {
      const e = exById.get(id);
      return { exercise: e?.slug ?? id, question: (e?.question as { en?: string } | undefined)?.en ?? "", misses: n };
    }),
  });
}
