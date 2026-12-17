// POST /api/progress/recheck: looks again at the signed-in learner's own old passes and takes the pass
// away from random letters that got through before the check existed. The browser calls it once; calling
// it again changes nothing. XP stays. A capstone certificate earned only with nonsense is withdrawn and
// comes back when the capstone is really passed.
import { context, json } from "@/lib/server/freelance";
import { recheck, type OldPass } from "@/lib/progress/recheck";
import { isGibberish } from "@/lib/quality/gibberish";
import { QUALITY_MSG } from "@/lib/quality/text";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = OldPass & { id: string };

export async function POST(req: Request) {
  const c = await context(req);
  if (!c.ok) return c.res;
  if (c.ctx.demo) return json({ ok: true, changed: 0 });
  const { admin, userId } = c.ctx;
  const cols = "id, lab, exercise_id, variant, percent, result, insight";
  const mine = () => admin.from("practice_attempts");
  const [a, b, s] = await Promise.all([
    mine().select(`${cols}, work`).eq("user_id", userId).eq("passed", true).in("lab", ["marketing", "freelance", "cross", "canva"]).limit(1000),
    // workbooks are big and not needed: only the written insight can be nonsense
    mine().select(cols).eq("user_id", userId).eq("passed", true).eq("lab", "excel").not("insight", "is", null).limit(1000),
    admin.from("exercise_submissions").select("id, submitted_answer, feedback, exercise:exercises!inner(check_type)").eq("user_id", userId).in("verdict", ["correct", "partly"]).eq("exercise.check_type", "rubric").limit(2000),
  ]);
  if (a.error || b.error || s.error) {
    console.error("[recheck] load failed", a.error?.message ?? b.error?.message ?? s.error?.message);
    return json({ ok: false, changed: 0 }, 500);
  }
  let changed = 0;
  const lost = new Map<string, Row>();
  for (const row of [...(a.data ?? []), ...(b.data ?? [])] as unknown as Row[]) {
    const r = recheck(row, userId);
    if (!r) continue;
    const { error } = await mine().update({ passed: false, percent: r.percent, result: r.result }).eq("id", row.id).eq("user_id", userId).eq("passed", true);
    if (error) console.error("[recheck] update failed", error.message);
    else {
      changed++;
      lost.set(`${row.lab}:${row.exercise_id}`, row);
    }
  }
  for (const row of lost.values()) {
    const { count } = await mine().select("id", { count: "exact", head: true }).eq("user_id", userId).eq("lab", row.lab).eq("exercise_id", row.exercise_id).eq("passed", true);
    if (count === 0) await admin.from("lab_certificates").delete().eq("user_id", userId).eq("lab", row.lab).eq("exercise_id", row.exercise_id);
  }
  for (const x of (s.data ?? []) as unknown as { id: string; submitted_answer: string; feedback: Record<string, unknown> | null }[]) {
    if (!x.submitted_answer?.trim() || !isGibberish(x.submitted_answer)) continue;
    const { error } = await admin.from("exercise_submissions").update({ verdict: "incorrect", score: 0, feedback: { ...(x.feedback ?? {}), shown: [QUALITY_MSG.gibberish], fix: [], follow: null } }).eq("id", x.id).eq("user_id", userId);
    if (!error) changed++;
  }
  return json({ ok: true, changed });
}
