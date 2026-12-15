"use client";
import type { PublicExercise, Verdict } from "@/lib/types";
import { submitsOnEnter } from "@/lib/answerKeys";
import { useApp } from "../AppProvider";

/** Multiple choice and true/false. */
export function ChoiceInput({
  ex,
  value,
  onChange,
  locked,
  verdict,
}: {
  ex: PublicExercise;
  value: string;
  onChange: (v: string) => void;
  locked: boolean;
  verdict?: Verdict;
}) {
  const { p } = useApp();
  return (
    <div role="radiogroup" className={`grid gap-3 ${ex.type === "true_false" ? "grid-cols-2" : ""}`}>
      {(ex.options ?? []).map((o, i) => {
        const selected = value === o.id;
        const tone =
          selected && locked
            ? verdict === "correct"
              ? "border-jade-500 bg-jade-50"
              : "border-coral-500 bg-coral-50"
            : selected
              ? "border-jade-500 bg-jade-50 shadow-[0_3px_0_0_var(--color-jade-300)]"
              : "border-line bg-white shadow-[0_3px_0_0_var(--color-line)] hover:bg-sand";
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={locked}
            onClick={() => onChange(o.id)}
            className={`focus-ring flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left font-semibold transition disabled:cursor-default ${tone}`}
            data-testid={`option-${o.id}`}
          >
            {ex.type !== "true_false" && (
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-bold ${selected ? "border-jade-500 text-jade-700" : "border-line text-muted"}`}>
                {String.fromCharCode(65 + i)}
              </span>
            )}
            <span className={ex.type === "true_false" ? "w-full text-center" : ""}>{p(o.text)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Short written answers, numbers and formulas. */
export function WrittenInput({ ex, value, onChange, locked, onSubmit }: { ex: PublicExercise; value: string; onChange: (v: string) => void; locked: boolean; onSubmit?: () => void }) {
  const { p, t } = useApp();
  const oneLine = ex.checkType === "number" || ex.checkType === "formula";
  const common = {
    value,
    disabled: locked,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    placeholder: p(ex.placeholder) || t("typeAnswer"),
    "aria-label": t("typeAnswer"),
    "data-testid": "answer-input",
    maxLength: 2000,
  };
  return oneLine ? (
    <input {...common} enterKeyHint="done" onKeyDown={(e) => { if (onSubmit && submitsOnEnter(e.nativeEvent, { multiline: false, value, busy: locked })) { e.preventDefault(); onSubmit(); } }} className={`input disabled:bg-sand ${ex.checkType === "formula" ? "font-mono" : ""}`} inputMode={ex.checkType === "number" ? "decimal" : "text"} autoComplete="off" spellCheck={false} />
  ) : (
    <textarea {...common} rows={5} className="input resize-y disabled:bg-sand" />
  );
}
