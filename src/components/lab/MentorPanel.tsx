"use client";
// Sathi Marketing Mentor: available on every step. Suggested questions change with the step;
// the server sends the learner's own campaign (and results) to the AI with each question.
import { AiText } from "../AiText";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import type { Bi } from "@content/lab";
import { MENTOR_MAX_QUESTION, type MentorStep } from "@/lib/lab/api";
import { useApp } from "../AppProvider";

export type MentorMsg = { role: "you" | "mentor" | "error"; text: string };

const SUGGEST: Record<MentorStep, Bi[]> = {
  business: [
    { en: "Who is the ideal customer for this business?", ur: "Is business ka ideal customer kaun hai?" },
    { en: "Which objective fits this goal, and why?", ur: "Kaunsa objective is goal se milta hai, aur kyun?" },
  ],
  campaign: [
    { en: "Why should I choose Traffic instead of Awareness?", ur: "Mujhe Awareness ki jagah Traffic kyun chunna chahiye?" },
    { en: "What's the difference between campaign, ad set and ad?", ur: "Campaign, ad set aur ad mein kya farq hai?" },
  ],
  adset: [
    { en: "Is this audience too broad?", ur: "Kya yeh audience bohat wasee hai?" },
    { en: "Is my daily budget sufficient?", ur: "Kya mera rozana budget kaafi hai?" },
    { en: "Should I use Advantage+ or manual placements?", ur: "Advantage+ use karun ya manual placements?" },
  ],
  ad: [
    { en: "How can I improve my advertisement?", ur: "Main apna ad kaise behtar karun?" },
    { en: "Which creative suits my placements?", ur: "Kaunsa creative meri placements ke liye theek hai?" },
  ],
  review: [
    { en: "Is anything in my campaign likely to waste money?", ur: "Kya meri campaign mein kuch paisa zaya kar sakta hai?" },
    { en: "Am I ready to launch?", ur: "Kya main launch ke liye tayyar hoon?" },
  ],
  results: [
    { en: "Why did my campaign receive impressions but very few clicks?", ur: "Meri campaign ko impressions mile lekin clicks bohat kam kyun?" },
    { en: "What does ROAS mean?", ur: "ROAS ka matlab kya hai?" },
    { en: "What should I change first?", ur: "Pehle kya badlun?" },
  ],
};

export function MentorPanel({
  open,
  onClose,
  step,
  messages,
  busy,
  usage,
  draft,
  setDraft,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  step: MentorStep;
  messages: MentorMsg[];
  busy: boolean;
  usage: { used: number; limit: number } | null;
  draft: string;
  setDraft: (s: string) => void;
  onSend: (q: string) => void;
}) {
  const { p } = useApp();
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView, and an effect must not return one.
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);
  useEffect(() => {
    if (open && !focused) {
      input.current?.focus();
      setFocused(true);
    }
    if (!open) setFocused(false);
  }, [open, focused]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim() && !busy) onSend(draft.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 lg:bg-transparent" role="dialog" aria-modal="true" aria-label={p({ en: "Sathi Marketing Mentor", ur: "Sathi Marketing Mentor" })} data-testid="mentor-panel">
      <div className="absolute inset-0 lg:hidden" onClick={onClose} aria-hidden />
      <div className="relative flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-md lg:border-l lg:border-slate-200">
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 p-4">
          <div>
            <h2 className="flex items-center gap-2 font-extrabold text-slate-900">
              <Sparkles className="h-5 w-5 text-iris-600" aria-hidden /> Sathi Marketing Mentor
            </h2>
            <p className="text-xs text-slate-500">
              {p({ en: "Guides you; you make the decisions.", ur: "Rehnumai karta hai; faisle aap karte hain." })}
              {usage && ` · ${usage.used}/${usage.limit} ${p({ en: "this month", ur: "is mahine" })}`}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={p({ en: "Close Mentor", ur: "Mentor band karein" })}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <p className="rounded-xl bg-iris-50 p-3 text-sm text-slate-700">
              {p({
                en: "Ask me anything about your campaign. I can see your business, settings and results, so my answers are about your campaign. I'll help you think it through rather than give you the answer.",
                ur: "Apni campaign ke baare mein kuch bhi poochein. Main aap ka business, settings aur nataij dekh sakta hoon, is liye jawab aap ki campaign ke baare mein honge. Main jawab dene ke bajaye sochne mein madad karunga.",
              })}
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "you" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                  m.role === "you" ? "bg-[#1b74e4] text-white" : m.role === "error" ? "bg-red-50 text-red-800" : "bg-slate-100 text-slate-900"
                }`}
                data-testid={m.role === "mentor" ? "mentor-reply" : m.role === "error" ? "mentor-error" : undefined}
              >
                {m.role === "you" ? m.text : <AiText text={m.text} />}
              </div>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Mentor is thinking…", ur: "Mentor soch raha hai…" })}
            </p>
          )}
          <div ref={end} />
        </div>

        <div className="border-t border-slate-200 p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {SUGGEST[step].map((q, i) => (
              <button key={i} type="button" disabled={busy} onClick={() => onSend(p(q))} className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#1b74e4] hover:text-[#1b74e4] disabled:opacity-50">
                {p(q)}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex items-end gap-2">
            <textarea
              ref={input}
              rows={2}
              value={draft}
              maxLength={MENTOR_MAX_QUESTION}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) submit(e);
              }}
              placeholder={p({ en: "Ask about your campaign…", ur: "Apni campaign ke baare mein poochein…" })}
              className="flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1b74e4] focus:ring-2 focus:ring-[#1b74e4]/25"
              aria-label={p({ en: "Your question", ur: "Aap ka sawal" })}
              data-testid="mentor-input"
            />
            <button type="submit" disabled={busy || !draft.trim()} className="rounded-xl bg-[#1b74e4] p-3 text-white disabled:opacity-50" aria-label={p({ en: "Send", ur: "Bhejein" })} data-testid="mentor-send">
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
