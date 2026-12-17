// POST /api/sathi/ask  { question, history, lang, requestId }
// Ask Sathi, the global learning companion (home page and the nav). Knows the learner's selected
// courses, confidence and progress (their own data only) and the real lesson catalogue, so it can
// recommend actual lessons and practice pages. Uses the existing n8n + AI usage safeguards.
import { randomUUID } from "node:crypto";
import { getSetting } from "@/lib/server/settings";
import { tutorLimit, type PlanId, effectivePlan } from "@/config/plans";
import { AI_MODEL_NAME } from "@/config/ai";
import { costOf } from "@/lib/server/aiCost";
import { isUuid, releaseAi, reserveAi } from "@/lib/server/aiGuard";
import { askSathiConfigured, callAskSathi } from "@/lib/server/mentor";
import { context, json, MSG, readBody } from "@/lib/server/freelance";
import { catalogText, resolveTokens } from "@/lib/sathi/catalog";
import { courseContext, skillFromPath, taskFromPath } from "@/lib/sathi/scope";
import { allLessons } from "@content/learn";
import { getLearnCatalog } from "@/lib/server/learnCatalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_Q = 600;
const OFFLINE = { en: "Sathi is offline right now. Lessons, labs and hints still work without AI.", ur: "Sathi abhi offline hai. Lessons, labs aur hints AI ke baghair bhi chalte hain." };

export async function POST(req: Request) {
  const b = await readBody(req, 20_000);
  if (!b.ok) return b.res;
  const body = b.body;
  const question = (typeof body.question === "string" ? body.question : "").trim().slice(0, MAX_Q + 1);
  if (!question || question.length > MAX_Q) return json({ ok: false, code: "bad_request", message: { en: `Ask something under ${MAX_Q} characters.`, ur: `${MAX_Q} characters se chhota sawal.` } }, 400);
  const requestId = isUuid(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
  const lang = body.lang === "ur" ? "ur" : "en";
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo || !askSathiConfigured()) return json({ ok: false, code: "offline", message: OFFLINE }, 503);
  const { admin, userId } = ctx;
  if (!(await getSetting(admin, "ask_sathi_enabled", true))) return json({ ok: false, code: "offline", message: OFFLINE }, 503);

  const [{ data: prof }, { data: courses }, { data: attempts }] = await Promise.all([
    admin.from("profiles").select("plan, is_admin, full_name, preferred_language, learning_goals").eq("id", userId).single(),
    admin.from("user_courses").select("course_slug, confidence, active").eq("user_id", userId),
    admin.from("practice_attempts").select("lab, exercise_id, passed").eq("user_id", userId).limit(3000),
  ]);
  const limit = tutorLimit(effectivePlan(prof));
  const res = await reserveAi(admin, { requestId, userId, feature: "tutor", monthlyLimit: limit });
  if (!res.ok) return json({ ok: false, code: res.code, message: res.code === "limit_reached" ? { en: `You've used all ${limit} Sathi questions this month. Lessons and labs still work.`, ur: `Is mahine ke saare ${limit} Sathi sawal use ho gaye. Lessons aur labs chalte rahenge.` } : res.message }, res.status);
  if (res.repeated) return json({ ok: false, code: "duplicate", message: { en: "Already answering.", ur: "Jawab aa raha hai." } }, 409);

  const active = (courses ?? []).filter((x) => x.active);
  const passed = new Set((attempts ?? []).filter((a) => a.passed).map((a) => a.exercise_id));
  const cat = await getLearnCatalog(false);
  const lessons = allLessons(cat);
  const perCourse = active.map((x) => {
    const mine = lessons.filter((l) => l.course === x.course_slug);
    const done = mine.filter((l) => passed.has(l.lesson.id)).length;
    const next = mine.find((l) => !passed.has(l.lesson.id));
    return `- ${x.course_slug}: confidence ${x.confidence}; Learn lessons ${done}/${mine.length}${next ? `; next lesson ${next.lesson.id}` : ""}`;
  });
  const labs = ["excel", "canva", "marketing", "freelance", "cross"].map((l) => `${l}: ${(attempts ?? []).filter((a) => a.lab === l && a.passed).length} passed`).join(", ");
  const history = (Array.isArray(body.history) ? body.history : [])
    .slice(-8)
    .map((m: unknown) => (m && typeof m === "object" ? `${(m as { role?: string }).role === "sathi" ? "Sathi" : "Learner"}: ${String((m as { text?: string }).text ?? "").slice(0, 500)}` : ""))
    .filter(Boolean)
    .join("\n");
  // The course or lab open behind the chat. The learner's saved goals are background only, so Sathi
  // doesn't bring up freelancing in the social media lab.
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : "";
  const skill = skillFromPath(path);
  const goals = (prof?.learning_goals ?? []).join(", ") || "not set";
  const contextText = [
    skill ? courseContext(skill, taskFromPath(path)) : "CURRENT PAGE: a general page (no single course open). Use the learner's selected courses.",
    `LEARNER: first name ${String(prof?.full_name ?? "").split(" ")[0] || "learner"}; saved goals (${skill ? "background only, do not mention" : "from sign-up"}): ${goals}.`,
    `SELECTED COURSES (self-reported confidence, not mastery):\n${perCourse.join("\n") || "- none selected yet"}`,
    `PRACTICAL LABS: ${labs}.`,
    catalogText(active.length ? active.map((x) => x.course_slug) : undefined, cat),
  ].join("\n\n");

  const call = await callAskSathi({ question, lang, mode: "chat", context: contextText, history });
  if (!call.ok) {
    await releaseAi(admin, requestId, `ask_${call.kind}`);
    await admin.from("error_log").insert({ source: "ask-sathi", message: call.error, user_id: userId, details: { kind: call.kind, latency_ms: call.latencyMs, request_id: requestId } });
    await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: call.kind === "timeout" ? "timeout" : call.kind === "invalid_response" ? "invalid_response" : "error", error: call.error, latency_ms: call.latencyMs });
    return json({ ok: false, code: "failed", message: { en: "Sathi couldn't answer. Please try again.", ur: "Sathi jawab nahi de saka. Dobara koshish karein." } }, 502);
  }
  await admin.rpc("commit_ai_call", { p_request_id: requestId, p_submission_id: null });
  const inputTokens = Math.round((call.meta.inputChars ?? contextText.length + question.length + 2000) / 4);
  const outputTokens = Math.round((call.meta.outputChars ?? call.reply.length) / 4);
  const cost = costOf(inputTokens, outputTokens);
  await admin.from("ai_evaluation_logs").insert({ user_id: userId, feature: "tutor", reservation_id: requestId, status: "success", model: AI_MODEL_NAME, tokens: inputTokens + outputTokens, input_tokens: inputTokens, output_tokens: outputTokens, tokens_estimated: true, estimated_cost: cost.commercialCost, actual_cost: cost.actualCost, commercial_cost_est: cost.commercialCost, latency_ms: call.latencyMs, prompt_version: call.meta.promptVersion, n8n_execution_id: call.meta.executionId });
  const { text, links } = resolveTokens(call.reply, cat, lang);
  return json({ ok: true, reply: text, links });
}
