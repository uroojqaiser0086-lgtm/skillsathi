import "server-only";
// "You've been given admin access" email. Built here on the server and handed to the SkillSathi
// email workflow in n8n (N8N_EMAIL_URL, same X-Api-Key header as the other workflows), which sends
// it through SkillSathi's own SMTP account. Links use the site URL of the deployment that sends it,
// so staging emails point to staging and production emails to the live site.
import { headers } from "next/headers";

export type EmailStatus = "sent" | "failed" | "not_configured";

/** The public address of this deployment: NEXT_PUBLIC_SITE_URL, then Vercel's own URLs, then the request host. */
export async function siteUrl(): Promise<string> {
  const clean = (u: string) => (u.startsWith("http") ? u : `https://${u}`).replace(/\/+$/, "");
  if (process.env.NEXT_PUBLIC_SITE_URL) return clean(process.env.NEXT_PUBLIC_SITE_URL);
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) return clean(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (process.env.VERCEL_BRANCH_URL) return clean(process.env.VERCEL_BRANCH_URL);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// The prototype Sathi (small "mark" version), inline so it shows without loading images.
const SATHI = `<svg width="56" height="52" viewBox="0 0 120 112" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sathi"><path d="M60 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#E8AE2E"/><path d="M60 22c26 0 42 18 42 44 0 28-18 44-42 44S18 94 18 66c0-26 16-44 42-44z" fill="#13897C"/><path d="M60 104c18 0 34-12 38-30-4 22-20 34-38 34s-34-12-38-34c4 18 20 30 38 30z" fill="#0E5C55" opacity=".6"/><ellipse cx="60" cy="66" rx="31" ry="27" fill="#F7F3EA"/><ellipse cx="48" cy="62" rx="5" ry="6.5" fill="#0F1A1B"/><ellipse cx="72" cy="62" rx="5" ry="6.5" fill="#0F1A1B"/><circle cx="50" cy="59.5" r="1.7" fill="#fff"/><circle cx="74" cy="59.5" r="1.7" fill="#fff"/><ellipse cx="39" cy="73" rx="5" ry="3" fill="#F3A58F" opacity=".7"/><ellipse cx="81" cy="73" rx="5" ry="3" fill="#F3A58F" opacity=".7"/><path d="M52 74q8 7 16 0" fill="none" stroke="#0F1A1B" stroke-width="3.2" stroke-linecap="round"/></svg>`;

export function adminAccessEmail(o: { to: string; name: string | null; granter: string; existing: boolean; site: string }) {
  const hi = o.name?.trim() || "there";
  const url = o.existing ? `${o.site}/admin` : `${o.site}/signup?email=${encodeURIComponent(o.to)}`;
  const subject = "You've been given admin access to SkillSathi";
  const lead = `${o.granter} has given you admin access to SkillSathi. As an admin you can manage courses, users and settings, and see student progress.`;
  const invite = "Sign up with this email to activate your admin access.";
  const footer = "If you weren't expecting this, you can ignore this email.";
  const text = [`Hi ${hi},`, "", lead, ...(o.existing ? [] : ["", invite]), "", `Open SkillSathi: ${url}`, "", footer].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#FFF3D2;font-family:Figtree,Segoe UI,Arial,sans-serif;color:#14201F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(170deg,#FFF8E2,#FFEDB8);padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #ECDFC0;border-radius:18px">
<tr><td style="padding:24px 28px 8px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:middle">${SATHI}</td><td style="vertical-align:middle;padding-left:8px;font-size:22px;font-weight:800">Skill<span style="color:#0F7E72">Sathi</span></td></tr></table></td></tr>
<tr><td style="padding:8px 28px 0;font-size:16px;line-height:1.55">
<p style="margin:0 0 12px">Hi ${esc(hi)},</p>
<p style="margin:0 0 12px">${esc(lead)}</p>
${o.existing ? "" : `<p style="margin:0 0 12px;font-weight:700">${esc(invite)}</p>`}
</td></tr>
<tr><td style="padding:8px 28px 24px"><a href="${esc(url)}" style="display:inline-block;background:#13897C;color:#FFFFFF;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Open SkillSathi</a>
<p style="margin:12px 0 0;font-size:12px;color:#5C6662">Or paste this link: ${esc(url)}</p></td></tr>
<tr><td style="padding:14px 28px;border-top:1px solid #ECDFC0;font-size:12px;color:#5C6662">${esc(footer)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text, url };
}

/** Hand the email to n8n. Never throws: the caller grants access whatever happens here. */
export async function sendEmail(msg: { to: string; subject: string; html: string; text: string }): Promise<EmailStatus> {
  const url = process.env.N8N_EMAIL_URL;
  const key = process.env.N8N_API_KEY;
  if (!url || !key) return "not_configured";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify(msg),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!r.ok) return "failed";
    const j = (await r.json().catch(() => null)) as { ok?: boolean } | null;
    return j && j.ok === false ? "failed" : "sent";
  } catch {
    return "failed";
  }
}
