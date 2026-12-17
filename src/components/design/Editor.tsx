"use client";
// SkillSathi Design Studio editor (an original Canva-style editor): canvas with select, drag,
// resize, rotate and snapping guides; text editing; shapes, graphics and photos; layers; brand
// kit; page sizes; undo/redo; live design checks; PNG and PDF export.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer, type ReactNode } from "react";
import { SlidersHorizontal, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignStartHorizontal, AlignStartVertical, ArrowDown, ArrowUp, Bold, Check, ChevronRight, ChevronsDown, ChevronsUp, Copy, Download, Eye, EyeOff, FileDown, ImagePlus, Italic, Layers, Lock, Minus, Palette, Plus, Redo2, Shapes, Trash2, Type, Undo2, Unlock, X } from "lucide-react";
import { GRAPHICS } from "@content/design-lab/graphics";
import type { BrandKit } from "@/lib/design/exercise";
import { FONTS, FONT_IDS, SIZES, newId, shapeEl, textEl, textHeight, type El, type FontId, type Page } from "@/lib/design/model";
import { bounds, freeSpot, palette, qualityChecks, textContrast } from "@/lib/design/checks";
import { SCENES, SCENE_IDS } from "@/lib/design/scenes";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { PageView } from "./Render";
import { downloadPdf, downloadPng } from "./exportDesign";
import type { DesignApi } from "./useDesign";

const BASIC = ["#ffffff", "#111827", "#6b7280", "#ef4444", "#f59e0b", "#22c55e", "#0ea5e9", "#6366f1", "#ec4899", "#0f7a55"];
type Drag =
  | { kind: "move"; sx: number; sy: number; start: Record<string, { x: number; y: number }> }
  | { kind: "resize"; id: string; handle: string; sx: number; sy: number; start: El }
  | { kind: "rotate"; id: string; cx: number; cy: number };

function hit(p: Page, x: number, y: number): El | null {
  for (let i = p.els.length - 1; i >= 0; i--) {
    const e = p.els[i];
    if (e.hidden) continue;
    const h = e.type === "text" ? Math.max(e.h, textHeight(e)) : e.h;
    const cx = e.x + e.w / 2;
    const cy = e.y + h / 2;
    const a = (-(e.rot || 0) * Math.PI) / 180;
    const lx = (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a);
    const ly = (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a);
    const pad = e.type === "line" ? 10 : 0;
    if (Math.abs(lx) <= e.w / 2 + pad && Math.abs(ly) <= h / 2 + pad) return e;
  }
  return null;
}

