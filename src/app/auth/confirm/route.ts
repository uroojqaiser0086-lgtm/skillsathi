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
  const nextRaw = url.searchParams.get("next") ?? (type === "recovery" ? "/reset-password?mode=link" : "/dashboard");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";
  if (tokenHash && type && TYPES.includes(type)) {
    const sb = await createServerSupabase();
    const { error } = await sb.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  if (type === "recovery") return NextResponse.redirect(new URL("/reset-password?error=link", url.origin));
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("The link is invalid or expired. Please try again."), url.origin));
}
