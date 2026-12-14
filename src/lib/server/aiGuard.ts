import "server-only";
import { getSetting } from "./settings";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AI_BURST_PER_MINUTE, AI_GLOBAL_DAILY_CAP, AI_RESERVATION_TTL_S, type AiFeature } from "@/config/ai";
import type { Bi } from "@/lib/types";

// Shared guard for every AI feature (roadmap v2.1, corrections I2 and I3).
// 1. reserveAi()  before calling the AI: checks monthly limit, burst limit and the
//    global daily cap, counting requests still in progress, inside database locks.
// 2. On success the feature commits the reservation (record_submission does this for
//    marking). On any failure it calls releaseAi(), so the learner's quota is not used.
// 3. If the server dies in between, the reservation expires after its TTL and stops
//    counting. Usage is only added on commit, so nothing has to be refunded.
// All three steps can be repeated safely with the same request id.

export type ReserveOutcome =
  | { ok: true; reservationId: string; used: number; limit: number | null; repeated: boolean }
  | {
      ok: false;
      code: "limit_reached" | "rate_limited" | "ai_unavailable" | "duplicate" | "bad_request" | "guard_error";
      status: number;
      message: Bi;
      used?: number;
      limit?: number;
      retryAfterS?: number;
    };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export async function reserveAi(
  admin: SupabaseClient,
  opts: { requestId: string; userId: string | null; feature: AiFeature; monthlyLimit: number | null },
): Promise<ReserveOutcome> {
  // Admin switch: AI features can be paused from the admin console without a deploy.
  if (!(await getSetting(admin, "ai_enabled", true)))
    return { ok: false, code: "ai_unavailable", status: 503, message: { en: "AI features are paused by the SkillSathi team right now. Please try again later.", ur: "SkillSathi team ne AI features abhi rok diye hain. Baad mein koshish karein." } };
  const { data, error } = await admin.rpc("reserve_ai_call", {
    p_request_id: opts.requestId,
    p_user_id: opts.userId,
    p_feature: opts.feature,
    p_monthly_limit: opts.monthlyLimit,
    p_burst_per_minute: AI_BURST_PER_MINUTE,
    p_global_daily_cap: AI_GLOBAL_DAILY_CAP,
    p_ttl_seconds: AI_RESERVATION_TTL_S,
  });
  if (error || !data) {
    return {
      ok: false,
      code: "guard_error",
      status: 500,
      message: { en: "We could not check your AI allowance. Please try again.", ur: "Hum aap ki AI limit check nahi kar sake. Dobara koshish karein." },
    };
  }
  const r = data as { ok: boolean; code: string; used?: number; limit?: number; retry_after_s?: number };
  if (r.ok) return { ok: true, reservationId: opts.requestId, used: r.used ?? 0, limit: r.limit ?? opts.monthlyLimit, repeated: r.code === "already_reserved" };

  switch (r.code) {
    case "limit_reached":
      return {
        ok: false,
        code: "limit_reached",
        status: 429,
        used: r.used,
        limit: r.limit,
        message: {
          en: `You have used all ${r.limit} AI-marked answers for this month. They reset on the 1st. Upgrade to Premium for more.`,
          ur: `Aap is mahine ke saare ${r.limit} AI-marked jawab use kar chuke hain. Yeh 1 tareekh ko reset honge. Zyada ke liye Premium lein.`,
        },
      };
    case "rate_limited":
      return {
        ok: false,
        code: "rate_limited",
        status: 429,
        retryAfterS: r.retry_after_s,
        message: {
          en: `You are sending answers very quickly. Please wait ${r.retry_after_s ?? 60} seconds and try again.`,
          ur: `Aap bohat tezi se jawab bhej rahe hain. ${r.retry_after_s ?? 60} second ruk kar dobara koshish karein.`,
        },
      };
    case "global_cap":
      return {
        ok: false,
        code: "ai_unavailable",
        status: 503,
        message: {
          en: "AI marking is busy for today. Multiple choice practice still works. Please try AI questions again tomorrow.",
          ur: "Aaj AI marking masroof hai. Multiple choice practice ab bhi chal rahi hai. AI sawal kal dobara try karein.",
        },
      };
    case "already_committed":
    case "already_reserved":
      return {
        ok: false,
        code: "duplicate",
        status: 409,
        message: { en: "This answer was already sent. Check your history for the result.", ur: "Yeh jawab pehle hi bheja ja chuka hai. Nateeja history mein dekhein." },
      };
    case "already_released":
    case "already_expired":
    case "key_conflict":
      return {
        ok: false,
        code: "bad_request",
        status: 400,
        message: { en: "This request can't be repeated. Please submit your answer again.", ur: "Yeh request dobara nahi chal sakti. Apna jawab dobara bhejein." },
      };
    default:
      return { ok: false, code: "guard_error", status: 500, message: { en: "Please try again.", ur: "Dobara koshish karein." } };
  }
}

/** Gives the reservation back. Safe to call more than once; never undoes a commit. */
export async function releaseAi(admin: SupabaseClient, requestId: string, reason: string): Promise<void> {
  const { error } = await admin.rpc("release_ai_call", { p_request_id: requestId, p_reason: reason.slice(0, 200) });
  if (error) console.error("[aiGuard] release failed (reservation will expire on its own)", error.message);
}
