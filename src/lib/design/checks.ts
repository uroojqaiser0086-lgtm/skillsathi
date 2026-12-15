// Deterministic design checks: contrast, readable sizes, safe margins, alignment, hierarchy,
// font and colour discipline, overlaps, clutter and required content. Each check measures the
// design's actual geometry and colours, so results are the same on the browser and the server.
import type { Bi } from "@content/types";
import { FONTS, textHeight, wrapText, type El, type Page } from "./model";

export type DCode = "contrast" | "small_text" | "off_canvas" | "margin" | "alignment" | "hierarchy" | "fonts" | "colours" | "overlap" | "clutter" | "missing_content" | "too_much_text" | "size" | "empty" | "brand";
export type DResult = { ok: boolean; score: number; code?: DCode; msg: Bi; detail?: string; neutral?: boolean };

const bi = (en: string, ur: string): Bi => ({ en, ur });
export const ok = (msg: Bi): DResult => ({ ok: true, score: 1, msg });
export const no = (code: DCode, msg: Bi, score = 0, detail?: string): DResult => ({ ok: false, score, code, msg, detail });

// ---------------------------------------------------------------- colour
export function hexRgb(h: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lin = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export const luminance = (h: string) => {
  const [r, g, b] = hexRgb(h);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export function contrast(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Blends a colour over another with an opacity (for semi-transparent boxes behind text). */
export function blend(top: string, bottom: string, a: number) {
  const t = hexRgb(top);
  const b = hexRgb(bottom);
  const m = t.map((v, i) => Math.round(v * a + b[i] * (1 - a)));
  return "#" + m.map((v) => v.toString(16).padStart(2, "0")).join("");
}
/** Perceptual-ish distance, to group near-identical colours. */
export function colourDistance(a: string, b: string) {
  const x = hexRgb(a);
  const y = hexRgb(b);
  return Math.sqrt((x[0] - y[0]) ** 2 * 0.3 + (x[1] - y[1]) ** 2 * 0.59 + (x[2] - y[2]) ** 2 * 0.11);
}

// ---------------------------------------------------------------- geometry
export type Box = { x1: number; y1: number; x2: number; y2: number };
/** Axis-aligned bounds of an element, including rotation. Text uses its wrapped height. */
export function bounds(e: El): Box {
  const h = e.type === "text" ? Math.max(e.h, textHeight(e)) : e.h;
  if (!e.rot) return { x1: e.x, y1: e.y, x2: e.x + e.w, y2: e.y + h };
  const cx = e.x + e.w / 2;
  const cy = e.y + h / 2;
  const a = (e.rot * Math.PI) / 180;
  const pts = [
    [-e.w / 2, -h / 2],
    [e.w / 2, -h / 2],
    [e.w / 2, h / 2],
    [-e.w / 2, h / 2],
  ].map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
  return { x1: Math.min(...pts.map((p) => p[0])), y1: Math.min(...pts.map((p) => p[1])), x2: Math.max(...pts.map((p) => p[0])), y2: Math.max(...pts.map((p) => p[1])) };
}
const area = (b: Box) => Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
const inter = (a: Box, b: Box): Box => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
const contains = (e: El, x: number, y: number) => {
  const b = bounds(e);
  if (x < b.x1 || x > b.x2 || y < b.y1 || y > b.y2) return false;
  if (e.type === "ellipse") {
    const rx = e.w / 2;
    const ry = e.h / 2;
    return ((x - e.x - rx) / rx) ** 2 + ((y - e.y - ry) / ry) ** 2 <= 1;
  }
  return true;
};

const visible = (p: Page) => p.els.filter((e) => !e.hidden && e.opacity > 0.05);
export const texts = (p: Page) => visible(p).filter((e) => e.type === "text" && (e.text ?? "").trim());

/** The colour behind a point of a text element: the top-most filled shape/image below it. */
export function colourBehind(p: Page, idx: number, x: number, y: number): string | null {
  let c = p.bg === "transparent" ? "#ffffff" : p.bg;
  for (let i = 0; i < idx; i++) {
    const e = p.els[i];
    if (e.hidden || e.type === "text" || e.type === "line") continue;
    if (!contains(e, x, y)) continue;
    if (e.type === "image") return null; // a photo: can't know the colour without pixels
    if (e.fill === "transparent") continue;
    c = blend(e.fill, c, e.opacity);
  }
  return c;
}

/** Worst contrast of a text element, sampled across its box (corners, centre, edges). */
export function textContrast(p: Page, e: El): { ratio: number; behind: string } | null {
  const idx = p.els.indexOf(e);
  const b = bounds(e);
  let worst: { ratio: number; behind: string } | null = null;
  for (const fx of [0.1, 0.5, 0.9])
    for (const fy of [0.2, 0.5, 0.8]) {
      const behind = colourBehind(p, idx, b.x1 + (b.x2 - b.x1) * fx, b.y1 + (b.y2 - b.y1) * fy);
      if (!behind) return null;
      const r = contrast(e.color ?? "#000000", behind);
      if (!worst || r < worst.ratio) worst = { ratio: r, behind };
    }
  return worst;
}

// ---------------------------------------------------------------- checks
export const minReadable = (p: Page) => Math.round(Math.min(p.w, p.h) * 0.028);

export function checkContrast(p: Page): DResult {
  const ts = texts(p);
  if (!ts.length) return no("empty", bi("There's no text on the design yet.", "Design par abhi koi text nahi."));
  let unknown = 0;
  for (const e of ts) {
    const c = textContrast(p, e);
    if (!c) {
      unknown++;
      continue;
    }
    const large = (e.size ?? 0) >= Math.min(p.w, p.h) * 0.05 || ((e.size ?? 0) >= Math.min(p.w, p.h) * 0.035 && (e.weight ?? 400) >= 600);
    const need = large ? 3 : 4.5;
    if (c.ratio < need) return no("contrast", bi(`"${short(e.text)}" is hard to read: contrast ${c.ratio.toFixed(1)}:1 against ${c.behind}, needs ${need}:1. Darken the text or lighten what's behind it (or the reverse).`, `"${short(e.text)}" parhna mushkil hai: contrast ${c.ratio.toFixed(1)}:1 (${c.behind} ke muqablay), ${need}:1 chahiye. Text gehra karein ya peeche ka rang halka (ya ulta).`), 0.3, e.id);
  }
  return unknown && unknown === ts.length ? { ...ok(bi("Text sits on a photo, so contrast can't be measured here. Check it by eye, or put a solid box behind the text.", "Text photo par hai, is liye contrast yahan nahi naapa ja sakta. Aankh se check karein, ya text ke peeche solid box rakhein.")), score: 0.8 } : ok(bi("All text has enough contrast to read.", "Tamam text ka contrast parhne ke liye kaafi hai."));
}

export function checkReadable(p: Page): DResult {
  const min = minReadable(p);
  const bad = texts(p).find((e) => (e.size ?? 0) < min);
  return bad ? no("small_text", bi(`"${short(bad.text)}" is ${bad.size}px: too small on a ${p.w}×${p.h} canvas. Use at least ${min}px so it's readable on a phone.`, `"${short(bad.text)}" ${bad.size}px hai: ${p.w}×${p.h} canvas par bohat chhota. Phone par parhne ke liye kam az kam ${min}px.`), 0.4, bad.id) : ok(bi("Every text is big enough to read on a phone.", "Har text phone par parhne layak bara hai."));
}

export function checkInside(p: Page, marginPct = 0.04): DResult {
  const m = Math.min(p.w, p.h) * marginPct;
  for (const e of visible(p)) {
    const b = bounds(e);
    const isBg = area(b) >= p.w * p.h * 0.6 || e.type === "image";
    if (isBg) continue;
    const off = b.x1 < -1 || b.y1 < -1 || b.x2 > p.w + 1 || b.y2 > p.h + 1;
    if (off && e.type === "text") return no("off_canvas", bi(`"${short(e.text)}" runs off the edge of the canvas and will be cut off.`, `"${short(e.text)}" canvas ke kinare se bahar ja raha hai aur kat jayega.`), 0.2, e.id);
    if (e.type === "text" && (b.x1 < m || b.y1 < m || b.x2 > p.w - m || b.y2 > p.h - m)) return no("margin", bi(`"${short(e.text)}" is too close to the edge. Keep a margin of about ${Math.round(m)}px so it isn't cropped on phones.`, `"${short(e.text)}" kinare ke bohat qareeb hai. Taqreeban ${Math.round(m)}px ka margin rakhein taake phone par na kate.`), 0.6, e.id);
  }
  return ok(bi("Everything important is inside the safe margins.", "Har zaroori cheez safe margins ke andar hai."));
}

/** Alignment: most text blocks should share a left edge, a centre or a right edge with another. */
export function checkAlignment(p: Page): DResult {
  const ts = texts(p);
  if (ts.length < 2) return ok(bi("Alignment is fine.", "Alignment theek hai."));
  const tol = Math.max(6, p.w * 0.008);
  const anchor = (e: El) => {
    const b = bounds(e);
    const lines = wrapText(e);
    const longest = Math.max(...lines.map((l) => l.length)) * (e.size ?? 32) * 0.55;
    const visW = Math.min(e.w, longest);
    const left = e.align === "center" ? b.x1 + (e.w - visW) / 2 : e.align === "right" ? b.x2 - visW : b.x1;
    return { l: left, c: left + visW / 2, r: left + visW };
  };
  const as = ts.map(anchor);
  // text centred on a shape (a button or badge) counts as aligned to that shape
  const onShape = (e: El) => {
    const b = bounds(e);
    const cx = (b.x1 + b.x2) / 2;
    return p.els.slice(0, p.els.indexOf(e)).some((s) => {
      if (s.hidden || s.type === "text" || s.type === "line") return false;
      const sb = bounds(s);
      return sb.x1 <= b.x1 + tol && sb.x2 >= b.x2 - tol && sb.y1 <= b.y1 + tol && sb.y2 >= b.y2 - tol && Math.abs((sb.x1 + sb.x2) / 2 - cx) <= tol && area(sb) < p.w * p.h * 0.5;
    });
  };
  const loose = ts.filter((e, i) => !onShape(e) && !as.some((o, j) => j !== i && (Math.abs(o.l - as[i].l) <= tol || Math.abs(o.c - as[i].c) <= tol || Math.abs(o.r - as[i].r) <= tol) || Math.abs(as[i].c - p.w / 2) <= tol));
  if (!loose.length) return ok(bi("Text blocks line up with each other.", "Text blocks aik doosre ke saath line mein hain."));
  return no("alignment", bi(`"${short(loose[0].text)}" doesn't line up with anything else. Align it to the same left edge or centre as the other text (snapping guides help).`, `"${short(loose[0].text)}" kisi aur cheez ke saath line mein nahi. Ise baqi text ke left edge ya centre se align karein (snapping guides madad karti hain).`), 1 - loose.length / ts.length, loose[0].id);
}

export function checkHierarchy(p: Page): DResult {
  const ts = texts(p);
  if (ts.length < 2) return ok(bi("Hierarchy is clear.", "Hierarchy wazeh hai."));
  const sizes = ts.map((e) => (e.size ?? 0) * ((e.weight ?? 400) >= 800 ? 1.1 : 1)).sort((a, b) => b - a);
  return sizes[0] >= sizes[1] * 1.4 ? ok(bi("There's one clear headline that stands out.", "Ek wazeh headline hai jo numayan hai.")) : no("hierarchy", bi("Nothing stands out as the headline: the two biggest texts are almost the same size. Make the main message at least 1.5× bigger (or bolder).", "Koi headline numayan nahi: do sab se bare text taqreeban barabar hain. Main message ko kam az kam 1.5 guna bara (ya bold) karein."), 0.4);
}

export function checkFonts(p: Page, max = 2): DResult {
  const fams = new Set(texts(p).map((e) => e.font));
  return fams.size <= max ? ok(bi(`${fams.size} font${fams.size === 1 ? "" : "s"}: consistent.`, `${fams.size} font: ek jaisa.`)) : no("fonts", bi(`You used ${fams.size} fonts (${[...fams].map((f) => FONTS[f!].label.split(" (")[0]).join(", ")}). Stick to ${max}: one for headings, one for text.`, `Aap ne ${fams.size} fonts use kiye. ${max} tak rakhein: ek heading ke liye, ek text ke liye.`), Math.max(0, 1 - (fams.size - max) * 0.35));
}

export function palette(p: Page): string[] {
  const cs: string[] = [];
  const add = (c?: string) => {
    if (!c || c === "transparent") return;
    if (!cs.some((x) => colourDistance(x, c) < 24)) cs.push(c);
  };
  add(p.bg);
  for (const e of visible(p)) {
    if (e.type === "text") add(e.color);
    else if (e.type !== "image") add(e.fill);
    if (e.stroke && (e.strokeW ?? 0) > 0) add(e.stroke);
  }
  return cs;
}

/** Black, white, greys and near-white tints (cream backgrounds) don't count as main colours. */
export function isNeutral(c: string): boolean {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c);
  if (!m) return false;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
  return sat < 0.15 || l > 0.93 || l < 0.1;
}
/** One colour rule everywhere (lessons, live checks, marking, Sathi): 2-3 main colours; black, white and grey don't count. */
export const MAX_MAIN_COLOURS = 3;

export function checkColours(p: Page, max = MAX_MAIN_COLOURS): DResult {
  const cs = palette(p).filter((c) => !isNeutral(c));
  return cs.length <= max ? ok(cs.length === 1 ? bi("A tidy palette: 1 main colour plus neutrals.", "Saaf palette: 1 main rang aur neutral rang.") : bi(`A tidy palette of ${cs.length} main colours (black, white and grey don't count).`, `${cs.length} main rangon ka saaf palette (kala, safaid aur grey shamil nahi).`)) : no("colours", bi(`${cs.length} main colours make the design look busy. Use 2-3 (black, white and grey don't count): a background, a main colour, an accent and text colours.`, `${cs.length} mukhtalif rang design ko bhara hua dikhate hain. ${max} ya kam use karein: background, main rang, accent aur text ke rang.`), Math.max(0, 1 - (cs.length - max) * 0.25));
}

/** Where to put a new w×h element so it doesn't land on existing text: the free row nearest the middle, else offset. */
export function freeSpot(p: Page, w: number, h: number): { x: number; y: number } {
  const x = Math.round((p.w - w) / 2);
  const boxes = texts(p).map(bounds);
  const margin = Math.round(Math.min(p.w, p.h) * 0.06);
  const step = Math.max(8, Math.round(h * 0.5));
  const mid = Math.round((p.h - h) / 2);
  const ys: number[] = [];
  for (let d = 0; d <= p.h; d += step) ys.push(mid - d, mid + d);
  for (const y of ys) {
    if (y < margin || y + h > p.h - margin) continue;
    const b = { x1: x, y1: y, x2: x + w, y2: y + h };
    if (!boxes.some((o) => area(inter(b, o)) > 0)) return { x, y };
  }
  const n = boxes.length;
  return { x: Math.min(p.w - w - margin, x + n * 12), y: Math.min(p.h - h - margin, mid + n * Math.round(h * 0.8)) };
}

export function checkOverlap(p: Page): DResult {
  const ts = texts(p);
  for (let i = 0; i < ts.length; i++)
    for (let j = i + 1; j < ts.length; j++) {
      const a = bounds(ts[i]);
      const b = bounds(ts[j]);
      const o = area(inter(a, b));
      if (o > Math.min(area(a), area(b)) * 0.08) return no("overlap", bi(`"${short(ts[i].text)}" and "${short(ts[j].text)}" overlap. Give each text its own space.`, `"${short(ts[i].text)}" aur "${short(ts[j].text)}" aik doosre par chadh rahe hain. Har text ko apni jagah dein.`), 0.2, ts[j].id);
    }
  return ok(bi("No text overlaps other text.", "Koi text doosre text par nahi."));
}

export function checkClutter(p: Page, maxEls = 14, maxWords = 45): DResult {
  const els = visible(p).filter((e) => area(bounds(e)) < p.w * p.h * 0.6);
  const words = texts(p).reduce((a, e) => a + (e.text ?? "").trim().split(/\s+/).length, 0);
  if (words > maxWords) return no("too_much_text", bi(`${words} words is a lot for this format. Cut to about ${maxWords}: people scroll past long text.`, `Is format ke liye ${words} alfaz zyada hain. Taqreeban ${maxWords} tak kam karein: log lamba text chhor dete hain.`), Math.max(0, 1 - (words - maxWords) / maxWords));
  if (els.length > maxEls) return no("clutter", bi(`${els.length} elements make it cluttered. Remove decorations that don't help the message.`, `${els.length} cheezein design ko bhara hua banati hain. Woh sajawat hatayein jo message mein madad nahi karti.`), Math.max(0, 1 - (els.length - maxEls) / maxEls));
  return ok(bi("Clean, with room to breathe.", "Saaf, aur saans lene ki jagah ke saath."));
}

/** Required content: each item is a list of acceptable words/phrases (any one must appear). */
/** Lower case, punctuation ignored, "Rs." = "Rs", and digit groups joined: "Rs 1,45,000" = "Rs 145,000" = "rs 145000". */
export function normContent(t: string): string {
  return t
    .toLowerCase()
    .replace(/\brs\.?\s*/g, "rs ")
    .replace(/(\d)[,\s](?=\d{2,3}\b)/g, "$1")
    .replace(/(\d)[,](?=\d)/g, "$1")
    .replace(/[:;!?"“”'‘’()\u2013\u2014-]+/g, " ")
    .replace(/(?<!\d)[.,](?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** True when `phrase` appears in `text`; a number must match in full ("Rs 1" doesn't match "Rs 145000"). */
export function hasPhrase(text: string, phrase: string): boolean {
  const p = normContent(phrase);
  if (!p) return true;
  return new RegExp(`(?<!\\d)${esc(p)}(?!\\d)`).test(normContent(text));
}

export function checkContent(p: Page | Page[], items: { label: string; any: string[] }[]): DResult {
  const all = (Array.isArray(p) ? p : [p]).flatMap((pg) => texts(pg)).map((e) => e.text ?? "").join(" \n ");
  const missing = items.filter((it) => !it.any.some((w) => hasPhrase(all, w)));
  return missing.length ? no("missing_content", bi(`Missing from the brief: ${missing.map((m) => m.label).join(", ")}.`, `Brief ki yeh cheezein missing hain: ${missing.map((m) => m.label).join(", ")}.`), 1 - missing.length / items.length) : ok(bi("Everything the brief asked for is on the design.", "Brief ki har cheez design par hai."));
}

export function checkSize(p: Page, w: number, h: number, label: string): DResult {
  return p.w === w && p.h === h ? ok(bi(`Right size for ${label}.`, `${label} ke liye sahi size.`)) : no("size", bi(`The brief needs ${label} (${w}×${h}); this page is ${p.w}×${p.h}. Change it with Resize.`, `Brief ko ${label} (${w}×${h}) chahiye; yeh page ${p.w}×${p.h} hai. Resize se badlein.`));
}

/** Brand discipline: main colours come from the brand kit and fonts from its two fonts. */
export function checkBrand(p: Page, kit: { colours: string[]; fonts: string[] }): DResult {
  const off = palette(p).filter((c) => !kit.colours.some((k) => colourDistance(k, c) < 30) && !["#ffffff", "#000000"].some((k) => colourDistance(k, c) < 30) && colourDistance(c, "#111827") > 30);
  const fonts = [...new Set(texts(p).map((e) => e.font))].filter((f) => !kit.fonts.includes(f!));
  if (fonts.length) return no("brand", bi(`Use the brand fonts only (${kit.fonts.map((f) => FONTS[f as keyof typeof FONTS].label.split(" (")[0]).join(" and ")}).`, `Sirf brand fonts use karein (${kit.fonts.join(", ")}).`), 0.5);
  if (off.length) return no("brand", bi(`${off.join(", ")} isn't a brand colour. Use the brand kit swatches so every post looks like the same business.`, `${off.join(", ")} brand ka rang nahi. Brand kit ke rang use karein taake har post ek hi business ki lage.`), 0.5);
  return ok(bi("On brand: brand colours and fonts only.", "Brand ke mutabiq: sirf brand ke rang aur fonts."));
}

export function short(t?: string) {
  const s = (t ?? "").replace(/\s+/g, " ").trim();
  return s.length > 28 ? s.slice(0, 26) + "…" : s;
}

/** A plain-text description of a page, for Sathi (what the AI sees when no image is sent). */
export function describe(p: Page): string {
  const lines = [`Canvas ${p.w}×${p.h}, background ${p.bg}.`];
  p.els.forEach((e, i) => {
    if (e.hidden) return;
    const b = bounds(e);
    const pos = `at x ${Math.round((b.x1 / p.w) * 100)}%, y ${Math.round((b.y1 / p.h) * 100)}%, size ${Math.round(((b.x2 - b.x1) / p.w) * 100)}%×${Math.round(((b.y2 - b.y1) / p.h) * 100)}%`;
    if (e.type === "text") {
      const c = textContrast(p, e);
      lines.push(`${i + 1}. Text "${(e.text ?? "").slice(0, 120)}" ${pos}; ${FONTS[e.font ?? "inter"].label.split(" (")[0]} ${e.size}px ${e.weight === 800 ? "bold" : e.weight === 600 ? "semibold" : "regular"}, colour ${e.color}, align ${e.align}${c ? `, contrast ${c.ratio.toFixed(1)}:1` : ", on a photo"}.`);
    } else lines.push(`${i + 1}. ${e.type === "graphic" ? `Graphic "${e.graphic}"` : e.type === "image" ? "Photo/image" : `Shape ${e.type}`} ${pos}${e.type !== "image" ? `, colour ${e.fill}` : ""}${e.opacity < 1 ? `, opacity ${Math.round(e.opacity * 100)}%` : ""}${e.rot ? `, rotated ${Math.round(e.rot)}°` : ""}.`);
  });
  return lines.join("\n");
}

/** The standard design-quality checks, used by every brief. */
/** Shown for an empty page instead of green ticks: nothing to judge yet. */
export const NOT_STARTED: DResult = { ok: false, score: 0, code: "empty", neutral: true, msg: { en: "Not started: add some text to check this.", ur: "Abhi shuru nahi hua: check ke liye kuch text lagayein." } };

export function qualityChecks(p: Page) {
  if (texts(p).length === 0) {
    const n = NOT_STARTED;
    return { contrast: n, readable: n, inside: n, alignment: n, hierarchy: n, fonts: n, colours: n, overlap: n, clutter: n };
  }
  return { contrast: checkContrast(p), readable: checkReadable(p), inside: checkInside(p), alignment: checkAlignment(p), hierarchy: checkHierarchy(p), fonts: checkFonts(p), colours: checkColours(p), overlap: checkOverlap(p), clutter: checkClutter(p) };
}
