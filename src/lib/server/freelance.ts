import "server-only";
// Shared helpers for the Freelancing Lab routes (/api/freelance/*).
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Bi } from "@content/freelance";
import { isSupabaseMode } from "@/lib/mode";
import { getRequestUser } from "./auth";
import { createAdminSupabase } from "@/lib/supabase/server";
import { emptyProfile, sanitizeProfile, type FlProfile } from "@/lib/freelance/model";

export const MSG = {
  bad: { en: "Invalid request.", ur: "Ghalat request." },
  big: { en: "Request too large.", ur: "Request bohat bari hai." },
  login: { en: "Please log in again.", ur: "Dobara log in karein." },
  save: { en: "We couldn't save this. Please try again.", ur: "Yeh save nahi ho saka. Dobara koshish karein." },
} satisfies Record<string, Bi>;

export function json<T>(body: T, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function readBody(req: Request, max = 60_000): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; res: NextResponse }> {
  try {
    const text = await req.text();
    if (text.length > max) return { ok: false, res: json({ ok: false, code: "bad_request", message: MSG.big }, 413) };
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
    return { ok: true, body };
  } catch {
    return { ok: false, res: json({ ok: false, code: "bad_request", message: MSG.bad }, 400) };
  }
}

export type Ctx = { demo: true } | { demo: false; userId: string; admin: SupabaseClient };

/** Demo mode needs no user; Supabase mode needs a signed-in user and the service-role client. */
export async function context(req: Request): Promise<{ ok: true; ctx: Ctx } | { ok: false; res: NextResponse }> {
  if (!isSupabaseMode) return { ok: true, ctx: { demo: true } };
  const user = await getRequestUser(req);
  if (!user) return { ok: false, res: json({ ok: false, code: "unauthorized", message: MSG.login }, 401) };
  const admin = createAdminSupabase();
  if (!admin) {
    console.error("[freelance] SUPABASE_SERVICE_ROLE_KEY is not set");
    return { ok: false, res: json({ ok: false, code: "save_failed", message: MSG.save }, 500) };
  }
  return { ok: true, ctx: { demo: false, userId: user.id, admin } };
}

/** The learner's saved freelancer profile (server copy; never trusts the browser in Supabase mode). */
export async function loadProfile(ctx: Ctx, demoRaw?: unknown): Promise<FlProfile | null> {
  if (ctx.demo) return demoRaw ? sanitizeProfile(demoRaw) : null;
  const { data } = await ctx.admin.from("freelance_profiles").select("profile").eq("user_id", ctx.userId).maybeSingle();
  return data ? sanitizeProfile(data.profile) : null;
}

export async function logError(ctx: Ctx, message: string, details: Record<string, unknown> = {}) {
  if (ctx.demo) return console.error("[freelance]", message, details);
  await ctx.admin.from("error_log").insert({ source: "freelance", message: message.slice(0, 500), user_id: ctx.userId, details });
}

export { emptyProfile };
