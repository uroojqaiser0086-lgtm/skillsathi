// Tiny event bus so any page (nav button, home card, lesson "Ask Sathi") can open the global
// Ask Sathi panel, optionally with a question already typed.
export const SATHI_EVENT = "ss-open-sathi";
export function openSathi(question?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SATHI_EVENT, { detail: { question } }));
}

/** Sathi's reactions, fired from existing handlers (correct answer, wrong answer, lesson done,
 *  waiting for AI, greeting). Purely visual: every visible Sathi listens and plays it. */
export type SathiReaction = "wave" | "celebrate" | "encourage" | "think" | "wow" | "sad";
export const SATHI_REACT_EVENT = "ss-sathi-react";
export const sathiBus = {
  emit(reaction: SathiReaction) {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SATHI_REACT_EVENT, { detail: reaction }));
  },
};
