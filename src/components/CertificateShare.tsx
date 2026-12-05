"use client";
import { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Printer, Share2, Sparkles } from "lucide-react";

type ShareText = { linkedin: string; whatsapp: string; source: string } | null;

function CopyButton({ text, label, testId }: { text: string; label: string; testId?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-ghost"
      data-testid={testId}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* clipboard blocked: ignore */
        }
      }}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : label}
    </button>
  );
}

/** Share and print buttons for a certificate page, plus the AI-written post. Hidden when printing. */
export function CertificateShare({ name, course, share }: { name: string; course: string; share: ShareText }) {
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.href), []);
  const waText = `${share?.whatsapp ?? `I just earned my ${course} certificate on SkillSathi! 🎉`} ${url}`;

  return (
    <div className="print:hidden">
      <div className="mt-6 flex flex-wrap justify-center gap-3" data-testid="certificate-share">
        <a className="btn btn-primary" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
          <Share2 className="h-4 w-4" aria-hidden /> LinkedIn
        </a>
        <a className="btn btn-primary" href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
        </a>
        <CopyButton text={url} label="Copy link" />
        <button className="btn btn-ghost" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden /> Print / PDF
        </button>
      </div>

      {share && (
        <section className="card mx-auto mt-6 max-w-2xl p-5" data-testid="share-post">
          <h2 className="flex items-center gap-2 font-extrabold">
            <Sparkles className="h-5 w-5 text-gold-500" aria-hidden /> Ready-to-post caption
          </h2>
          <p className="text-xs text-muted">{share.source === "n8n" ? "Written by AI (n8n) for this certificate." : "A ready-made caption for this certificate."} Copy it, then press LinkedIn above.</p>
          <p className="mt-3 whitespace-pre-line rounded-xl bg-sand p-3 text-sm" data-testid="share-linkedin">{share.linkedin}</p>
          <div className="mt-2 flex justify-end">
            <CopyButton text={`${share.linkedin}\n\n${url}`} label="Copy post" testId="copy-post" />
          </div>
          <p className="mt-3 text-xs font-bold text-muted">WhatsApp (Roman Urdu)</p>
          <p className="mt-1 rounded-xl bg-sand p-3 text-sm" data-testid="share-whatsapp">{share.whatsapp}</p>
        </section>
      )}
      <span className="sr-only">Certificate for {name}</span>
    </div>
  );
}
