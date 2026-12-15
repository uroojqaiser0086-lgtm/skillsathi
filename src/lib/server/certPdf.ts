// Builds a real, downloadable A4 landscape PDF certificate with pdf-lib (standard fonts, so it
// works on Vercel without font files). Each certificate carries its ID and a verification link.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export type CertPdfInput = {
  id: string;
  name: string;
  title: string; // e.g. "Excel for Work" or "Excel Lab capstone"
  line: string; // "has completed every lesson of" / "has passed the practical capstone of"
  details: string[]; // e.g. ["Score 92%", "14 lessons"]
  issuedAt: string;
  verifyUrl: string;
  /** skills covered, shown under the details */
  skills?: string[];
};

const TEAL = rgb(0x17 / 255, 0x6b / 255, 0x68 / 255);
const DEEP = rgb(0x10 / 255, 0x4f / 255, 0x4d / 255);
const GOLD = rgb(0xe7 / 255, 0xb7 / 255, 0x5d / 255);
const INK = rgb(0x24 / 255, 0x36 / 255, 0x38 / 255);
const MUTED = rgb(0x64 / 255, 0x74 / 255, 0x8b / 255);
const CREAM = rgb(0xfa / 255, 0xf8 / 255, 0xf3 / 255);

/** Standard PDF fonts only cover Latin-1, so drop anything else rather than fail. */
const latin = (s: string) => s.normalize("NFKD").replace(/[^\x20-\x7e\xa0-\xff]/g, "").trim();

export async function certificatePdf(c: CertPdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`SkillSathi certificate - ${latin(c.name)}`);
  pdf.setAuthor("SkillSathi");
  pdf.setSubject(latin(c.title));
  const page = pdf.addPage([842, 595]);
  const { width: W, height: H } = page.getSize();
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const sansB = await pdf.embedFont(StandardFonts.HelveticaBold);
  const center = (text: string, y: number, font = sans, size = 14, color = INK) => {
    const t = latin(text);
    let s = size;
    while (font.widthOfTextAtSize(t, s) > W - 160 && s > 9) s -= 1;
    page.drawText(t, { x: (W - font.widthOfTextAtSize(t, s)) / 2, y, size: s, font, color });
  };

  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: CREAM });
  page.drawRectangle({ x: 18, y: 18, width: W - 36, height: H - 36, borderColor: DEEP, borderWidth: 6 });
  page.drawRectangle({ x: 32, y: 32, width: W - 64, height: H - 64, borderColor: GOLD, borderWidth: 2 });
  // corner diamonds (jaali motif)
  for (const [x, y] of [[50, 50], [W - 50, 50], [50, H - 50], [W - 50, H - 50]])
    page.drawSvgPath("M0 -10 L10 0 L0 10 L-10 0 Z", { x, y, color: GOLD });

  // logo mark
  page.drawCircle({ x: W / 2, y: H - 92, size: 24, color: TEAL });
  page.drawText("S", { x: W / 2 - 8, y: H - 101, size: 26, font: sansB, color: rgb(1, 1, 1) });
  center("SKILLSATHI", H - 140, sansB, 12, TEAL);
  center("CERTIFICATE OF COMPLETION", H - 178, sansB, 22, DEEP);
  center("This certifies that", H - 215, sans, 13, MUTED);
  center(c.name, H - 262, serif, 40, INK);
  page.drawLine({ start: { x: W / 2 - 180, y: H - 274 }, end: { x: W / 2 + 180, y: H - 274 }, thickness: 1.2, color: GOLD });
  center(c.line, H - 302, sans, 13, MUTED);
  center(c.title, H - 338, sansB, 24, TEAL);
  center(c.details.join("   |   "), H - 372, sans, 13, INK);
  if (c.skills?.length) center(`Skills covered: ${c.skills.join(", ")}`, H - 396, sans, 11, MUTED);

  // Verification QR code (opens the public verification page)
  const qr = QRCode.create(c.verifyUrl, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const cell = 64 / n;
  const qx = W - 80 - 64, qy = 128;
  page.drawRectangle({ x: qx - 4, y: qy - 4, width: 72, height: 72, color: rgb(1, 1, 1) });
  for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.modules.get(r, col)) page.drawRectangle({ x: qx + col * cell, y: qy + 64 - (r + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: INK });
  page.drawText("Scan to verify", { x: qx + 32 - sans.widthOfTextAtSize("Scan to verify", 8) / 2, y: qy - 13, size: 8, font: sans, color: MUTED });

  const date = new Date(c.issuedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" });
  page.drawText(latin(`Issued ${date}`), { x: 80, y: 96, size: 11, font: sansB, color: INK });
  page.drawText(latin(`Certificate ID: ${c.id}`), { x: 80, y: 80, size: 9, font: sans, color: MUTED });
  const v = latin(`Verify: ${c.verifyUrl}`);
  page.drawText(v, { x: W - 80 - sans.widthOfTextAtSize(v, 9), y: 80, size: 9, font: sans, color: MUTED });
  page.drawText("Skills practised in simulated, safe exercises.", { x: W - 80 - sans.widthOfTextAtSize("Skills practised in simulated, safe exercises.", 9), y: 96, size: 9, font: sans, color: MUTED });
  return pdf.save();
}

export function pdfResponse(bytes: Uint8Array, fileName: string) {
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName.replace(/[^\w.-]/g, "_")}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
