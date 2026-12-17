"use client";
// Keeps the top bar from overlapping at any width, language or badge. It measures the real items and
// picks the roomiest layout that fits (the rules for each step are in redesign.css, [data-fit]):
//   0 everything · 1 language and motion move to the account menu · 2 tighter links, short admin badge
//   3 small labels under the icons · 4 icons only
import { useEffect, useLayoutEffect, type RefObject } from "react";

const MAX = 4;
const GAP = 16;
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useHeaderFit(row: RefObject<HTMLElement | null>, links: RefObject<HTMLElement | null>, tools: RefObject<HTMLElement | null>, key: string) {
  useIso(() => {
    const el = row.current;
    if (!el) return;
    const fits = () => {
      const r = el.getBoundingClientRect();
      const inner = r.right - parseFloat(getComputedStyle(el).paddingRight);
      const right = tools.current!.getBoundingClientRect();
      const left = links.current!.getBoundingClientRect();
      if (right.right > inner + 0.5) return false;
      return left.width === 0 || right.left - left.right >= GAP; // the links are hidden on phones and tablets
    };
    const fit = () => {
      for (let i = 0; i <= MAX; i++) {
        el.dataset.fit = String(i);
        if (fits()) return;
      }
    };
    fit();
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w) return;
      w = el.clientWidth;
      fit();
    });
    ro.observe(el);
    let alive = true;
    document.fonts?.ready.then(() => alive && fit());
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
