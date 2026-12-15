"use client";
// Celebration modal (lesson complete, level complete). Sathi celebrates in the course outfit and
// confetti plays (skipped with reduced motion). Traps focus and closes with Esc.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useApp } from "../AppProvider";
import { SathiMascot } from "../sathi/SathiMascot";
import type { CourseId } from "./course";
import { confetti } from "./motion";
import { sathiBus } from "../nav/sathiBus";

export function Celebrate({
  open,
  onClose,
  eyebrow,
  title,
  text,
  xp,
  course,
  primary,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  text?: string;
  xp?: number | null;
  course?: CourseId | null;
  primary?: { href: string; label: string; testId?: string };
}) {
  const { p } = useApp();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    confetti();
    const t = setTimeout(() => sathiBus.emit("celebrate"), 250);
    const prev = document.activeElement as HTMLElement | null;
    setTimeout(() => box.current?.querySelector<HTMLElement>("a,button")?.focus(), 50);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  return (
    <div className="ss-celebrate" role="dialog" aria-modal="true" aria-labelledby="cel-title" onClick={(e) => e.target === e.currentTarget && onClose()} data-testid="celebrate">
      <div ref={box} className="card-in" data-course={course ?? undefined}>
        <div className="relative -mx-2 -mt-3 mb-2 h-[190px]">
          <SathiMascot course={course ?? null} size={180} pose="celebrate" />
        </div>
        {eyebrow && <p className="eyebrow !text-gold-700">{eyebrow}</p>}
        <h2 id="cel-title" className="mt-1 font-display text-[1.9rem] font-bold">{title}</h2>
        {text && <p className="mt-2 text-muted">{text}</p>}
        {xp ? <p className="mt-3"><span className="ss-xp">+{xp} XP</span></p> : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {primary && (
            <Link href={primary.href} className="btn btn-primary" onClick={onClose} data-testid={primary.testId}>
              {primary.label}
            </Link>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {p({ en: "Stay here", ur: "Yahin rahein" })}
          </button>
        </div>
      </div>
    </div>
  );
}
