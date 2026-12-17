import "server-only";
// Tables of ideas (the content calendar, launch week, budget reasons, milestones) pass the automatic
// rules when they have enough words and variety. This second look, by the same AI marker as written
// answers, checks every row for meaning: is it a real, specific idea that fits THIS business? Weak rows
// lower the score, and a table that is mostly weak can't pass. It runs only when the rules already say
// "pass", is free for the learner (not taken from their monthly AI answers), and if the AI can't be
// reached the rules' score stands, with a note.
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Bi } from "@/lib/types";
import type { ActGrade, ActInstance, Activity, Answers, Item } from "@/lib/activity/types";
import { applyIdeaReview, ideaRows } from "@/lib/activity/ideas";
import { releaseAi, reserveAi } from "./aiGuard";
import { askMarker, writtenMarkerConfigured } from "./writtenMarker";

export type Reviewed = { ok: true; grade: ActGrade } | { ok: false; message: Bi; status: number };

export async function reviewIdeas(admin: SupabaseClient, userId: string, act: Activity, inst: ActInstance, answers: Answers, g: ActGrade): Promise<Reviewed> {
  if (!g.passed || !writtenMarkerConfigured()) return { ok: true, grade: g };
  let grade = g;
  for (const it of inst.items) {
    if (it.k !== "grid" || !grade.passed) continue;
    const rows = ideaRows(it, answers[it.id]);
    if (!rows.length) continue;
    const requestId = randomUUID();
    const res = await reserveAi(admin, { requestId, userId, feature: "marking", monthlyLimit: null });
    if (!res.ok && res.code === "rate_limited") return { ok: false, message: res.message, status: res.status };
    if (!res.ok) {
      grade = applyIdeaReview(act, grade, it.id, rows, null);
      continue;
    }
    const call = await askMarker({
      question: question(inst, it),
      model: 'Good rows are concrete and fit the business, for example "Reel: how we pack a fragile order in 30 seconds" or "Customer Ayesha shows her order after two weeks". Weak rows are vague ("post something nice", "make a good post today", "talk about our brand"), random, the same idea reworded, or have nothing to do with the business.',
      points: rows.map((r) => ({ id: `r${r.row + 1}`, label: `Row ${r.row + 1} is a concrete, specific and sensible entry that fits ${inst.business || "this client"} (not vague, random, off-topic or a repeat of another row)` })),
      answer: rows.map((r) => `Row ${r.row + 1}: ${r.text}`).join("\n"),
    });
    // given back on purpose: this check never uses up the learner's monthly AI answers
    await releaseAi(admin, requestId, call.ok ? "idea_check_free" : "idea_check_failed");
    if (!call.ok) await admin.from("error_log").insert({ source: "idea-marker", message: call.error.slice(0, 500), user_id: userId, details: { activity: act.id, item: it.id, latency_ms: call.latencyMs } });
    grade = applyIdeaReview(act, grade, it.id, rows, call.ok ? new Set(call.met) : null);
  }
  return { ok: true, grade };
}

function question(inst: ActInstance, it: Item): string {
  return [
    `A marketing and freelancing student filled in a table. Task: ${it.q.en}`,
    `Situation: ${inst.brief.en}`,
    "Judge each row on its own. Be fair to beginners: simple English, spelling mistakes and Roman Urdu are fine, and a short but concrete idea is met. A row is NOT met when its idea or reason is vague, could be about any business, makes no sense, doesn't match what this business sells or does, or repeats another row.",
  ].join("\n").slice(0, 1200);
}
