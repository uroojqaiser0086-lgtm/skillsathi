// Keyboard rule for answer boxes: Enter in a one-line box submits (like "Check answer").
// Multi-line boxes keep Enter as a new line. Empty answers, busy boxes and IME composition never submit.
export function submitsOnEnter(
  e: { key: string; shiftKey?: boolean; isComposing?: boolean; keyCode?: number },
  box: { multiline: boolean; value: string; busy: boolean },
): boolean {
  if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return false;
  if (box.multiline || box.busy) return false;
  return box.value.trim() !== "";
}

/** One submit at a time per key, even if Enter is pressed twice before React re-renders. */
export function makeSubmitGuard() {
  const busy = new Set<string>();
  return {
    start(id: string): boolean {
      if (busy.has(id)) return false;
      busy.add(id);
      return true;
    },
    end(id: string) {
      busy.delete(id);
    },
  };
}
