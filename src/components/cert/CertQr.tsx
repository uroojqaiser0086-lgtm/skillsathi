// Verification QR code for certificate pages (server-rendered SVG, generated locally).
import QRCode from "qrcode";
import { headers } from "next/headers";

export async function CertQr({ path }: { path: string }) {
  const h = await headers();
  const url = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}${path}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#243638", light: "#ffffff" } });
  return (
    <figure className="mx-auto mt-6 w-24 text-center">
      <div className="rounded-lg bg-white p-1.5" role="img" aria-label="QR code to verify this certificate" dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption className="mt-1 text-[11px] text-muted">Scan to verify</figcaption>
    </figure>
  );
}
