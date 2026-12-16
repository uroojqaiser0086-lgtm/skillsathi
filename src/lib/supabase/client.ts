"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/mode";

let client: SupabaseClient | null = null;

/** Browser client. Uses the anon key and the user's session cookie, so RLS applies. */
export function browserSupabase(): SupabaseClient {
  if (!client) {
    client = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    cacheGetUser(client);
  }
  return client;
}

/**
 * Speed: many services ask auth.getUser() at the same moment on page load, and each call is a
 * round trip to Supabase Auth. Share one answer: concurrent calls wait for the same request, and the
 * result is reused for 60 s. Any sign-in, sign-out, token refresh or user update clears it at once.
 * (Server routes still verify the user themselves on every request.)
 */
function cacheGetUser(c: SupabaseClient) {
  const real = c.auth.getUser.bind(c.auth);
  let hit: { at: number; p: ReturnType<typeof real> } | null = null;
  c.auth.getUser = ((jwt?: string) => {
    if (jwt) return real(jwt);
    if (hit && Date.now() - hit.at < 60_000) return hit.p;
    const p = real();
    hit = { at: Date.now(), p };
    p.then((r) => {
      if (r.error && hit?.p === p) hit = null; // never keep an error
    }).catch(() => {
      if (hit?.p === p) hit = null;
    });
    return p;
  }) as typeof c.auth.getUser;
  c.auth.onAuthStateChange((event) => {
    if (event !== "INITIAL_SESSION") hit = null;
  });
}
