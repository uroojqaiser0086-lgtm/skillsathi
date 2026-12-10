"use client";
// Excel (.xlsx) and CSV upload and download for the spreadsheet. Uses exceljs (MIT), loaded
// only when needed. Charts are not written into the .xlsx file (they stay in SkillSathi).
import { Calc, addr, fromSerial, isErr, parseAddr, toSerial, type Cell, type CellFormat, type Sheet, type Workbook } from "@/lib/excel/engine";
import { makeSheet, parseCsv, toCsv } from "@/lib/excel/tools";
import { LIMITS, sanitizeWorkbook } from "@/lib/excel/sanitize";

function numFmt(f: CellFormat): string | undefined {
  const dec = (d: number) => (d ? "." + "0".repeat(d) : "");
  switch (f.num) {
    case "number":
      return "#,##0" + dec(f.dp ?? 2);
    case "pkr":
      return '"Rs "#,##0' + dec(f.dp ?? 0);
    case "usd":
      return '"$"#,##0' + dec(f.dp ?? 2);
    case "percent":
      return "0" + dec(f.dp ?? 1) + "%";
    case "date":
      return "dd-mmm-yyyy";
    case "text":
      return "@";
  }
  return undefined;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function downloadXlsx(wb: Workbook, fileName: string) {
  const ExcelJS = (await import("exceljs")).default;
  const out = new ExcelJS.Workbook();
  out.creator = "SkillSathi Excel Lab";
  const calc = new Calc(wb);
  wb.sheets.forEach((s, si) => {
    const ws = out.addWorksheet(s.name.slice(0, 31));
    for (let c = 0; c < s.cols; c++) ws.getColumn(c + 1).width = Math.round(((s.widths?.[c] ?? 96) / 7) * 10) / 10;
    for (const [k, cell] of Object.entries(s.cells)) {
      const p = parseAddr(k);
      if (!p) continue;
      const target = ws.getCell(p.r + 1, p.c + 1);
      if (cell.input.startsWith("=") && cell.input.length > 1) {
        const v = calc.value(si, p.r, p.c);
        target.value = { formula: cell.input.slice(1), result: v === null ? undefined : isErr(v) ? { error: v.error as never } : (v as string | number | boolean) } as never;
      } else if (cell.input !== "") {
        const v = calc.value(si, p.r, p.c);
        if (typeof v === "number" && cell.fmt?.num === "date") {
          const d = fromSerial(v);
          target.value = new Date(Date.UTC(d.y, d.m - 1, d.d));
        } else target.value = v as string | number | boolean;
      }
      const f = cell.fmt;
      const nf = f ? numFmt(f) : undefined;
      if (nf) target.numFmt = nf;
      if (f?.bold || f?.italic || f?.color) target.font = { bold: f.bold, italic: f.italic, color: f.color ? { argb: "FF" + f.color.slice(1).toUpperCase() } : undefined };
      if (f?.fill) target.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + f.fill.slice(1).toUpperCase() } };
      if (f?.align) target.alignment = { horizontal: f.align };
    }
  });
  const buf = await out.xlsx.writeBuffer();
  save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`);
}

export function downloadCsv(wb: Workbook, si: number, fileName: string) {
  save(new Blob([toCsv(new Calc(wb), si)], { type: "text/csv" }), fileName.endsWith(".csv") ? fileName : `${fileName}.csv`);
}

export async function readUpload(file: File): Promise<Workbook | string> {
  if (file.size > 3_000_000) return "This file is larger than 3 MB.";
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) {
    const rows = parseCsv(await file.text());
    if (!rows.length) return "The CSV file is empty.";
    const sh = makeSheet(file.name.replace(/\.csv$/i, "").replace(/[[\]*?/\\:']/g, "").slice(0, 31) || "Data", rows, { header: false });
    return { sheets: [sh], charts: [] };
  }
  if (!name.endsWith(".xlsx")) return "Upload an .xlsx or .csv file.";
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  try {
    await book.xlsx.load(await file.arrayBuffer());
  } catch {
    return "This file couldn't be read as an Excel workbook.";
  }
  const sheets: Sheet[] = [];
  book.eachSheet((ws) => {
    if (sheets.length >= LIMITS.sheets) return;
    const cells: Record<string, Cell> = {};
    let rows = 0;
    let cols = 0;
    ws.eachRow({ includeEmpty: false }, (row, rn) => {
      if (rn > LIMITS.rows) return;
      row.eachCell({ includeEmpty: false }, (c, cn) => {
        if (cn > LIMITS.cols) return;
        const v = c.value as unknown;
        let input = "";
        const fmt: CellFormat = {};
        if (v && typeof v === "object" && "formula" in (v as object)) input = "=" + String((v as { formula: string }).formula);
        else if (v && typeof v === "object" && "sharedFormula" in (v as object)) input = "=" + String((c as unknown as { formula?: string }).formula ?? "");
        else if (v instanceof Date) {
          input = String(toSerial(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate()));
          fmt.num = "date";
        } else if (v && typeof v === "object" && "richText" in (v as object)) input = (v as { richText: { text: string }[] }).richText.map((t) => t.text).join("");
        else if (v && typeof v === "object" && "result" in (v as object)) input = String((v as { result: unknown }).result ?? "");
        else if (v !== null && v !== undefined) input = typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v);
        if (!input) return;
        const nf = c.numFmt ?? "";
        if (!fmt.num) fmt.num = /%/.test(nf) ? "percent" : /Rs|PKR/i.test(nf) ? "pkr" : /\$/.test(nf) ? "usd" : /[dmy]{2}/i.test(nf) ? "date" : undefined;
        if (!fmt.num) delete fmt.num;
        if (c.font?.bold) fmt.bold = true;
        cells[addr(rn - 1, cn - 1)] = Object.keys(fmt).length ? { input: input.slice(0, LIMITS.input), fmt } : { input: input.slice(0, LIMITS.input) };
        rows = Math.max(rows, rn);
        cols = Math.max(cols, cn);
      });
    });
    sheets.push({ name: ws.name.replace(/[[\]*?/\\:']/g, "").slice(0, 31) || `Sheet${sheets.length + 1}`, cells, rows: Math.max(40, rows + 10), cols: Math.max(12, cols + 3) });
  });
  const wb = sanitizeWorkbook({ sheets, charts: [] });
  return wb ?? "This workbook is too large for the Lab (up to 12 sheets and 20,000 cells).";
}
