"use client";
// The 3D miniature-city journey (client-only, lazy-loaded). One road through three districts
// (Beginner, Intermediate, Advanced); checkpoints come from the course's real steps; the glowing
// lane ends at the learner's real next step. Mini Sathi always stands at that step (saved progress)
// and hops along the road to the next one when a lesson is completed. Clicking a checkpoint flies
// the camera there (Sathi waves, or looks puzzled at a locked one); clicking it again opens it.
// On touch screens the map only takes gestures after "Tap to explore", so page scrolling works.
import { Maximize2, Minimize2 } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { getSS3D, type JourneyInst, type JourneyItem, type JourneyView3D } from "../three/engine";
import type { CourseId } from "../ds/course";

export type CityHandle = { zoom(f: number): void; select(i: number, move?: boolean): void; getView(): JourneyView3D | null; reset(): void; setWorld(id: string): void; update(items: JourneyItem[], doneI: number, nextI: number): void };

export const JourneyCity3D = forwardRef<CityHandle, {
  course: CourseId;
  items: JourneyItem[];
  world: string;
  selected: number;
  levelNames: Record<"beg" | "int" | "adv", string>;
  kindNames: Record<JourneyItem["kind"], string>;
  view?: JourneyView3D | null;
  onSelect: (i: number, again?: boolean) => void;
  onFail: () => void;
  onReady?: () => void;
  tapLabel: string;
  doneLabel: string;
  legend: React.ReactNode;
  tools: React.ReactNode;
  zoomLabels: { group: string; in: string; out: string; reset: string; full: string; exitFull: string };
}>(function JourneyCity3D({ course, items, world, selected, view, levelNames, kindNames, onSelect, onFail, onReady, tapLabel, doneLabel, legend, tools, zoomLabels }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const inst = useRef<JourneyInst | null>(null);
  const sel = useRef(onSelect);
  sel.current = onSelect;
  const [coarse, setCoarse] = useState(false);
  const [locked, setLocked] = useState(true);
  useEffect(() => setCoarse(window.matchMedia("(pointer: coarse)").matches), []);

  useEffect(() => {
    const el = host.current;
    if (!el || !labels.current || !tip.current) return;
    const api = getSS3D();
    if (!api.ok) return onFail();
    try {
      inst.current = api.journey(el, { course, items, labels: labels.current, tip: tip.current, levelNames, kindNames, selected, world, view, onSelect: (i, again) => sel.current(i, again) });
      onReady?.();
    } catch {
      onFail();
      return;
    }
    return () => {
      inst.current?.dispose();
      inst.current = null;
    };
    // the scene is rebuilt only when the course or the number of steps changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, items.length]);

  useImperativeHandle(ref, () => ({
    zoom: (f) => inst.current?.zoom(f),
    select: (i, move) => inst.current?.select(i, move),
    getView: () => inst.current?.getView() ?? null,
    reset: () => inst.current?.reset(),
    setWorld: (id) => inst.current?.setWorld(id),
    update: (it, d, n) => inst.current?.update(it, d, n),
  }));

  const lockMap = coarse && locked;
  // fullscreen map (the browser's own fullscreen; Esc leaves it)
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === host.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void host.current?.requestFullscreen?.().catch(() => {});
  };
  return (
    <div ref={host} className="ss-jcanvas" data-world={world} data-locked={lockMap ? "" : undefined}>
      <div ref={labels} className="ss-jlabels" aria-hidden />
      <div ref={tip} className="ss-jtip" aria-hidden />
      <div className="ss-jzoom" role="group" aria-label={zoomLabels.group}>
        <button type="button" className="ss-iconbtn" onClick={() => inst.current?.zoom(0.6)} aria-label={zoomLabels.in} title={zoomLabels.in} data-testid="journey-zoom-in">+</button>
        <button type="button" className="ss-iconbtn" onClick={() => inst.current?.zoom(1.6)} aria-label={zoomLabels.out} title={zoomLabels.out} data-testid="journey-zoom-out">−</button>
        <button type="button" className="ss-iconbtn" onClick={() => inst.current?.reset()} aria-label={zoomLabels.reset} title={zoomLabels.reset} data-testid="journey-zoom-reset">⟲</button>
        {typeof document !== "undefined" && document.fullscreenEnabled && (
          <button type="button" className="ss-iconbtn" onClick={toggleFull} aria-pressed={full} aria-label={full ? zoomLabels.exitFull : zoomLabels.full} title={full ? zoomLabels.exitFull : zoomLabels.full} data-testid="journey-fullscreen">
            {full ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
          </button>
        )}
      </div>
      <div className="ss-jtools">
        {tools}
        {coarse && !locked && (
          <button type="button" className="btn btn-sm" onClick={() => setLocked(true)}>
            {doneLabel}
          </button>
        )}
      </div>
      <div className="ss-jlegend">{legend}</div>
      {lockMap && (
        <button type="button" className="ss-jtap" onClick={() => setLocked(false)}>
          <span className="btn btn-ink btn-sm">{tapLabel}</span>
        </button>
      )}
    </div>
  );
});
