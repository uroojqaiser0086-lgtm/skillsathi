// The app runs against Supabase when its public URL and anon key are set.
// Without them it runs in demo mode: data is kept in this browser only.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseMode = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
