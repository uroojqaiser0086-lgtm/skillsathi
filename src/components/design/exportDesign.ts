"use client";
// PNG and PDF export: each page is drawn on a <canvas> (so the loaded web fonts are used),
// then saved as PNG, or put into a small PDF (one JPEG per page, no extra libraries).
import { getGraphic } from "@content/design-lab/graphics";
import { FONTS, wrapText, type El, type Page, type Project } from "@/lib/design/model";
import { SCENES } from "@/lib/design/scenes";

function family(font: keyof typeof FONTS) {
  const css = FONTS[font].css;
  const m = /var\((--[a-z-]+),\s*([^)]+)\)(.*)/.exec(css);
  if (!m) return css;
  const v = getComputedStyle(document.querySelector("[data-design-fonts]") ?? document.documentElement).getPropertyValue(m[1]).trim();
  return (v || m[2]) + m[3];
}

const loaded = new Map<string, HTMLImageElement>();
function img(src: string): Promise<HTMLImageElement> {
  if (loaded.has(src)) return Promise.resolve(loaded.get(src)!);
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => {
      loaded.set(src, i);
      res(i);
    };
    i.onerror = rej;
    i.src = src;
  });
}

async function drawEl(ctx: CanvasRenderingContext2D, e: El) {
  if (e.hidden) return;
  ctx.save();
  ctx.globalAlpha = e.opacity;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  if (e.rot) {
    ctx.translate(cx, cy);
    ctx.rotate((e.rot * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  const strokeIt = () => {
    if (e.stroke && (e.strokeW ?? 0) > 0) {
      ctx.strokeStyle = e.stroke;
      ctx.lineWidth = e.strokeW!;
      ctx.stroke();
    }
  };
  ctx.fillStyle = e.fill;
  if (e.type === "rect" || e.type === "line") {
    ctx.beginPath();
    const r = e.type === "rect" ? Math.min(e.radius ?? 0, e.w / 2, e.h / 2) : 0;
    ctx.roundRect(e.x, e.y, e.w, Math.max(1, e.h), r);
    if (e.fill !== "transparent") ctx.fill();
    strokeIt();
  } else if (e.type === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(cx, cy, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
    if (e.fill !== "transparent") ctx.fill();
    strokeIt();
  } else if (e.type === "triangle") {
    ctx.beginPath();
    ctx.moveTo(cx, e.y);
    ctx.lineTo(e.x + e.w, e.y + e.h);
    ctx.lineTo(e.x, e.y + e.h);
    ctx.closePath();
    ctx.fill();
    strokeIt();
  } else if (e.type === "graphic") {
    ctx.translate(e.x, e.y);
    ctx.scale(e.w / 24, e.h / 24);
    ctx.fill(new Path2D(getGraphic(e.graphic ?? "star").d));
  } else if (e.type === "image") {
    ctx.beginPath();
    ctx.roundRect(e.x, e.y, e.w, e.h, e.radius ?? 0);
    ctx.clip();
    if (e.src?.startsWith("sample:")) {
      const s = SCENES[e.src.slice(7)] ?? SCENES.nature;
      const sx = e.w / 100;
      const sy = e.h / 100;
      for (const p of s.prims) {
        ctx.globalAlpha = e.opacity * ("o" in p && p.o !== undefined ? p.o : 1);
        if (p.k === "grad") {
          const g = ctx.createLinearGradient(e.x, e.y, p.vertical ? e.x : e.x + e.w, e.y + e.h);
          g.addColorStop(0, p.from);
          g.addColorStop(1, p.to);
          ctx.fillStyle = g;
          ctx.fillRect(e.x, e.y, e.w, e.h);
        } else if (p.k === "rect") {
          ctx.fillStyle = p.c;
          ctx.fillRect(e.x + p.x * sx, e.y + p.y * sy, p.w * sx, p.h * sy);
        } else if (p.k === "circle") {
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.ellipse(e.x + p.x * sx, e.y + p.y * sy, p.r * Math.min(sx, sy), p.r * Math.min(sx, sy), 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.c;
          ctx.beginPath();
          for (let i = 0; i < p.pts.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, e.x + p.pts[i] * sx, e.y + p.pts[i + 1] * sy);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (e.src?.startsWith("data:")) {
      try {
        const im = await img(e.src);
        const scale = Math.max(e.w / im.width, e.h / im.height);
        const w = im.width * scale;
        const h = im.height * scale;
        ctx.drawImage(im, e.x + (e.w - w) / 2, e.y + (e.h - h) / 2, w, h);
      } catch {
        /* skip broken image */
      }
    }
  } else if (e.type === "text") {
    const size = e.size ?? 32;
    ctx.font = `${e.italic ? "italic " : ""}${e.weight ?? 400} ${size}px ${family(e.font ?? "inter")}`;
    ctx.fillStyle = e.color ?? "#000";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = e.align === "center" ? "center" : e.align === "right" ? "right" : "left";
    if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${e.spacing ?? 0}px`;
    const lh = size * (e.lineH ?? 1.2);
    const ax = e.align === "center" ? e.x + e.w / 2 : e.align === "right" ? e.x + e.w : e.x;
    wrapText(e).forEach((l, i) => ctx.fillText(l, ax, e.y + lh * i + size * 0.92 + (lh - size) / 2));
  }
  ctx.restore();
}

export async function pageCanvas(p: Page, maxSide = 2000): Promise<HTMLCanvasElement> {
  await document.fonts?.ready;
  const scale = Math.min(1, maxSide / Math.max(p.w, p.h));
  const c = document.createElement("canvas");
  c.width = Math.round(p.w * scale);
  c.height = Math.round(p.h * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, p.w, p.h);
  for (const e of p.els) await drawEl(ctx, e);
  return c;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const slug = (s: string) => s.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "design";

export async function downloadPng(p: Page, base: string) {
  const c = await pageCanvas(p);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
  if (blob) save(blob, `${slug(base)}-${slug(p.name)}.png`);
}

/** A small JPEG of a page for Sathi (only sent when the mentor can see images). */
export async function pageJpeg(p: Page, maxSide = 640): Promise<string> {
  const c = await pageCanvas(p, maxSide);
  return c.toDataURL("image/jpeg", 0.72);
}

/** Minimal PDF: one page per design page, each a full-bleed JPEG at the page's size (72 dpi units scaled). */
export async function downloadPdf(pr: Project, base: string) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (x: string | Uint8Array) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, body: (string | Uint8Array)[]) => {
    offsets[n] = len;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const pages = pr.pages;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`]);
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const c = await pageCanvas(p, 2200);
    const data = c.toDataURL("image/jpeg", 0.9);
    const bin = Uint8Array.from(atob(data.split(",")[1]), (ch) => ch.charCodeAt(0));
    const W = Math.round(p.w * 0.75);
    const H = Math.round(p.h * 0.75);
    const n = 3 + i * 3;
    obj(n, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`]);
    obj(n + 1, [`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n`, bin, "\nendstream"]);
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
    obj(n + 2, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
  }
  const xref = len;
  const count = 3 + pages.length * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  save(new Blob(parts as BlobPart[], { type: "application/pdf" }), `${slug(base)}.pdf`);
}
