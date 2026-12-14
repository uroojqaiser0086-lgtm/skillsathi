// Email confirmation link lands here (Supabase PKCE flow), then sends the user on.
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextRaw = url.searchParams.get("next") ?? "/dashboard";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";
  if (code) {
    const sb = await createServerSupabase();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  // A failed password-reset link goes back to the reset page with a clear message and a way to
  // ask for a new email (most often: link expired, already used, or opened in another browser).
  if (next.startsWith("/reset-password")) return NextResponse.redirect(new URL("/reset-password?error=link", url.origin));
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("The confirmation link is invalid or expired. Please log in or sign up again."), url.origin));
}
