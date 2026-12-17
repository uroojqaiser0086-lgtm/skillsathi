"use client";
// Panels and dialogs opened inside a page draw at the end of <body>. The page content sits in its own
// layer below the top bar, so a panel left inside it had its header (and close button) covered.
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function Portal({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>("[data-design-fonts]") ?? document.body), []);
  return host ? createPortal(<div className="text-slate-900">{children}</div>, host) : null;
}
