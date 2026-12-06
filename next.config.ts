import type { NextConfig } from "next";

// Security headers (roadmap A7). The browser only talks to this site and to Supabase
// (auth + REST); n8n and the AI model are called from the server, never the browser.
// 'unsafe-inline' is needed for Next.js's inline bootstrap scripts and for chart/inline
// styles; moving to per-request nonces is a possible later hardening step.
const isDev = process.env.NODE_ENV !== "production";
// Vercel adds its review toolbar (vercel.live) to PREVIEW deployments only. Allow it there,
// using Vercel's documented sources, and keep production strict.
const isPreview = process.env.VERCEL_ENV === "preview";
const toolbar = (s: string) => (isPreview ? ` ${s}` : "");
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabase.replace(/^http/, "ws");

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${toolbar("https://vercel.live")}`,
  `style-src 'self' 'unsafe-inline'${toolbar("https://vercel.live")}`,
  `img-src 'self' data: blob:${toolbar("https://vercel.live https://vercel.com")}`,
  `font-src 'self' data:${toolbar("https://vercel.live https://assets.vercel.com")}`,
  `connect-src 'self'${supabase ? ` ${supabase} ${supabaseWs}` : ""}${toolbar("https://vercel.live wss://ws-us3.pusher.com")}`,
  ...(isPreview ? ["frame-src https://vercel.live"] : []),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
