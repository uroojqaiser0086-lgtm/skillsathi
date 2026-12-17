// Email links that carry a token_hash (Supabase email templates using {{ .TokenHash }}).
// Unlike the PKCE ?code= link, this works even when the email is opened on another device.
// Used for password recovery (type=recovery) and sign-up confirmation (type=signup/email).
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["recovery", "signup", "email", "email_change", "invite", "magiclink"];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextRaw = url.searchParams.get("next") ?? (type === "recovery" ? "/reset-password?mode=link" : "/onboarding");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";
  if (tokenHash && type && TYPES.includes(type)) {
    const sb = await createServerSupabase();
    const { error } = await sb.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" ? next : withVerified(next), url.origin));
  }
  if (type === "recovery") return NextResponse.redirect(new URL("/reset-password?error=link", url.origin));
  // expired, already used or broken sign-up link: the login page explains and offers a new email
  return NextResponse.redirect(new URL("/login?error=verify", url.origin));
}

/** After a sign-up confirmation, tell the next page so it can say "Email verified". */
function withVerified(next: string) {
  return next + (next.includes("?") ? "&" : "?") + "verified=1";
}
