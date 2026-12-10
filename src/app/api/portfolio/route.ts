// POST /api/portfolio  { isPublic?, headline?, bio?, slug?, hidden? }
// Saves My Portfolio settings. Private by default; a public page shows only practice results,
// achievements and certificates (never answers, emails or chats).
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, n) : undefined);
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);

export async function POST(req: Request) {
  const b = await readBody(req, 4000);
  if (!b.ok) return b.res;
  const c = await context(req);
  if (!c.ok) return c.res;
  const ctx = c.ctx;
  if (ctx.demo) return json({ ok: false, code: "demo", message: { en: "Public portfolios need a signed-in account.", ur: "Public portfolio ke liye sign in zaroori hai." } }, 400);
  const { admin, userId } = ctx;
  const { data: cur } = await admin.from("portfolios").select("*").eq("user_id", userId).maybeSingle();
  let slug = cur?.slug as string | undefined;
  const wanted = clean(b.body.slug, 40);
  if (wanted !== undefined && wanted !== slug) {
    const s = slugify(wanted);
    if (s.length < 3) return json({ ok: false, code: "bad_slug", message: { en: "Use at least 3 letters or numbers for your link.", ur: "Link ke liye kam az kam 3 huroof ya numbers." } }, 400);
    const { data: taken } = await admin.from("portfolios").select("user_id").eq("slug", s).maybeSingle();
    if (taken && taken.user_id !== userId) return json({ ok: false, code: "slug_taken", message: { en: "That link is taken. Try another.", ur: "Yeh link le liya gaya. Koi aur try karein." } }, 409);
    slug = s;
  }
  if (!slug) {
    const { data: prof } = await admin.from("profiles").select("full_name").eq("id", userId).single();
    const base = slugify(prof?.full_name || "learner") || "learner";
    slug = `${base}-${userId.slice(0, 6)}`;
  }
  const hidden = Array.isArray(b.body.hidden) ? b.body.hidden.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,60}$/.test(x)).slice(0, 100) : cur?.hidden ?? [];
  const row = {
    user_id: userId,
    slug,
    is_public: typeof b.body.isPublic === "boolean" ? b.body.isPublic : cur?.is_public ?? false,
    headline: clean(b.body.headline, 120) ?? cur?.headline ?? "",
    bio: clean(b.body.bio, 600) ?? cur?.bio ?? "",
    hidden,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await admin.from("portfolios").upsert(row, { onConflict: "user_id" }).select("*").single();
  if (error || !data) return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
  return json({ ok: true, settings: { slug: data.slug, isPublic: data.is_public, headline: data.headline, bio: data.bio, hidden: data.hidden } });
}