export function Editor({ api, kit, onToast, title, focusPage, hideChecks }: { api: DesignApi; kit?: BrandKit; onToast?: (m: string) => void; title: string; focusPage?: number; hideChecks?: boolean }) {
  const { p } = useApp();
  const { page, sel, setSel } = api;
  const [zoom, setZoom] = useState(0.5);
  const [fit, setFit] = useState(true);
  const [tab, setTab] = useState<"text" | "elements" | "photos" | "brand" | "layers">("text");
  // Phones: the canvas comes first at full width; tools and properties open as a panel below it.
  const [sheet, setSheet] = useState<null | "tools" | "props">(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [editing, setEditing] = useState<string | null>(null);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [quick, setQuick] = useState<null | "edit" | "font" | "colour">(null);
  const props = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const clip = useRef<El[]>([]);
  const T = (en: string, ur: string) => p({ en, ur });

  useEffect(() => {
    if (focusPage !== undefined) api.setPageIdx(focusPage);
  }, [focusPage]); // eslint-disable-line react-hooks/exhaustive-deps

  // zoom to fit the viewport
  useEffect(() => {
    if (!fit || !wrap.current) return;
    const el = wrap.current;
    const f = () => { const pad = el.clientWidth < 640 ? 16 : 48; setZoom(Math.max(0.05, Math.min((el.clientWidth - pad) / page.w, el.clientWidth < 640 ? 1.5 : (el.clientHeight - pad) / page.h, 1.5))); };
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, page.w, page.h]);

  const selected = page.els.filter((e) => sel.includes(e.id));
  const one = selected.length === 1 ? selected[0] : null;
  const checks = useMemo(() => qualityChecks(page), [page]);
  const pal = useMemo(() => palette(page), [page]);

  const toPage = (ev: { clientX: number; clientY: number }) => {
    const r = wrap.current!.querySelector("[data-canvas]")!.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / zoom, y: (ev.clientY - r.top) / zoom };
  };

  const onDown = (ev: RPointer<HTMLDivElement>) => {
    if (editing) return;
    const pt = toPage(ev);
    const e = hit(page, pt.x, pt.y);
    if (!e) return setSel([]);
    let ids = sel;
    if (ev.shiftKey) ids = sel.includes(e.id) ? sel.filter((x) => x !== e.id) : [...sel, e.id];
    else if (!sel.includes(e.id)) ids = [e.id];
    setSel(ids);
    const movable = page.els.filter((x) => ids.includes(x.id) && !x.locked);
    if (!movable.length) return;
    api.checkpoint();
    setDrag({ kind: "move", sx: pt.x, sy: pt.y, start: Object.fromEntries(movable.map((m) => [m.id, { x: m.x, y: m.y }])) });
    (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
  };

  const snap = (ids: string[], dx: number, dy: number) => {
    const moving = page.els.filter((e) => ids.includes(e.id));
    const b = moving.reduce((a, e) => {
      const bb = bounds(e);
      return { x1: Math.min(a.x1, bb.x1 + dx), y1: Math.min(a.y1, bb.y1 + dy), x2: Math.max(a.x2, bb.x2 + dx), y2: Math.max(a.y2, bb.y2 + dy) };
    }, { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity });
    const tv = [0, page.w / 2, page.w];
    const th = [0, page.h / 2, page.h];
    for (const o of page.els) {
      if (ids.includes(o.id) || o.hidden) continue;
      const ob = bounds(o);
      tv.push(ob.x1, (ob.x1 + ob.x2) / 2, ob.x2);
      th.push(ob.y1, (ob.y1 + ob.y2) / 2, ob.y2);
    }
    const tol = 7 / zoom;
    let sx = 0;
    let sy = 0;
    const gv: number[] = [];
    const gh: number[] = [];
    const xs = [b.x1, (b.x1 + b.x2) / 2, b.x2];
    const ys = [b.y1, (b.y1 + b.y2) / 2, b.y2];
    let best = tol;
    for (const t of tv) for (const x of xs) if (Math.abs(t - x) < best) ((best = Math.abs(t - x)), (sx = t - x));
    best = tol;
    for (const t of th) for (const y of ys) if (Math.abs(t - y) < best) ((best = Math.abs(t - y)), (sy = t - y));
    for (const t of tv) if (xs.some((x) => Math.abs(x + sx - t) < 0.5)) gv.push(t);
    for (const t of th) if (ys.some((y) => Math.abs(y + sy - t) < 0.5)) gh.push(t);
    return { dx: dx + sx, dy: dy + sy, gv, gh };
  };

  const onMove = (ev: RPointer<HTMLDivElement>) => {
    if (!drag) return;
    const pt = toPage(ev);
    if (drag.kind === "move") {
      const ids = Object.keys(drag.start);
      const s = ev.altKey ? { dx: pt.x - drag.sx, dy: pt.y - drag.sy, gv: [], gh: [] } : snap(ids, pt.x - drag.sx - (page.els.find((e) => e.id === ids[0])!.x - drag.start[ids[0]].x), pt.y - drag.sy - (page.els.find((e) => e.id === ids[0])!.y - drag.start[ids[0]].y));
      const cur = page.els.find((e) => e.id === ids[0])!;
      const baseDx = cur.x - drag.start[ids[0]].x;
      const baseDy = cur.y - drag.start[ids[0]].y;
      const dx = baseDx + s.dx;
      const dy = baseDy + s.dy;
      setGuides({ v: s.gv, h: s.gh });
      api.update(ids, (e) => ({ x: Math.round(drag.start[e.id].x + dx), y: Math.round(drag.start[e.id].y + dy) }), true);
    } else if (drag.kind === "resize") {
      const e0 = drag.start;
      const a = ((e0.rot || 0) * Math.PI) / 180;
      const gx = pt.x - drag.sx;
      const gy = pt.y - drag.sy;
      const lx = gx * Math.cos(-a) - gy * Math.sin(-a);
      const ly = gx * Math.sin(-a) + gy * Math.cos(-a);
      const h = drag.handle;
      let { x, y, w, h: hh } = e0;
      let size = e0.size;
      const corner = h.length === 2;
      if (e0.type === "text" && corner) {
        const k = Math.max(0.1, (e0.w + (h.includes("e") ? lx : -lx)) / e0.w);
        w = e0.w * k;
        size = Math.max(6, Math.round((e0.size ?? 32) * k));
        if (h.includes("w")) x = e0.x + e0.w - w;
        if (h.includes("n")) y = e0.y + e0.h - e0.h * k;
      } else {
        const keep = corner && (ev.shiftKey || e0.type === "graphic" || e0.type === "image");
        if (h.includes("e")) w = Math.max(10, e0.w + lx);
        if (h.includes("w")) w = Math.max(10, e0.w - lx);
        if (h.includes("s")) hh = Math.max(4, e0.h + ly);
        if (h.includes("n")) hh = Math.max(4, e0.h - ly);
        if (keep) {
          const k = Math.max(w / e0.w, hh / e0.h);
          w = e0.w * k;
          hh = e0.h * k;
        }
        if (h.includes("w")) x = e0.x + e0.w - w;
        if (h.includes("n")) y = e0.y + e0.h - hh;
      }
      api.update([drag.id], { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(hh), ...(size ? { size } : {}) }, true);
    } else {
      let ang = (Math.atan2(pt.y - drag.cy, pt.x - drag.cx) * 180) / Math.PI + 90;
      if (ang > 180) ang -= 360;
      const step = ev.shiftKey ? 15 : 0;
      if (step) ang = Math.round(ang / step) * step;
      else for (const s of [-180, -90, -45, 0, 45, 90, 180]) if (Math.abs(ang - s) < 3) ang = s;
      api.update([drag.id], { rot: Math.round(ang) }, true);
    }
  };
  const onUp = () => {
    setDrag(null);
    setGuides({ v: [], h: [] });
  };

  // keyboard
  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (editing || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable) return;
      const ctrl = ev.ctrlKey || ev.metaKey;
      const k = ev.key.toLowerCase();
      if (ctrl && k === "z") return ev.preventDefault(), ev.shiftKey ? api.redo() : api.undo();
      if (ctrl && k === "y") return ev.preventDefault(), api.redo();
      if (!sel.length) return;
      if (ctrl && k === "d") return ev.preventDefault(), api.duplicate(sel);
      if (ctrl && k === "c") return ev.preventDefault(), (clip.current = page.els.filter((e) => sel.includes(e.id)));
      if (ctrl && k === "v" && clip.current.length) return ev.preventDefault(), api.paste(clip.current);
      if (k === "delete" || k === "backspace") return ev.preventDefault(), api.remove(sel);
      if (k === "escape") return setSel([]);
      if (k.startsWith("arrow")) {
        ev.preventDefault();
        const d = ev.shiftKey ? 10 : 1;
        api.update(sel, (e) => (e.locked ? {} : { x: e.x + (k === "arrowright" ? d : k === "arrowleft" ? -d : 0), y: e.y + (k === "arrowdown" ? d : k === "arrowup" ? -d : 0) }));
      }
    };
    const pasteKey = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "v" && !sel.length && clip.current.length && !editing) api.paste(clip.current);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keydown", pasteKey);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keydown", pasteKey);
    };
  }, [api, sel, page, editing, setSel]);

  const center = (w: number, h: number) => ({ x: Math.round((page.w - w) / 2), y: Math.round((page.h - h) / 2) });
  const unit = Math.min(page.w, page.h);
  const addText = (kind: "h" | "s" | "b") => {
    const size = Math.round(unit * (kind === "h" ? 0.085 : kind === "s" ? 0.05 : 0.034));
    const w = Math.round(page.w * 0.7);
    const font: FontId = (kit?.fonts[kind === "h" ? 0 : 1] as FontId) ?? (kind === "h" ? "montserrat" : "inter");
    const t = textEl({ text: kind === "h" ? T("Your headline", "Aap ki headline") : kind === "s" ? T("A short subheading", "Mukhtasar subheading") : T("Add details here", "Tafseel yahan likhein"), size, weight: kind === "h" ? 800 : kind === "s" ? 600 : 400, font, w, color: "#111827" });
    add({ ...t, ...freeSpot(page, w, Math.round(size * 1.3)) });
  };
  const addButton = () => {
    const w = Math.round(page.w * 0.36);
    const h = Math.round(unit * 0.1);
    const c = center(w, h);
    const col = kit?.colours[0] ?? "#0f7a55";
    const r = shapeEl("rect", { ...c, w, h, radius: h / 2, fill: col, name: "Button" });
    const size = Math.round(h * 0.42);
    const t = textEl({ text: T("Order now", "Order now"), x: c.x, y: c.y + (h - size * 1.15) / 2, w, size, weight: 600, align: "center", color: "#ffffff", font: (kit?.fonts[1] as FontId) ?? "inter", name: "Button text" });
    api.editPage((pg) => ({ ...pg, els: [...pg.els, r, { ...t, h: Math.ceil(textHeight(t)) }] }));
    setSel([r.id, t.id]);
  };
  const add = (e: El) => api.add(e);
  const addShape = (type: "rect" | "ellipse" | "triangle" | "line", radius = 0) => {
    const s = type === "line" ? { w: Math.round(page.w * 0.5), h: Math.max(4, Math.round(unit * 0.006)) } : { w: Math.round(unit * 0.3), h: Math.round(unit * 0.3) };
    add(shapeEl(type, { ...s, ...center(s.w, s.h), radius, fill: kit?.colours[1] ?? "#0f7a55" }));
  };
  const addGraphic = (g: string) => {
    const s = Math.round(unit * 0.18);
    add({ id: newId(), type: "graphic", graphic: g, ...center(s, s), w: s, h: s, rot: 0, opacity: 1, fill: kit?.colours[0] ?? "#111827" });
  };
  const addImage = (src: string) => {
    const w = Math.round(page.w * 0.6);
    const h = Math.round(w * 0.66);
    add({ id: newId(), type: "image", src, ...center(w, h), w, h, rot: 0, opacity: 1, fill: "#000000", radius: 0 });
  };
  const upload = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return onToast?.(T("Upload a PNG, JPG or WEBP image.", "PNG, JPG ya WEBP image upload karein."));
    if (project().pages.flatMap((pg) => pg.els).filter((e) => e.src?.startsWith("data:")).length >= 3) return onToast?.(T("Up to 3 uploaded photos per design.", "Har design mein zyada se zyada 3 photos."));
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1000 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
        let q = 0.82;
        let url = c.toDataURL("image/jpeg", q);
        while (url.length > 420_000 && q > 0.4) url = c.toDataURL("image/jpeg", (q -= 0.12));
        if (url.length > 440_000) return onToast?.(T("That image is too large.", "Yeh image bohat bari hai."));
        const w = Math.round(page.w * 0.6);
        add({ id: newId(), type: "image", src: url, ...center(w, (w * c.height) / c.width), w, h: Math.round((w * c.height) / c.width), rot: 0, opacity: 1, fill: "#000000" });
      };
      im.src = String(r.result);
    };
    r.readAsDataURL(f);
  };
  const project = () => api.project;

  const exportIt = async (kind: "png" | "pdf") => {
    setBusy(true);
    try {
      if (kind === "png") await downloadPng(page, title);
      else await downloadPdf(api.project, title);
    } catch {
      onToast?.(T("Export failed. Try again.", "Export nahi ho saka. Dobara koshish karein."));
    }
    setBusy(false);
  };

  // ------------------------------------------------------------ handles
  const handles = one && !one.locked && !editing ? (() => {
    const e = one;
    const h = e.type === "text" ? Math.max(e.h, textHeight(e)) : e.h;
    const hs = e.type === "text" ? ["nw", "ne", "sw", "se", "e", "w"] : e.type === "line" ? ["e", "w"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
    return { e, h, hs };
  })() : null;
  const startResize = (ev: RPointer, id: string, handle: string) => {
    ev.stopPropagation();
    const e = page.els.find((x) => x.id === id)!;
    api.checkpoint();
    const pt = toPage(ev);
    setDrag({ kind: "resize", id, handle, sx: pt.x, sy: pt.y, start: { ...e, h: e.type === "text" ? Math.max(e.h, textHeight(e)) : e.h } });
  };
  const startRotate = (ev: RPointer, e: El, h: number) => {
    ev.stopPropagation();
    api.checkpoint();
    setDrag({ kind: "rotate", id: e.id, cx: e.x + e.w / 2, cy: e.y + h / 2 });
  };

  const tabBtn = (id: typeof tab, icon: ReactNode, label: string) => (
    <button onClick={() => { setTab(id); setSheet((sh) => (sh === "tools" && tab === id ? null : "tools")); }} className={`flex shrink-0 flex-col items-center gap-0.5 rounded-md px-2 py-1.5 text-[10px] lg:px-1 ${tab === id ? "bg-violet-100 text-violet-800" : "text-slate-600 hover:bg-slate-100"}`} aria-pressed={tab === id}>
      {icon}
      {label}
    </button>
  );
  const mbtn = (on = false) => `flex h-[52px] min-w-[54px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-semibold ${on ? "bg-violet-100 text-violet-800" : "text-slate-700"}`;
  const btn = "inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] text-slate-700 hover:bg-slate-100 disabled:opacity-40";
  const failing = Object.values(checks).filter((c) => !c.ok && !c.neutral);
  const ordered = Object.entries(checks).sort(([, a], [, b]) => Number(a.ok || !!a.neutral) - Number(b.ok || !!b.neutral));
  /** The badge at the top opens the list of checks (what is wrong and how to fix it) and flashes it. */
  const showChecks = () => {
    setSel([]);
    setSheet("props");
    setFlash(true);
    setTimeout(() => props.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    setTimeout(() => setFlash(false), 1800);
  };

  return (
    <div className="flex min-h-[640px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white" data-testid="design-editor">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-2 py-1.5">
        <button className={btn} onClick={api.undo} disabled={!api.canUndo} title="Undo (Ctrl+Z)"><Undo2 size={16} /></button>
        <button className={btn} onClick={api.redo} disabled={!api.canRedo} title="Redo (Ctrl+Y)"><Redo2 size={16} /></button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <label className="flex items-center gap-1 text-[12px] text-slate-600">
          {T("Background", "Background")}
          <input type="color" aria-label={T("Background colour", "Background ka rang")} value={page.bg === "transparent" ? "#ffffff" : page.bg} onChange={(e) => api.editPage((pg) => ({ ...pg, bg: e.target.value }), true)} onPointerDown={() => api.checkpoint()} className="h-7 w-8 cursor-pointer rounded border border-slate-200" />
        </label>
        <div className="relative">
          <button className={btn} onClick={() => setResizeOpen((o) => !o)} data-testid="design-resize">{T("Resize", "Resize")} · {page.w}×{page.h}</button>
          {resizeOpen && (
            <div className="absolute left-0 top-9 z-40 w-72 rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
              {SIZES.map((s) => (
                <button key={s.id} className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[13px] hover:bg-violet-50" onClick={() => { api.resizePage(s.w, s.h, true); setResizeOpen(false); setFit(true); }}>
                  <span>{s.label}</span>
                  <span className="text-[11px] text-slate-500">{s.w}×{s.h}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <button className={btn} onClick={() => { setFit(false); setZoom((z) => Math.max(0.05, z / 1.25)); }} title="Zoom out"><Minus size={15} /></button>
        <button className={btn} onClick={() => setFit(true)}>{Math.round(zoom * 100)}%</button>
        <button className={btn} onClick={() => { setFit(false); setZoom((z) => Math.min(3, z * 1.25)); }} title="Zoom in"><Plus size={15} /></button>
        <div className="ml-auto flex items-center gap-1">
          {!hideChecks && <button type="button" onClick={showChecks} data-testid="checks-badge" className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ${failing.length ? "bg-amber-50 text-amber-800 ring-amber-300 hover:bg-amber-100" : "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100"}`} title={failing.map((f) => p(f.msg)).join("\n")}>
            {failing.length ? T(`${failing.length} design check${failing.length > 1 ? "s" : ""} to fix`, `${failing.length} design checks theek karne hain`) : T("All design checks pass", "Tamam design checks paas")} <ChevronRight size={13} aria-hidden />
          </button>}
          <button className={btn} disabled={busy} onClick={() => exportIt("png")} data-testid="design-png"><Download size={15} /> PNG</button>
          <button className={btn} disabled={busy} onClick={() => exportIt("pdf")} data-testid="design-pdf"><FileDown size={15} /> PDF</button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[54px_200px_minmax(0,1fr)_250px]">
        {/* tool tabs */}
        <nav className="order-2 flex gap-1 overflow-x-auto border-b border-slate-200 p-1 lg:order-none lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r" aria-label={T("Tools", "Tools")}>
          {tabBtn("text", <Type size={18} />, T("Text", "Text"))}
          {tabBtn("elements", <Shapes size={18} />, T("Elements", "Elements"))}
          {tabBtn("photos", <ImagePlus size={18} />, T("Photos", "Photos"))}
          {tabBtn("brand", <Palette size={18} />, T("Brand", "Brand"))}
          {tabBtn("layers", <Layers size={18} />, T("Layers", "Layers"))}
          <button onClick={() => setSheet((sh) => (sh === "props" ? null : "props"))} className={`flex shrink-0 flex-col items-center gap-0.5 rounded-md px-2 py-1.5 text-[10px] lg:hidden ${sheet === "props" ? "bg-violet-100 text-violet-800" : "text-slate-600 hover:bg-slate-100"}`} aria-pressed={sheet === "props"} data-testid="mobile-props">
            <SlidersHorizontal size={18} />
            {T("Edit & checks", "Edit aur checks")}
          </button>
        </nav>
        {/* tool panel */}
        <div className={`order-3 max-h-[45vh] overflow-auto border-b border-slate-200 p-2 text-[13px] lg:order-none lg:block lg:max-h-[680px] lg:border-b-0 lg:border-r ${sheet === "tools" ? "block" : "hidden"}`}>
          {tab === "text" && (
            <div className="space-y-2">
              <button className="w-full rounded-md border border-slate-200 px-2 py-2 text-left text-lg font-extrabold hover:bg-slate-50" onClick={() => addText("h")} data-testid="add-heading">{T("Add a heading", "Heading lagayein")}</button>
              <button className="w-full rounded-md border border-slate-200 px-2 py-2 text-left font-semibold hover:bg-slate-50" onClick={() => addText("s")}>{T("Add a subheading", "Subheading lagayein")}</button>
              <button className="w-full rounded-md border border-slate-200 px-2 py-2 text-left text-[12px] hover:bg-slate-50" onClick={() => addText("b")}>{T("Add body text", "Body text lagayein")}</button>
              <button className="w-full rounded-md border border-slate-200 px-2 py-2 text-left hover:bg-slate-50" onClick={addButton}><span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white">{T("Order now", "Order now")}</span> {T("Button", "Button")}</button>
              <p className="pt-2 text-[11px] text-slate-500">{T("Double-click text on the canvas to edit it. Drag corners to scale, sides to change the width.", "Text edit karne ke liye canvas par double-click karein. Kone kheench kar bara, side se chaurai badlein.")}</p>
            </div>
          )}
          {tab === "elements" && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button className="flex h-14 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addShape("rect")} aria-label="Square"><span className="h-8 w-8 bg-slate-700" /></button>
                <button className="flex h-14 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addShape("rect", 40)} aria-label="Rounded"><span className="h-8 w-8 rounded-lg bg-slate-700" /></button>
                <button className="flex h-14 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addShape("ellipse")} aria-label="Circle"><span className="h-8 w-8 rounded-full bg-slate-700" /></button>
                <button className="flex h-14 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addShape("triangle")} aria-label="Triangle"><svg width="32" height="30" viewBox="0 0 32 30"><polygon points="16,0 32,30 0,30" fill="#334155" /></svg></button>
                <button className="flex h-14 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addShape("line")} aria-label="Line"><span className="h-1 w-10 bg-slate-700" /></button>
              </div>
              <div className="text-[11px] font-semibold uppercase text-slate-500">{T("Graphics", "Graphics")}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {GRAPHICS.map((g) => (
                  <button key={g.id} title={g.name} aria-label={g.name} className="flex h-11 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50" onClick={() => addGraphic(g.id)}>
                    <svg width="22" height="22" viewBox="0 0 24 24"><path d={g.d} fill="#334155" /></svg>
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === "photos" && (
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-center gap-1 rounded-md border border-dashed border-violet-300 bg-violet-50 px-2 py-2 text-violet-800 hover:bg-violet-100">
                <ImagePlus size={15} /> {T("Upload a photo", "Photo upload")}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <p className="text-[11px] text-slate-500">{T("Up to 3 photos, resized in your browser. Only use photos you have the right to use.", "Zyada se zyada 3 photos, browser mein chhoti ki jati hain. Sirf woh photos jin ka aap ko haq ho.")}</p>
              <div className="text-[11px] font-semibold uppercase text-slate-500">{T("Sample photos", "Sample photos")}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {SCENE_IDS.map((s) => (
                  <button key={s} onClick={() => addImage(`sample:${s}`)} className="overflow-hidden rounded-md border border-slate-200 hover:ring-2 hover:ring-violet-400" title={SCENES[s].name}>
                    <PageView page={{ id: s, name: SCENES[s].name, w: 150, h: 100, bg: "#fff", els: [{ id: `t-${s}`, type: "image", src: `sample:${s}`, x: 0, y: 0, w: 150, h: 100, rot: 0, opacity: 1, fill: "#000" }] }} className="block h-auto w-full" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === "brand" && (
            <div className="space-y-3">
              {kit ? (
                <>
                  <div className="font-semibold">{kit.name}</div>
                  <p className="text-[11px] text-slate-500">{p(kit.voice)} · “{kit.tagline}”</p>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">{T("Brand colours (click to apply)", "Brand rang (lagane ke liye click)")}</div>
                  <div className="flex flex-wrap gap-1.5">{kit.colours.map((c) => <Swatch key={c} c={c} onPick={() => applyColour(c)} />)}</div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">{T("Brand fonts", "Brand fonts")}</div>
                  {kit.fonts.map((f) => (
                    <button key={f} className="block w-full rounded-md border border-slate-200 px-2 py-1.5 text-left hover:bg-slate-50" style={{ fontFamily: FONTS[f as FontId].css }} onClick={() => selected.some((e) => e.type === "text") && api.update(selected.filter((e) => e.type === "text").map((e) => e.id), { font: f as FontId })}>
                      {FONTS[f as FontId].label.split(" (")[0]}
                    </button>
                  ))}
                </>
              ) : (
                <p className="text-[12px] text-slate-500">{T("No brand kit for this brief. Build your own small palette:", "Is brief ke liye brand kit nahi. Apna chhota palette banayein:")}</p>
              )}
              <div className="text-[11px] font-semibold uppercase text-slate-500">{T(`Colours in this design (${pal.length})`, `Is design ke rang (${pal.length})`)}</div>
              <div className="flex flex-wrap gap-1.5">{pal.map((c) => <Swatch key={c} c={c} onPick={() => applyColour(c)} />)}</div>
            </div>
          )}
          {tab === "layers" && (
            <ol className="space-y-1">
              {[...page.els].reverse().map((e) => (
                <li key={e.id} className={`flex items-center gap-1 rounded-md border px-1.5 py-1 ${sel.includes(e.id) ? "border-violet-400 bg-violet-50" : "border-slate-200"}`}>
                  <button className="min-w-0 flex-1 truncate text-left text-[12px]" onClick={() => setSel([e.id])}>{e.name || (e.type === "text" ? `“${(e.text ?? "").slice(0, 18)}”` : e.type === "graphic" ? `Graphic: ${e.graphic}` : e.type)}</button>
                  <button aria-label="Hide" className="p-0.5 text-slate-500" onClick={() => api.update([e.id], { hidden: !e.hidden })}>{e.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                  <button aria-label="Lock" className="p-0.5 text-slate-500" onClick={() => api.update([e.id], { locked: !e.locked })}>{e.locked ? <Lock size={13} /> : <Unlock size={13} />}</button>
                  <button aria-label="Forward" className="p-0.5 text-slate-500" onClick={() => api.reorder(e.id, "up")}><ArrowUp size={13} /></button>
                  <button aria-label="Backward" className="p-0.5 text-slate-500" onClick={() => api.reorder(e.id, "down")}><ArrowDown size={13} /></button>
                </li>
              ))}
              {!page.els.length && <p className="text-[12px] text-slate-500">{T("Nothing on this page yet.", "Is page par abhi kuch nahi.")}</p>}
            </ol>
          )}
        </div>

        {/* canvas */}
        <div className="order-1 flex min-w-0 flex-col bg-slate-100 lg:order-none">
          <div ref={wrap} className="relative min-h-[300px] flex-1 overflow-auto sm:min-h-[520px]" onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
            <div className="flex min-h-full min-w-full items-center justify-center p-2 sm:p-6">
              <div data-canvas className="relative shadow-md" style={{ width: page.w * zoom, height: page.h * zoom, touchAction: "none" }} onPointerDown={onDown} onDoubleClick={(ev) => { const pt = toPage(ev); const e = hit(page, pt.x, pt.y); if (e?.type === "text" && !e.locked) { setSel([e.id]); setEditing(e.id); } }}>
                <PageView page={page} className="absolute inset-0 h-full w-full" />
                {/* selection boxes */}
                {selected.map((e) => {
                  const h = e.type === "text" ? Math.max(e.h, textHeight(e)) : e.h;
                  return <div key={e.id} className={`pointer-events-none absolute border-2 ${e.locked ? "border-slate-400 border-dashed" : "border-violet-500"}`} style={{ left: e.x * zoom, top: e.y * zoom, width: e.w * zoom, height: h * zoom, transform: `rotate(${e.rot}deg)` }} />;
                })}
                {handles && (
                  <div className="absolute" style={{ left: handles.e.x * zoom, top: handles.e.y * zoom, width: handles.e.w * zoom, height: handles.h * zoom, transform: `rotate(${handles.e.rot}deg)` }}>
                    {handles.hs.map((h) => {
                      const x = h.includes("w") ? 0 : h.includes("e") ? 100 : 50;
                      const y = h.includes("n") ? 0 : h.includes("s") ? 100 : 50;
                      return <div key={h} onPointerDown={(ev) => startResize(ev, handles.e.id, h)} className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-violet-500 bg-white before:absolute before:-inset-2.5 before:content-[''] lg:before:hidden" style={{ left: `${x}%`, top: `${y}%`, cursor: `${h}-resize`, touchAction: "none" }} aria-label={`resize ${h}`} />;
                    })}
                    {handles.e.type !== "line" && <div onPointerDown={(ev) => startRotate(ev, handles.e, handles.h)} className="absolute left-1/2 -top-7 h-4 w-4 -translate-x-1/2 cursor-grab rounded-full border-2 border-violet-500 bg-white" title={T("Rotate (Shift: 15° steps)", "Ghumayein (Shift: 15°)")} aria-label="rotate" />}
                  </div>
                )}
                {guides.v.map((x, i) => <div key={`v${i}`} className="pointer-events-none absolute top-0 h-full w-px bg-pink-500" style={{ left: x * zoom }} />)}
                {guides.h.map((y, i) => <div key={`h${i}`} className="pointer-events-none absolute left-0 h-px w-full bg-pink-500" style={{ top: y * zoom }} />)}
                {editing && (() => {
                  const e = page.els.find((x) => x.id === editing);
                  if (!e) return null;
                  return (
                    <textarea
                      autoFocus
                      aria-label={T("Edit text", "Text edit")}
                      className="absolute z-20 resize-none border-2 border-violet-500 bg-white/90 p-0 outline-none"
                      style={{ left: e.x * zoom, top: e.y * zoom, width: e.w * zoom, height: Math.max(e.h, textHeight(e)) * zoom + 8, fontFamily: FONTS[e.font ?? "inter"].css, fontSize: (e.size ?? 32) * zoom, fontWeight: e.weight, lineHeight: e.lineH, textAlign: e.align, color: e.color }}
                      defaultValue={e.text}
                      onFocus={() => api.checkpoint()}
                      onChange={(ev) => api.update([e.id], { text: ev.target.value.slice(0, 400) }, true)}
                      onBlur={() => setEditing(null)}
                      onKeyDown={(ev) => { if (ev.key === "Escape") setEditing(null); }}
                    />
                  );
                })()}
              </div>
            </div>
          </div>
          {/* pages */}
          <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-200 bg-white px-2 py-2">
            {api.project.pages.map((pg, i) => (
              <button key={pg.id} onClick={() => { api.setPageIdx(i); setSel([]); setFit(true); }} className={`shrink-0 rounded-md border-2 p-0.5 ${i === api.pageIdx ? "border-violet-500" : "border-transparent hover:border-slate-300"}`} title={pg.name}>
                <PageView page={pg} width={Math.round((56 * pg.w) / Math.max(pg.w, pg.h))} className="block" />
                <span className="block max-w-[90px] truncate text-[10px] text-slate-600">{i + 1}. {pg.name}</span>
              </button>
            ))}
            {api.project.pages.length < 6 && (
              <>
                <button className={btn} onClick={() => api.addPage()} title={T("Add page", "Page barhayein")}><Plus size={14} /> {T("Page", "Page")}</button>
                <button className={btn} onClick={() => api.addPage(api.pageIdx)} title={T("Duplicate page", "Page duplicate")}><Copy size={14} /></button>
              </>
            )}
            {api.project.pages.length > 1 && <button className={btn} onClick={() => window.confirm(T("Delete this page?", "Yeh page delete karein?")) && api.deletePage(api.pageIdx)} title={T("Delete page", "Page delete")}><Trash2 size={14} /></button>}
          </div>
        </div>

        {/* properties */}
        <aside ref={props} className={`order-4 max-h-[55vh] scroll-mb-24 overflow-auto border-slate-200 p-2 transition-shadow ${flash ? "ring-4 ring-inset ring-amber-400" : ""} text-[12px] lg:order-none lg:block lg:max-h-[720px] lg:border-l ${sheet === "props" ? "block" : "hidden"}`} aria-label={T("Properties", "Properties")}>
          {!selected.length && (
            <div className="space-y-2">
              <div className="font-semibold">{T("Page", "Page")}</div>
              <input className="h-8 w-full rounded border border-slate-300 px-2" value={page.name} onChange={(e) => api.editPage((pg) => ({ ...pg, name: e.target.value.slice(0, 40) }), true)} aria-label={T("Page name", "Page ka naam")} />
              <div className="font-semibold">{failing.length && !hideChecks ? T(`Fix these (${failing.length})`, `Yeh theek karein (${failing.length})`) : T("Design checks (live)", "Design checks (live)")}</div>
              {hideChecks ? <p className="text-[12px] text-slate-500">{T("Hidden until you submit: spot the problems yourself first.", "Submit tak chhupe hain: pehle khud masle pehchanein.")}</p> : <ul className="space-y-1" data-testid="live-checks">
                {ordered.map(([k, r]) => (
                  <li key={k} className={`flex gap-1.5 rounded px-1.5 py-1 ${r.neutral ? "text-slate-600" : r.ok ? "text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                    {r.neutral ? <span className="mt-0.5 shrink-0" aria-hidden>–</span> : r.ok ? <Check size={13} className="mt-0.5 shrink-0" /> : <X size={13} className="mt-0.5 shrink-0" />}
                    <span>{p(r.msg)}</span>
                  </li>
                ))}
              </ul>}
            </div>
          )}
          {selected.length > 0 && (
            <div className="space-y-3">
              <Section title={T("Arrange", "Tarteeb")}>
                <div className="grid grid-cols-6 gap-1">
                  {([["left", AlignStartVertical], ["hcenter", AlignCenterVertical], ["right", AlignEndVertical], ["top", AlignStartHorizontal], ["vcenter", AlignCenterHorizontal], ["bottom", AlignEndHorizontal]] as const).map(([h, Icon]) => (
                    <button key={h} className="flex h-7 items-center justify-center rounded border border-slate-200 hover:bg-slate-50" title={selected.length > 1 ? T(`Align ${h} together`, `Saath align ${h}`) : T(`Align ${h} on page`, `Page par align ${h}`)} onClick={() => api.alignTo(sel, h)}><Icon size={14} /></button>
                  ))}
                </div>
                {one && (
                  <div className="mt-1.5 flex gap-1">
                    <button className="flex h-7 flex-1 items-center justify-center rounded border border-slate-200 hover:bg-slate-50" title={T("Bring to front", "Sab se aagay")} onClick={() => api.reorder(one.id, "top")}><ChevronsUp size={14} /></button>
                    <button className="flex h-7 flex-1 items-center justify-center rounded border border-slate-200 hover:bg-slate-50" title={T("Forward", "Aagay")} onClick={() => api.reorder(one.id, "up")}><ArrowUp size={14} /></button>
                    <button className="flex h-7 flex-1 items-center justify-center rounded border border-slate-200 hover:bg-slate-50" title={T("Backward", "Peeche")} onClick={() => api.reorder(one.id, "down")}><ArrowDown size={14} /></button>
                    <button className="flex h-7 flex-1 items-center justify-center rounded border border-slate-200 hover:bg-slate-50" title={T("Send to back", "Sab se peeche")} onClick={() => api.reorder(one.id, "bottom")}><ChevronsDown size={14} /></button>
                  </div>
                )}
                <div className="mt-1.5 flex gap-1">
                  <button className="flex h-7 flex-1 items-center justify-center gap-1 rounded border border-slate-200 hover:bg-slate-50" onClick={() => api.duplicate(sel)}><Copy size={13} /> {T("Duplicate", "Duplicate")}</button>
                  <button className="flex h-7 items-center justify-center rounded border border-slate-200 px-2 hover:bg-slate-50" onClick={() => api.update(sel, (e) => ({ locked: !e.locked }))}>{selected.every((e) => e.locked) ? <Lock size={13} /> : <Unlock size={13} />}</button>
                  <button className="flex h-7 items-center justify-center rounded border border-rose-200 px-2 text-rose-700 hover:bg-rose-50" onClick={() => api.remove(sel)} aria-label={T("Delete", "Delete")}><Trash2 size={13} /></button>
                </div>
              </Section>
              {one && (
                <Section title={T("Position and size", "Jagah aur size")}>
                  <div className="grid grid-cols-2 gap-1">
                    {(["x", "y", "w", "h"] as const).map((k) => <Num key={k} label={k.toUpperCase()} v={Math.round(one[k])} onChange={(v) => api.update([one.id], { [k]: v } as Partial<El>)} disabled={one.type === "text" && k === "h"} />)}
                    <Num label="°" v={Math.round(one.rot)} onChange={(v) => api.update([one.id], { rot: Math.max(-180, Math.min(180, v)) })} />
                    <Num label="%" v={Math.round(one.opacity * 100)} onChange={(v) => api.update([one.id], { opacity: Math.max(0, Math.min(100, v)) / 100 })} />
                  </div>
                </Section>
              )}
              {one?.type === "text" && (
                <Section title={T("Text", "Text")}>
                  <textarea className="h-16 w-full rounded border border-slate-300 p-1" value={one.text} onChange={(e) => api.update([one.id], { text: e.target.value.slice(0, 400) }, true)} onFocus={() => api.checkpoint()} aria-label={T("Text content", "Text")} />
                  <select className="mt-1 h-8 w-full rounded border border-slate-300" value={one.font} onChange={(e) => api.update([one.id], { font: e.target.value as FontId })} aria-label="Font">
                    {FONT_IDS.map((f) => <option key={f} value={f} style={{ fontFamily: FONTS[f].css }}>{FONTS[f].label}{kit?.fonts.includes(f) ? " ★" : ""}</option>)}
                  </select>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    <Num label={T("Size", "Size")} v={one.size ?? 32} onChange={(v) => api.update([one.id], { size: Math.max(6, Math.min(600, v)) })} />
                    <select className="h-7 rounded border border-slate-300" value={one.weight} onChange={(e) => api.update([one.id], { weight: Number(e.target.value) as 400 | 600 | 800 })} aria-label="Weight">
                      <option value={400}>Regular</option>
                      <option value={600}>Semibold</option>
                      <option value={800}>Bold</option>
                    </select>
                    <Num label={T("Line", "Line")} v={Math.round((one.lineH ?? 1.2) * 100)} onChange={(v) => api.update([one.id], { lineH: Math.max(70, Math.min(300, v)) / 100 })} />
                    <Num label={T("Spacing", "Spacing")} v={one.spacing ?? 0} onChange={(v) => api.update([one.id], { spacing: Math.max(-10, Math.min(60, v)) })} />
                  </div>
                  <div className="mt-1 flex gap-1">
                    {(["left", "center", "right"] as const).map((a) => <button key={a} className={`h-7 flex-1 rounded border text-[11px] ${one.align === a ? "border-violet-500 bg-violet-50" : "border-slate-200"}`} onClick={() => api.update([one.id], { align: a })}>{a}</button>)}
                    <button className={`h-7 w-8 rounded border ${one.weight === 800 ? "border-violet-500 bg-violet-50" : "border-slate-200"}`} onClick={() => api.update([one.id], { weight: one.weight === 800 ? 400 : 800 })} aria-label="Bold"><Bold size={13} className="mx-auto" /></button>
                    <button className={`h-7 w-8 rounded border ${one.italic ? "border-violet-500 bg-violet-50" : "border-slate-200"}`} onClick={() => api.update([one.id], { italic: !one.italic })} aria-label="Italic"><Italic size={13} className="mx-auto" /></button>
                    <button className={`h-7 w-8 rounded border text-[10px] font-bold ${one.upper ? "border-violet-500 bg-violet-50" : "border-slate-200"}`} onClick={() => api.update([one.id], { upper: !one.upper })} aria-label="Uppercase">AA</button>
                  </div>
                  <ColourRow label={T("Text colour", "Text ka rang")} value={one.color ?? "#000000"} kit={kit} used={pal} onChange={(c) => api.update([one.id], { color: c })} />
                  <ContrastBadge page={page} e={one} p={p} />
                </Section>
              )}
              {one && one.type !== "text" && one.type !== "image" && (
                <Section title={T("Colour", "Rang")}>
                  <ColourRow label={T("Fill", "Fill")} value={one.fill === "transparent" ? "#ffffff" : one.fill} kit={kit} used={pal} onChange={(c) => api.update([one.id], { fill: c })} />
                  {(one.type === "rect" || one.type === "ellipse" || one.type === "triangle") && (
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      <Num label={T("Border", "Border")} v={one.strokeW ?? 0} onChange={(v) => api.update([one.id], { strokeW: Math.max(0, Math.min(80, v)), stroke: one.stroke ?? "#111827" })} />
                      {one.type === "rect" && <Num label={T("Corners", "Kone")} v={Math.round(one.radius ?? 0)} onChange={(v) => api.update([one.id], { radius: Math.max(0, v) })} />}
                    </div>
                  )}
                  {(one.strokeW ?? 0) > 0 && <ColourRow label={T("Border colour", "Border rang")} value={one.stroke ?? "#111827"} kit={kit} used={pal} onChange={(c) => api.update([one.id], { stroke: c })} />}
                </Section>
              )}
              {one?.type === "image" && (
                <Section title={T("Photo", "Photo")}>
                  <Num label={T("Corners", "Kone")} v={Math.round(one.radius ?? 0)} onChange={(v) => api.update([one.id], { radius: Math.max(0, v) })} />
                  <p className="mt-1 text-[11px] text-slate-500">{T("Text on photos can't be contrast-checked: put a solid box behind it.", "Photo par text ka contrast check nahi hota: peeche solid box rakhein.")}</p>
                </Section>
              )}
            </div>
          )}
        </aside>
      </div>
      {/* phones: font, size and colour for the selected item, always on screen */}
      {one && !editing && (
        <Portal>
          <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,26,27,.18)] lg:hidden" data-testid="mobile-editbar">
            {quick === "edit" && one.type === "text" && (
              <textarea autoFocus className="block h-20 w-full border-b border-slate-200 p-3 text-base outline-none" value={one.text} onFocus={() => api.checkpoint()} onChange={(e) => api.update([one.id], { text: e.target.value.slice(0, 400) }, true)} aria-label={T("Text content", "Text")} data-testid="mobile-text" />
            )}
            {quick === "font" && one.type === "text" && (
              <div className="flex gap-2 overflow-x-auto border-b border-slate-200 p-2.5" data-testid="mobile-fonts">
                {[...FONT_IDS].sort((a, b) => Number(kit?.fonts.includes(b) ?? false) - Number(kit?.fonts.includes(a) ?? false)).map((f) => (
                  <button key={f} type="button" aria-pressed={one.font === f} onClick={() => api.update([one.id], { font: f })} className={`h-12 shrink-0 rounded-lg border-2 px-3 text-[17px] ${one.font === f ? "border-violet-600 bg-violet-50" : "border-slate-200"}`} style={{ fontFamily: FONTS[f].css }}>
                    {FONTS[f].label.split(" (")[0]}{kit?.fonts.includes(f) ? " ★" : ""}
                  </button>
                ))}
              </div>
            )}
            {quick === "colour" && one.type !== "image" && (
              <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 p-2.5" data-testid="mobile-colours">
                <label className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-slate-300" style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}>
                  <span className="sr-only">{T("Any colour", "Koi bhi rang")}</span>
                  <input type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={(one.type === "text" ? one.color : one.fill === "transparent" ? "#ffffff" : one.fill) ?? "#000000"} onChange={(e) => applyColour(e.target.value)} aria-label={T("Any colour", "Koi bhi rang")} />
                </label>
                {[...new Set([...(kit?.colours ?? []), ...pal.slice(0, 6), ...BASIC])].slice(0, 18).map((c) => (
                  <button key={c} type="button" aria-label={c} aria-pressed={(one.type === "text" ? one.color : one.fill) === c} onClick={() => applyColour(c)} className={`h-11 w-11 shrink-0 rounded-full border-2 ${(one.type === "text" ? one.color : one.fill) === c ? "border-violet-600 ring-2 ring-violet-300" : "border-slate-300"}`} style={{ background: c }} />
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 overflow-x-auto p-1.5">
              {one.type === "text" && (
                <>
                  <button type="button" className={mbtn(quick === "edit")} aria-pressed={quick === "edit"} onClick={() => setQuick((q) => (q === "edit" ? null : "edit"))}><Type size={18} aria-hidden /> {T("Edit", "Edit")}</button>
                  <button type="button" className={mbtn(quick === "font")} aria-pressed={quick === "font"} onClick={() => setQuick((q) => (q === "font" ? null : "font"))} data-testid="mobile-font-btn"><span className="text-[17px] font-bold leading-none" aria-hidden>Aa</span> {T("Font", "Font")}</button>
                </>
              )}
              {one.type !== "image" && (
                <button type="button" className={mbtn(quick === "colour")} aria-pressed={quick === "colour"} onClick={() => setQuick((q) => (q === "colour" ? null : "colour"))} data-testid="mobile-colour-btn"><span className="h-[18px] w-[18px] rounded-full border border-slate-400" style={{ background: one.type === "text" ? one.color : one.fill }} aria-hidden /> {T("Colour", "Rang")}</button>
              )}
              {one.type === "text" && (
                <>
                  <button type="button" className={mbtn()} onClick={() => api.update([one.id], (e) => ({ size: Math.max(6, Math.round((e.size ?? 32) / 1.1)) }))} aria-label={T("Smaller text", "Chhota text")}><Minus size={18} /><span aria-hidden>{one.size}</span></button>
                  <button type="button" className={mbtn()} onClick={() => api.update([one.id], (e) => ({ size: Math.min(600, Math.round((e.size ?? 32) * 1.1) + 1) }))} aria-label={T("Bigger text", "Bara text")}><Plus size={18} />{T("Size", "Size")}</button>
                  <button type="button" className={mbtn(one.weight === 800)} aria-pressed={one.weight === 800} onClick={() => api.update([one.id], { weight: one.weight === 800 ? 400 : 800 })}><Bold size={18} aria-hidden /> {T("Bold", "Bold")}</button>
                </>
              )}
              <button type="button" className={mbtn()} onClick={() => api.duplicate(sel)}><Copy size={18} aria-hidden /> {T("Copy", "Copy")}</button>
              <button type="button" className={`${mbtn()} !text-rose-700`} onClick={() => api.remove(sel)}><Trash2 size={18} aria-hidden /> {T("Delete", "Delete")}</button>
              <button type="button" className={mbtn()} onClick={() => { setSheet("props"); setTimeout(() => props.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }}><SlidersHorizontal size={18} aria-hidden /> {T("More", "Mazeed")}</button>
              <button type="button" className={mbtn()} onClick={() => { setQuick(null); setSel([]); }}><Check size={18} aria-hidden /> {T("Done", "Theek")}</button>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );

  function applyColour(c: string) {
    if (!selected.length) return api.editPage((pg) => ({ ...pg, bg: c }));
    api.update(sel, (e) => (e.type === "text" ? { color: c } : e.type === "image" ? {} : { fill: c }));
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">{title}</div>
      {children}
    </div>
  );
}
function Num({ label, v, onChange, disabled }: { label: string; v: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="flex h-7 items-center gap-1 rounded border border-slate-300 px-1">
      <span className="w-9 shrink-0 text-[10px] text-slate-500">{label}</span>
      <input type="number" disabled={disabled} className="w-full min-w-0 bg-transparent text-[12px] outline-none disabled:text-slate-400" value={v} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(n); }} />
    </label>
  );
}
function Swatch({ c, onPick }: { c: string; onPick: () => void }) {
  return <button aria-label={c} title={c} onClick={onPick} className="h-7 w-7 rounded-md border border-slate-300 shadow-sm" style={{ background: c }} />;
}
function ColourRow({ label, value, onChange, kit, used }: { label: string; value: string; onChange: (c: string) => void; kit?: BrandKit; used: string[] }) {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const set = new Set([...(kit?.colours ?? []), ...used.slice(0, 6), ...BASIC]);
  return (
    <div className="mt-1.5">
      <div className="mb-1 flex items-center gap-1">
        <span className="text-[11px] text-slate-600">{label}</span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="ml-auto h-6 w-7 cursor-pointer rounded border border-slate-200" aria-label={label} />
        <input className="h-6 w-20 rounded border border-slate-300 px-1 font-mono text-[11px]" value={hex} onChange={(e) => { setHex(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value.toLowerCase()); }} aria-label={`${label} hex`} />
      </div>
      <div className="flex flex-wrap gap-1">
        {[...set].slice(0, 16).map((c) => <button key={c} title={c + (kit?.colours.includes(c) ? " (brand)" : "")} aria-label={c} onClick={() => onChange(c)} className={`h-5 w-5 rounded border ${kit?.colours.includes(c) ? "border-violet-500 ring-1 ring-violet-300" : "border-slate-300"}`} style={{ background: c }} />)}
      </div>
    </div>
  );
}
function ContrastBadge({ page, e, p }: { page: Page; e: El; p: (b: { en: string; ur: string }) => string }) {
  const c = textContrast(page, e);
  if (!c) return <p className="mt-1 text-[11px] text-amber-700">{p({ en: "On a photo: contrast can't be measured.", ur: "Photo par: contrast nahi naapa ja sakta." })}</p>;
  const big = (e.size ?? 0) >= Math.min(page.w, page.h) * 0.05;
  const need = big ? 3 : 4.5;
  const ok = c.ratio >= need;
  return <p className={`mt-1 rounded px-1.5 py-1 text-[11px] font-semibold ${ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`} data-testid="contrast-badge">{p({ en: `Contrast ${c.ratio.toFixed(1)}:1 ${ok ? "✓" : `(needs ${need}:1)`}`, ur: `Contrast ${c.ratio.toFixed(1)}:1 ${ok ? "✓" : `(${need}:1 chahiye)`}` })}</p>;
}
