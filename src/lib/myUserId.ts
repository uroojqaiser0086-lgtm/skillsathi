// The signed-in learner's id, for filtering browser reads to their own rows.
// Row-level security also lets admins read every learner's rows (for the admin console), so a
// read without this filter would mix other people's data into an admin's own pages.
import { browserSupabase } from "@/lib/supabase/client";

export async function myUserId(): Promise<string> {
  const sb = browserSupabase();
  const { data } = await sb.auth.getSession();
  const id = data.session?.user.id ?? (await sb.auth.getUser()).data.user?.id;
  if (!id) throw new Error("Please log in again.");
  return id;
}
