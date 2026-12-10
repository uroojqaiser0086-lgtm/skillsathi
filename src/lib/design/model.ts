// SkillSathi Design Studio: the design data model. A project has one or more pages (artboards);
// each page has a size, a background and a list of elements drawn in order (last = on top).
// Everything is plain JSON so it autosaves, goes to the server for checking, and exports.

export type ElType = "text" | "rect" | "ellipse" | "line" | "triangle" | "graphic" | "image";
export type Align = "left" | "center" | "right";

export type El = {
  id: string;
  type: ElType;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number; // degrees, around the centre
  opacity: number; // 0..1
  fill: string; // shapes, graphics: colour; text: unused
  stroke?: string;
  strokeW?: number;
  radius?: number; // rect corner radius
  locked?: boolean;
  hidden?: boolean;
  // text
  text?: string;
  font?: FontId;
  size?: number;
  weight?: 400 | 600 | 800;
  italic?: boolean;
  align?: Align;
  color?: string;
  lineH?: number; // multiple of size
  spacing?: number; // letter spacing in px
  upper?: boolean;
  // graphic / image
  graphic?: string;
  src?: string; // data URL (uploads) or "sample:<id>"
};

export type Page = { id: string; name: string; w: number; h: number; bg: string; els: El[] };
export type Project = { pages: Page[] };

export const FONTS = {
  poppins: { label: "Poppins (modern sans)", css: "var(--f-poppins, 'Segoe UI'), Arial, sans-serif", kind: "sans" },
  inter: { label: "Inter (clean sans)", css: "var(--f-inter, 'Helvetica Neue'), Arial, sans-serif", kind: "sans" },
  montserrat: { label: "Montserrat (bold display)", css: "var(--f-montserrat, 'Arial Black'), Arial, sans-serif", kind: "display" },
  playfair: { label: "Playfair (elegant serif)", css: "var(--f-playfair, Georgia), 'Times New Roman', serif", kind: "serif" },
  georgia: { label: "Georgia (classic serif)", css: "Georgia, 'Times New Roman', serif", kind: "serif" },
  lobster: { label: "Lobster (script)", css: "var(--f-lobster, 'Brush Script MT'), cursive", kind: "script" },
  mono: { label: "Mono (typewriter)", css: "'Courier New', Courier, monospace", kind: "mono" },
  impact: { label: "Impact (heavy display)", css: "Impact, 'Arial Black', sans-serif", kind: "display" },
} as const;
export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as FontId[];

export type SizePreset = { id: string; label: string; w: number; h: number; use: string };
export const SIZES: SizePreset[] = [
  { id: "ig-post", label: "Instagram post", w: 1080, h: 1080, use: "Square feed post" },
  { id: "ig-portrait", label: "Instagram portrait", w: 1080, h: 1350, use: "Taller feed post" },
  { id: "ig-story", label: "Instagram / WhatsApp story", w: 1080, h: 1920, use: "Full-screen story" },
  { id: "fb-cover", label: "Facebook cover", w: 1640, h: 624, use: "Page header" },
  { id: "yt-thumb", label: "YouTube thumbnail", w: 1280, h: 720, use: "Video thumbnail" },
  { id: "poster-a4", label: "A4 poster / flyer", w: 1240, h: 1754, use: "Printed flyer" },
  { id: "business-card", label: "Business card", w: 1050, h: 600, use: "3.5 × 2 inch card" },
  { id: "logo", label: "Logo", w: 800, h: 800, use: "Square logo" },
  { id: "banner", label: "Web banner", w: 1200, h: 400, use: "Website or shop banner" },
];

export const LIMITS = { pages: 6, els: 80, text: 400, src: 450_000, srcTotal: 1_200_000 } as const;

export const newId = () => Math.random().toString(36).slice(2, 10);

export function blankPage(size: SizePreset | { w: number; h: number }, name = "Page 1", bg = "#ffffff"): Page {
  return { id: newId(), name, w: size.w, h: size.h, bg, els: [] };
}

export function textEl(p: Partial<El> & { text: string }): El {
  return { id: newId(), type: "text", x: 80, y: 80, w: 600, h: 120, rot: 0, opacity: 1, fill: "transparent", font: "poppins", size: 64, weight: 800, align: "left", color: "#111827", lineH: 1.15, spacing: 0, ...p };
}
export function shapeEl(type: "rect" | "ellipse" | "triangle" | "line", p: Partial<El> = {}): El {
  return { id: newId(), type, x: 100, y: 100, w: 300, h: type === "line" ? 6 : 300, rot: 0, opacity: 1, fill: "#0f7a55", radius: 0, ...p };
}

