"use client";
// The frame every Sathi side panel uses: above the top bar and the phone tab bar, with a clear close
// button, and closable by tapping outside, pressing Esc or using the phone's back gesture.
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";

/** Esc and the phone's Back close the panel instead of leaving the page. */
export function usePanelClose(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", esc);
    const phone = window.matchMedia("(pointer: coarse), (max-width: 1023px)").matches;
    const back = () => close.current();
    if (phone) {
      // One extra history entry per page; closing with X keeps it, and the next panel reuses it.
      if (!window.history.state?.ssPanel) window.history.pushState({ ...window.history.state, ssPanel: true }, "");
      window.addEventListener("popstate", back);
    }
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("popstate", back);
    };
  }, [open]);
}

export function PanelCloseButton({ onClose, label }: { onClose: () => void; label?: string }) {
  const { p } = useApp();
  return (
    <button type="button" onClick={onClose} aria-label={label ?? p({ en: "Close", ur: "Band karein" })} data-testid="panel-close" className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 hover:bg-slate-100">
      <X className="h-5 w-5" aria-hidden /> {p({ en: "Close", ur: "Band" })}
    </button>
  );
}

export function PanelFrame({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  usePanelClose(true, onClose);
  return (
    <Portal>
      <div className="fixed inset-0 z-[75] flex justify-end" role="dialog" aria-modal="true" aria-label={label}>
        <div className="absolute inset-0 bg-slate-900/30" onClick={onClose} aria-hidden data-testid="panel-backdrop" />
        {/* on phones a strip of the page stays visible on the left, so "tap outside" is possible */}
        <div className="relative flex h-full w-[calc(100%-36px)] max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">{children}</div>
      </div>
    </Portal>
  );
}
