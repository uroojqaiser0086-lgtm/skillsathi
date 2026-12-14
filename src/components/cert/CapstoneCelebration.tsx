"use client";
// Completion screen shown when a capstone earns a certificate: Sathi celebrates, with links to view,
// share and download the PDF.
import { Download, ExternalLink } from "lucide-react";
import { useApp } from "../AppProvider";
import { Sathi } from "../brand/Sathi";

export function CapstoneCelebration({ certId }: { certId: string }) {
  const { p } = useApp();
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-2xl bg-gold-50 p-3 ring-1 ring-gold-200" data-testid="capstone-cert" role="status">
      <Sathi pose="celebrate" size={64} title="" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">{p({ en: "Capstone passed. Certificate earned!", ur: "Capstone paas. Certificate mil gaya!" })}</p>
        <p className="text-sm text-muted">{p({ en: "Add it to your CV and portfolio.", ur: "Ise CV aur portfolio mein shamil karein." })}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={`/certificate/lab/${certId}`} className="btn btn-ghost btn-sm"><ExternalLink className="h-4 w-4" aria-hidden /> {p({ en: "View and share", ur: "Dekhein aur share" })}</a>
          <a href={`/certificate/lab/${certId}/pdf`} className="btn btn-gold btn-sm" data-testid="cert-pdf"><Download className="h-4 w-4" aria-hidden /> {p({ en: "Download PDF", ur: "PDF download" })}</a>
        </div>
      </div>
    </div>
  );
}
