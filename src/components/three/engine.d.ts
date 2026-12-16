// Types for the ported Three.js engine (engine.js). Client-only.
export type Reaction = "wave" | "celebrate" | "encourage" | "think" | "wow" | "sad";
export type JourneyItem = { title: string; kind: "lesson" | "practice" | "sim" | "project"; lvl: "beg" | "int" | "adv"; st: "d" | "n" | "o" | "l" };
export type SathiInst = { react(r: Reaction): void; setCourse(c: string | null): void; dispose(): void };
export type JourneyView3D = { p: number[]; t: number[] };
export type JourneyInst = { zoom(f: number): void; select(i: number, move?: boolean): void; getView(): JourneyView3D; reset(): void; resize(): void; setWorld(id: string): void; update(items: JourneyItem[], doneI: number, nextI: number): void; dispose(): void };
export type JourneyOpts = {
  course: "excel" | "design" | "social" | "free";
  items: JourneyItem[];
  labels: HTMLElement;
  tip: HTMLElement;
  levelNames: Record<"beg" | "int" | "adv", string>;
  kindNames: Record<JourneyItem["kind"], string>;
  selected?: number;
  world?: string;
  view?: JourneyView3D | null;
  onSelect(i: number, again?: boolean): void;
};
export type SS3D = { ok: false } | { ok: true; sathi(el: HTMLElement, opts?: { course?: string | null; onClick?: boolean }): SathiInst; journey(el: HTMLElement, opts: JourneyOpts): JourneyInst };
export function getSS3D(): SS3D;
