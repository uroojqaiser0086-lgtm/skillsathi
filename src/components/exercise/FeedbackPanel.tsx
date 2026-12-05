"use client";
import { Bot, CheckCircle2, CircleHelp, FlaskConical, Lightbulb, Wrench, XCircle, AlertTriangle, Zap } from "lucide-react";
import type { GradeSuccess } from "@/lib/types";
import { useApp } from "../AppProvider";
import { VERDICT_STYLE } from "../ui";

const ICON = { correct: CheckCircle2, partly: AlertTriangle, incorrect: XCircle, unsure: CircleHelp };

/** Shows the verdict, the exact mistakes, how to fix them, and any follow-up question. */
export function FeedbackPanel({ result }: { result: GradeSuccess }) {
  const { t, p } = useApp();
  const style = VERDICT_STYLE[result.verdict];
  const Icon = ICON[result.verdict];
  return (
    <div className={`pop-in rounded-2xl border-2 p-5 ${style.box}`} role="status" aria-live="polite" data-testid="feedback" data-verdict={result.verdict}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`flex items-center gap-2 text-xl font-extrabold ${style.text}`}>
          <Icon className="h-6 w-6" aria-hidden /> {t(result.verdict)}
        </p>
        <div className="flex items-center gap-2">
          {result.xpAwarded > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-gold-100 px-2 py-1 text-sm font-bold text-gold-700" data-testid="xp-awarded">
              <Zap className="h-4 w-4" aria-hidden /> +{result.xpAwarded} XP
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${result.source === "n8n" ? "bg-iris-100 text-iris-700" : "bg-sand text-muted"}`}
            data-testid="eval-source"
          >
            {result.source === "n8n" ? <Bot className="h-3.5 w-3.5" aria-hidden /> : <FlaskConical className="h-3.5 w-3.5" aria-hidden />}
            {result.source === "n8n" ? t("sourceAi") : t("sourceDemo")}
          </span>
        </div>
      </div>

      {result.shown.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-bold">{t("whatWasWrong")}</p>
          <ul className="mt-1.5 space-y-1">
            {result.shown.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.text} bg-current`} aria-hidden />
                {p(s)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.fix.length > 0 && (
        <div className="mt-4">
          <p className="flex items-center gap-1 text-sm font-bold">
            <Wrench className="h-4 w-4" aria-hidden /> {t("howToFix")}
          </p>
          <ul className="mt-1.5 space-y-1">
            {result.fix.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden />
                {p(s)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.follow && (
        <div className="mt-4 rounded-xl bg-white p-3">
          <p className="text-sm font-bold text-iris-700">{t("followUp")}</p>
          <p className="mt-1 font-semibold" data-testid="follow-up">{p(result.follow)}</p>
        </div>
      )}

      {result.explanation && (
        <div className="mt-4 rounded-xl bg-white/70 p-3">
          <p className="flex items-center gap-1 text-sm font-bold">
            <Lightbulb className="h-4 w-4 text-gold-500" aria-hidden /> {t("modelAnswer")}
          </p>
          <p className="mt-1 text-sm">{p(result.explanation)}</p>
        </div>
      )}
    </div>
  );
}
