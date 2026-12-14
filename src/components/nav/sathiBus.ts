// Tiny event bus so any page (nav button, home card, lesson "Ask Sathi") can open the global
// Ask Sathi panel, optionally with a question already typed.
export const SATHI_EVENT = "ss-open-sathi";
export function openSathi(question?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SATHI_EVENT, { detail: { question } }));
}
