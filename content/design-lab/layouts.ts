// Starting layouts: a well-designed post for any brand, and "flaws" that break one design rule
// each (used by the lessons, What's Wrong With This Design and Challenge A).
import type { Bi } from "../types";
import { contrast, luminance } from "@/lib/design/checks";
import { textHeight, wrapText, type El, type FontId, type Page } from "@/lib/design/model";
import { H, page, pick, shapeEl, textEl, type Brand } from "./kit";

export function tones(b: Brand) {
  const sorted = [...b.colours].sort((x, y) => luminance(x) - luminance(y));
  const dark = sorted[0];
  const light = sorted[sorted.length - 1];
  const accent = sorted.length > 2 ? sorted[1] : dark;
  const text = contrast(dark, light) >= 7 ? dark : "#1f2937";
  return { dark, light, accent, text };
}

/** The offer a design must show, in full: "Laptops from Rs 1,45,000", "Early bird: Rs 5,000 off". Never cut. */
export const offerKey = (o: string) => o.trim();

/** A clean, rule-following Instagram post for a brand (1080×1080). */
export function goodPost(b: Brand, offer = b.offers[0]): Page {
  const t = tones(b);
  const [hf, bf] = b.fonts as [FontId, FontId];
  const els: El[] = [
    shapeEl("ellipse", { id: "deco", name: "Decoration", x: 760, y: -120, w: 440, h: 440, fill: t.accent, opacity: 0.9 }),
    { id: "logo", type: "graphic", name: "Icon", graphic: b.graphic, x: 80, y: 80, w: 100, h: 100, rot: 0, opacity: 1, fill: t.dark },
    textEl({ id: "name", name: "Business name", text: b.name, x: 80, y: 205, w: 700, h: 60, size: 44, weight: 600, font: bf, color: t.text }),
    textEl({ id: "headline", name: "Headline", text: offer, x: 80, y: 300, w: 880, h: 210, size: 92, weight: 800, font: hf, color: t.text, lineH: 1.05 }),
    textEl({ id: "sub", name: "Tagline", text: b.tagline, x: 80, y: 560, w: 820, h: 56, size: 42, weight: 400, font: bf, color: t.text }),
    shapeEl("rect", { id: "btn", name: "Button", x: 80, y: 740, w: 460, h: 110, radius: 55, fill: t.dark }),
    textEl({ id: "cta", name: "Call to action", text: "Order on WhatsApp", x: 80, y: 768, w: 460, h: 56, size: 42, weight: 600, font: bf, color: t.light, align: "center" }),
    textEl({ id: "details", name: "Details", text: `Call ${b.phone} · ${b.handle}`, x: 80, y: 920, w: 920, h: 46, size: 36, weight: 400, font: bf, color: t.text }),
  ];
  // fit the headline in three lines, then stack the rest under it
  const hl = els.find((e) => e.id === "headline")!;
  while (wrapText(hl).length > 3 && (hl.size ?? 0) > 60) hl.size = (hl.size ?? 92) - 6;
  hl.h = Math.ceil(textHeight(hl));
  const sub = els.find((e) => e.id === "sub")!;
  sub.y = hl.y + hl.h + 30;
  const btn = els.find((e) => e.id === "btn")!;
  btn.y = Math.max(740, sub.y + 100);
  els.find((e) => e.id === "cta")!.y = btn.y + 28;
  return page("ig-post", t.light, els, "Instagram post");
}

export type FlawId = "contrast" | "small" | "edge" | "misalign" | "fonts" | "colours" | "overlap" | "hierarchy";
export const FLAWS: Record<FlawId, { label: Bi; apply: (p: Page, r: () => number) => void }> = {
  contrast: { label: H("Text that's hard to read against its background", "Aisa text jo background ke muqablay parhna mushkil hai"), apply: (p) => { const btn = p.els.find((e) => e.id === "btn")!; set(p, "cta", { color: mixTo(btn.fill, 0.25) }); set(p, "sub", { color: mixTo(p.bg, 0.22) }); } },
  small: { label: H("Text too small to read on a phone", "Phone par parhne ke liye bohat chhota text"), apply: (p) => set(p, "details", { size: 15 }) },
  edge: { label: H("Text running off the edge", "Kinare se bahar jata text"), apply: (p) => set(p, "headline", { x: 300 }) },
  misalign: { label: H("Things that don't line up", "Cheezein jo line mein nahi"), apply: (p) => { set(p, "sub", { x: 171 }); set(p, "name", { x: 127 }); } },
  fonts: { label: H("Too many different fonts", "Bohat se mukhtalif fonts"), apply: (p) => { set(p, "name", { font: "lobster" }); set(p, "sub", { font: "mono" }); set(p, "details", { font: "georgia" }); set(p, "headline", { font: "impact" }); } },
  colours: { label: H("Too many colours", "Bohat se rang"), apply: (p, r) => { const cs = ["#ef4444", "#3b82f6", "#a855f7", "#14b8a6", "#f97316", "#84cc16"]; set(p, "deco", { fill: pick(r, cs) }); set(p, "logo", { fill: "#3b82f6" }); p.els.splice(1, 0, shapeEl("rect", { id: "stripe", x: 0, y: 1010, w: 1080, h: 70, fill: "#a855f7" }), shapeEl("triangle", { id: "tri", x: 900, y: 600, w: 120, h: 120, fill: "#14b8a6" }), shapeEl("ellipse", { id: "dot", x: 960, y: 860, w: 70, h: 70, fill: "#f97316" })); } },
  overlap: { label: H("Text overlapping other text", "Text jo doosre text par chadha hai"), apply: (p) => { const h = p.els.find((e) => e.id === "headline")!; set(p, "sub", { y: h.y + Math.max(20, h.h * 0.4) }); } },
  hierarchy: { label: H("No clear headline", "Koi wazeh headline nahi"), apply: (p) => { set(p, "headline", { size: 46, weight: 400 }); set(p, "name", { size: 46, weight: 600 }); set(p, "sub", { size: 44 }); } },
};

function set(p: Page, id: string, patch: Partial<El>) {
  const e = p.els.find((x) => x.id === id);
  if (e) Object.assign(e, patch);
}
function mixTo(hex: string, amount: number) {
  // a colour close to `hex` (low contrast against it)
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const l = luminance(hex) > 0.5;
  const m = ch.map((v) => Math.round(l ? v - (v * amount) : v + (255 - v) * amount));
  return "#" + m.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
}

export function flawed(b: Brand, flaws: FlawId[], r: () => number, offer?: string): Page {
  const p = goodPost(b, offer);
  for (const f of flaws) FLAWS[f].apply(p, r);
  return p;
}

/** Picks k different flaws. */
export function someFlaws(r: () => number, k: number, from: FlawId[] = Object.keys(FLAWS) as FlawId[]): FlawId[] {
  const pool = [...from];
  const out: FlawId[] = [];
  while (out.length < k && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
