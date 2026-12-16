"use client";
// The one Sathi wrapper used across the redesign. It shows the 2D SVG Sathi (with simple bounce
// reactions) and, where allowed, swaps in the 3D Sathi once it has loaded. Reactions come from
// sathiBus (correct answer → celebrate, wrong answer → encourage, waiting for AI → think,
// greeting → wave). Every feature works with the 2D version.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Sathi, type SathiCourse, type SathiPose } from "../brand/Sathi";
import { SATHI_REACT_EVENT, type SathiReaction } from "../nav/sathiBus";
import type { CourseId } from "../ds/course";
import { useReducedMotion } from "../ds/motion";

const load3D = () => import("./Sathi3D");
const Sathi3D = dynamic(() => load3D().then((m) => m.Sathi3D), { ssr: false });
// preload the 3D code as early as possible, so Sathi appears quickly and without a 2D flash
if (typeof window !== "undefined") {
  const go = () => void load3D().catch(() => {});
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => void };
  if (w.requestIdleCallback) w.requestIdleCallback(go);
  else setTimeout(go, 1);
}

const toSathiCourse = (c: CourseId | SathiCourse | null | undefined): SathiCourse =>
  c === "design" ? "canva" : c === "social" ? "marketing" : c === "free" ? "freelance" : c === "excel" || c === "canva" || c === "marketing" || c === "freelance" ? c : null;
export const toCourseId = (c: CourseId | SathiCourse | null | undefined): CourseId | null =>
  c === "canva" ? "design" : c === "marketing" ? "social" : c === "freelance" ? "free" : c === "excel" || c === "design" || c === "social" || c === "free" ? c : null;

const POSE: Record<SathiReaction, SathiPose> = { wave: "wave", celebrate: "cheer", encourage: "support", think: "think", wow: "explain", sad: "sad" };

/** WebGL available and not a very weak phone. Reduce-motion keeps the 3D Sathi, standing still. */
function can3D() {
  if (typeof window === "undefined") return false;
  const mobile = window.matchMedia("(max-width: 760px)").matches || /Mobi|Android/i.test(navigator.userAgent);
  if (mobile && (navigator.hardwareConcurrency || 8) <= 2) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function SathiMascot({
  course = null,
  size = 160,
  pose = "wave",
  allow3D = true,
  listen = true,
  greet = false,
  label,
  className = "",
}: {
  course?: CourseId | SathiCourse | null;
  size?: number;
  pose?: SathiPose;
  allow3D?: boolean;
  listen?: boolean;
  greet?: boolean;
  label?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [reaction, setReaction] = useState<SathiReaction | null>(greet ? "wave" : null);
  // null = still deciding (soft-glow placeholder), true = 3D (placeholder until it fades in), false = 2D
  const [want3D, setWant3D] = useState<boolean | null>(null);
  const [ready3D, setReady3D] = useState(false);
  const api = useRef<{ react: (r: SathiReaction) => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setWant3D(allow3D && size >= 64 && can3D());
  }, [allow3D, size]);
  // if the 3D version has not loaded within 4s, use 2D
  useEffect(() => {
    if (!want3D || ready3D) return;
    const t = setTimeout(() => !api.current && setWant3D(false), 4000);
    return () => clearTimeout(t);
  }, [want3D, ready3D]);

  const play = (r: SathiReaction) => {
    api.current?.react(r);
    setReaction(r);
    clearTimeout(timer.current);
    // wrong answer: sad for about a second, then encouraging
    timer.current = setTimeout(() => (r === "sad" ? play("encourage") : setReaction(null)), r === "think" ? 2200 : r === "sad" ? 1050 : 1300);
  };
  useEffect(() => {
    if (!listen) return;
    const on = (e: Event) => play((e as CustomEvent<SathiReaction>).detail);
    window.addEventListener(SATHI_REACT_EVENT, on);
    return () => window.removeEventListener(SATHI_REACT_EVENT, on);
  });
  useEffect(() => {
    if (!greet) return;
    const t = setTimeout(() => setReaction(null), 1300);
    return () => clearTimeout(t);
  }, [greet]);

  const sc = toSathiCourse(course);
  const aria = label ?? "Sathi, your SkillSathi learning companion";
  return (
    <div className={`ss-sathi-stage ${className}`} style={{ minHeight: size }} role="img" aria-label={aria}>
      {want3D !== false && !ready3D && <div className="ss-sathi-glow" aria-hidden />}
      {want3D && (
        <div className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${ready3D ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}>
          <Sathi3D
            course={toCourseId(course)}
            onFail={() => setWant3D(false)}
            onReady={(a) => {
              api.current = a;
              setReady3D(true);
              if (greet) a.react("wave");
            }}
            onTap={() => play("wave")}
          />
        </div>
      )}
      {want3D === false && (
        <button type="button" tabIndex={-1} aria-hidden onClick={() => play("wave")} className={`ss-sathi-2d absolute inset-0 cursor-pointer ${reaction ? `r-${reaction}` : reduced ? "" : "idle"}`}>
          <Sathi pose={reaction ? POSE[reaction] : pose} course={sc} size={size} title="" aria-hidden />
        </button>
      )}
    </div>
  );
}
