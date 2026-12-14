// CV upload rules shared by the browser and the server.
export const CV_MAX_BYTES = 5 * 1024 * 1024;
export const CV_TYPES = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;
export type CvMime = keyof typeof CV_TYPES;
export type CvInfo = { fileName: string; mime: CvMime; size: number; shared: boolean; uploadedAt: string; url: string | null };

export function cvTypeFromName(name: string): CvMime | null {
  const ext = name.toLowerCase().split(".").pop();
  return ext === "pdf" ? "application/pdf" : ext === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : null;
}

/** Checks the file's first bytes, not just its name: PDFs start with %PDF-, DOCX files are ZIPs
 *  containing word/document.xml. Anything else (scripts, images, renamed files) is rejected. */
export function sniffCv(bytes: Uint8Array, mime: CvMime): boolean {
  if (mime === "application/pdf") return bytes.length > 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) return false;
  // look for the "word/" folder name inside the ZIP directory
  const needle = [0x77, 0x6f, 0x72, 0x64, 0x2f];
  outer: for (let i = 0; i < bytes.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

export function safeFileName(name: string): string {
  return name.replace(/[^\w.\- ()]/g, "_").slice(-120) || "cv";
}