/** Text lines after wrapping to the box width (approximate, same on browser and server). */
export function wrapText(e: El): string[] {
  const size = e.size ?? 32;
  const avg = charWidth(e.font ?? "inter", e.weight ?? 400) * size + (e.spacing ?? 0);
  const maxChars = Math.max(1, Math.floor(e.w / Math.max(1, avg)));
  const out: string[] = [];
  const raw = (e.upper ? (e.text ?? "").toUpperCase() : (e.text ?? "")).split("\n");
  for (const para of raw) {
    const words = para.split(/\s+/).filter((w) => w.length);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (next.length > maxChars && line) {
        out.push(line);
        line = w;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Average glyph width as a fraction of font size (good enough for layout checks). */
export function charWidth(font: FontId, weight: number) {
  const base = font === "mono" ? 0.6 : font === "impact" ? 0.46 : font === "montserrat" ? 0.6 : font === "playfair" || font === "georgia" ? 0.52 : font === "lobster" ? 0.45 : 0.56;
  return base * (weight >= 800 ? 1.07 : weight >= 600 ? 1.03 : 1);
}

/** Height the text actually needs at its width. */
export function textHeight(e: El) {
  return wrapText(e).length * (e.size ?? 32) * (e.lineH ?? 1.2);
}

// ---------------------------------------------------------------- sanitising (server and drafts)
const HEX = /^#[0-9a-fA-F]{6}$/;
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const color = (v: unknown, d: string) => (typeof v === "string" && (HEX.test(v) || v === "transparent") ? v : d);

export function sanitizeProject(raw: unknown, opts: { dropImages?: boolean } = {}): Project | null {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as Project).pages)) return null;
  const pages: Page[] = [];
  let srcTotal = 0;
  for (const pr of (raw as Project).pages.slice(0, LIMITS.pages)) {
    if (!pr || typeof pr !== "object") return null;
    const w = Math.round(num(pr.w, 100, 4000, 1080));
    const h = Math.round(num(pr.h, 100, 4000, 1080));
    const els: El[] = [];
    for (const e of Array.isArray(pr.els) ? pr.els.slice(0, LIMITS.els) : []) {
      if (!e || typeof e !== "object") continue;
      const type = (["text", "rect", "ellipse", "line", "triangle", "graphic", "image"] as const).find((t) => t === e.type);
      if (!type) continue;
      const el: El = {
        id: typeof e.id === "string" ? e.id.slice(0, 16) : newId(),
        type,
        x: num(e.x, -4000, 8000, 0),
        y: num(e.y, -4000, 8000, 0),
        w: num(e.w, 1, 8000, 100),
        h: num(e.h, 1, 8000, 100),
        rot: num(e.rot, -360, 360, 0),
        opacity: num(e.opacity, 0, 1, 1),
        fill: color(e.fill, "#000000"),
      };
      if (typeof e.name === "string") el.name = e.name.slice(0, 40);
      if (e.stroke) el.stroke = color(e.stroke, "#000000");
      if (e.strokeW !== undefined) el.strokeW = num(e.strokeW, 0, 80, 0);
      if (e.radius !== undefined) el.radius = num(e.radius, 0, 2000, 0);
      if (e.locked) el.locked = true;
      if (e.hidden) el.hidden = true;
      if (type === "text") {
        el.text = typeof e.text === "string" ? e.text.slice(0, LIMITS.text) : "";
        el.font = FONT_IDS.includes(e.font as FontId) ? (e.font as FontId) : "inter";
        el.size = num(e.size, 6, 600, 32);
        el.weight = e.weight === 800 || e.weight === 600 ? e.weight : 400;
        if (e.italic) el.italic = true;
        el.align = e.align === "center" || e.align === "right" ? e.align : "left";
        el.color = color(e.color, "#111827");
        el.lineH = num(e.lineH, 0.7, 3, 1.2);
        el.spacing = num(e.spacing, -10, 60, 0);
        if (e.upper) el.upper = true;
      }
      if (type === "graphic") el.graphic = typeof e.graphic === "string" ? e.graphic.slice(0, 30) : "star";
      if (type === "image") {
        const src = typeof e.src === "string" ? e.src : "";
        if (src.startsWith("sample:")) el.src = src.slice(0, 40);
        else if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src) && src.length <= LIMITS.src && srcTotal + src.length <= LIMITS.srcTotal) {
          el.src = opts.dropImages ? "uploaded" : src;
          srcTotal += src.length;
        } else el.src = "uploaded";
      }
      els.push(el);
    }
    pages.push({ id: typeof pr.id === "string" ? pr.id.slice(0, 16) : newId(), name: typeof pr.name === "string" ? pr.name.slice(0, 40) : "Page", w, h, bg: color(pr.bg, "#ffffff"), els });
  }
  return pages.length ? { pages } : null;
}
