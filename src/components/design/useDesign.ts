"use client";
// Design state: the project, the current page, the selection and undo/redo.
import { useCallback, useRef, useState } from "react";
import { newId, textHeight, type El, type Page, type Project } from "@/lib/design/model";

const MAX = 80;
export type Snap = { v: number[]; h: number[] };

export function useDesign(initial: Project) {
  const [project, setProject] = useState<Project>(initial);
  const [pageIdx, setPageIdx] = useState(0);
  const [sel, setSel] = useState<string[]>([]);
  const past = useRef<Project[]>([]);
  const future = useRef<Project[]>([]);
  const [, tick] = useState(0);
  const page = project.pages[Math.min(pageIdx, project.pages.length - 1)];

  /** Change the project. Pass merge=true for continuous changes (dragging) so they undo as one step. */
  const commit = useCallback((fn: (p: Project) => Project, merge = false) => {
    setProject((cur) => {
      const n = fn(cur);
      if (n === cur) return cur;
      if (!merge) {
        past.current.push(cur);
        if (past.current.length > MAX) past.current.shift();
        future.current = [];
      }
      return n;
    });
    tick((x) => x + 1);
  }, []);
  const checkpoint = useCallback(() => {
    past.current.push(project);
    if (past.current.length > MAX) past.current.shift();
    future.current = [];
    tick((x) => x + 1);
  }, [project]);
  const undo = useCallback(() => {
    const p = past.current.pop();
    if (!p) return;
    setProject((cur) => (future.current.push(cur), p));
    setSel([]);
    tick((x) => x + 1);
  }, []);
  const redo = useCallback(() => {
    const n = future.current.pop();
    if (!n) return;
    setProject((cur) => (past.current.push(cur), n));
    tick((x) => x + 1);
  }, []);
  const load = useCallback((p: Project) => {
    past.current = [];
    future.current = [];
    setProject(p);
    setPageIdx(0);
    setSel([]);
    tick((x) => x + 1);
  }, []);

  const editPage = useCallback((fn: (p: Page) => Page, merge = false, idx = pageIdx) => commit((pr) => ({ pages: pr.pages.map((p, i) => (i === idx ? fn(p) : p)) }), merge), [commit, pageIdx]);

  const update = useCallback(
    (ids: string[], patch: Partial<El> | ((e: El) => Partial<El>), merge = false) =>
      editPage((p) => ({
        ...p,
        els: p.els.map((e) => {
          if (!ids.includes(e.id)) return e;
          const n = { ...e, ...(typeof patch === "function" ? patch(e) : patch) };
          if (n.type === "text") n.h = Math.max(20, Math.ceil(textHeight(n)));
          return n;
        }),
      }), merge),
    [editPage],
  );
  const add = useCallback(
    (e: El) => {
      editPage((p) => ({ ...p, els: [...p.els, e.type === "text" ? { ...e, h: Math.ceil(textHeight(e)) } : e] }));
      setSel([e.id]);
    },
    [editPage],
  );
  const remove = useCallback(
    (ids: string[]) => {
      editPage((p) => ({ ...p, els: p.els.filter((e) => !ids.includes(e.id) || e.locked) }));
      setSel([]);
    },
    [editPage],
  );
  const duplicate = useCallback(
    (ids: string[]) => {
      const copies: El[] = page.els.filter((e) => ids.includes(e.id)).map((e) => ({ ...e, id: newId(), x: e.x + 30, y: e.y + 30, locked: false }));
      editPage((p) => ({ ...p, els: [...p.els, ...copies] }));
      setSel(copies.map((c) => c.id));
    },
    [editPage, page],
  );
  const paste = useCallback(
    (els: El[]) => {
      const copies = els.map((e) => ({ ...e, id: newId(), x: e.x + 20, y: e.y + 20 }));
      editPage((p) => ({ ...p, els: [...p.els, ...copies] }));
      setSel(copies.map((c) => c.id));
    },
    [editPage],
  );
  const reorder = useCallback(
    (id: string, how: "up" | "down" | "top" | "bottom") =>
      editPage((p) => {
        const els = [...p.els];
        const i = els.findIndex((e) => e.id === id);
        if (i < 0) return p;
        const [e] = els.splice(i, 1);
        const j = how === "up" ? Math.min(els.length, i + 1) : how === "down" ? Math.max(0, i - 1) : how === "top" ? els.length : 0;
        els.splice(j, 0, e);
        return { ...p, els };
      }),
    [editPage],
  );
  const alignTo = useCallback(
    (ids: string[], how: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom") => {
      const els = page.els.filter((e) => ids.includes(e.id));
      if (!els.length) return;
      // one element: align to the page; several: align to their combined box
      const box = els.length === 1 ? { x1: 0, y1: 0, x2: page.w, y2: page.h } : { x1: Math.min(...els.map((e) => e.x)), y1: Math.min(...els.map((e) => e.y)), x2: Math.max(...els.map((e) => e.x + e.w)), y2: Math.max(...els.map((e) => e.y + e.h)) };
      update(ids, (e) => (how === "left" ? { x: box.x1 } : how === "right" ? { x: box.x2 - e.w } : how === "hcenter" ? { x: (box.x1 + box.x2) / 2 - e.w / 2 } : how === "top" ? { y: box.y1 } : how === "bottom" ? { y: box.y2 - e.h } : { y: (box.y1 + box.y2) / 2 - e.h / 2 }));
    },
    [page, update],
  );

  const addPage = useCallback(
    (copyOf?: number) => {
      const base = project.pages[copyOf ?? pageIdx];
      const np: Page = copyOf !== undefined ? { ...base, id: newId(), name: `${base.name} copy`, els: base.els.map((e) => ({ ...e, id: newId() })) } : { id: newId(), name: `Page ${project.pages.length + 1}`, w: base.w, h: base.h, bg: "#ffffff", els: [] };
      commit((pr) => ({ pages: [...pr.pages, np].slice(0, 6) }));
      setPageIdx(Math.min(5, project.pages.length));
      setSel([]);
    },
    [commit, project, pageIdx],
  );
  const deletePage = useCallback(
    (i: number) => {
      if (project.pages.length <= 1) return;
      commit((pr) => ({ pages: pr.pages.filter((_, j) => j !== i) }));
      setPageIdx(0);
      setSel([]);
    },
    [commit, project],
  );
  /** Resize the page; elements scale with it so the layout survives. */
  const resizePage = useCallback(
    (w: number, h: number, scale: boolean) =>
      editPage((p) => {
        if (!scale) return { ...p, w, h };
        const k = Math.min(w / p.w, h / p.h);
        const ox = (w - p.w * k) / 2;
        const oy = (h - p.h * k) / 2;
        return {
          ...p,
          w,
          h,
          els: p.els.map((e) => {
            const big = e.w >= p.w * 0.95 && e.h >= p.h * 0.95;
            if (big) return { ...e, x: 0, y: 0, w, h };
            const n = { ...e, x: e.x * k + ox, y: e.y * k + oy, w: e.w * k, h: e.h * k };
            if (e.type === "text") n.size = Math.max(6, Math.round((e.size ?? 32) * k));
            return n;
          }),
        };
      }),
    [editPage],
  );

  return { project, page, pageIdx, setPageIdx, sel, setSel, commit, checkpoint, undo, redo, load, editPage, update, add, remove, duplicate, paste, reorder, alignTo, addPage, deletePage, resizePage, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
export type DesignApi = ReturnType<typeof useDesign>;
