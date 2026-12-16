"use client";
// 3D Sathi (client-only, loaded lazily with next/dynamic from SathiMascot). Idle breathing bob,
// blinking, turns towards the pointer; tap → wave. The course outfit only changes accessories.
// The scene is disposed on unmount so page changes don't leak memory.
import { useEffect, useRef } from "react";
import { getSS3D, type Reaction, type SathiInst } from "../three/engine";
import type { CourseId } from "../ds/course";

export function Sathi3D({ course, onReady, onTap, onFail }: { course: CourseId | null; onReady: (api: { react: (r: Reaction) => void }) => void; onTap?: () => void; onFail?: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const inst = useRef<SathiInst | null>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    const host = el.current;
    if (!host) return;
    const api = getSS3D();
    if (!api.ok) return onFail?.();
    let i: SathiInst;
    try {
      i = api.sathi(host, { course, onClick: Boolean(onTap) });
    } catch {
      onFail?.();
      return;
    }
    inst.current = i;
    const tap = () => {
      i.react("wave");
      onTap?.();
    };
    if (onTap) host.addEventListener("click", tap);
    ready.current({ react: (r) => inst.current?.react(r) });
    return () => {
      host.removeEventListener("click", tap);
      i.dispose();
      inst.current = null;
    };
    // the course is applied below without rebuilding the scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    inst.current?.setCourse(course);
  }, [course]);
  return <div ref={el} className="ss-sathi-stage absolute inset-0" />;
}
