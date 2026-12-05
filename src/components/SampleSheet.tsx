import type { SheetData } from "@content/types";

/** Excel-style table with column letters and row numbers. */
export function SampleSheet({ sheet, caption }: { sheet: SheetData; caption: string }) {
  const letters = sheet.columns.map((_, i) => String.fromCharCode(65 + i));
  return (
    <div className="overflow-x-auto rounded-2xl border-2 border-line bg-white">
      <table className="w-full min-w-[340px] border-collapse font-mono text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-sand text-xs text-muted">
            <th className="w-10 border-b border-r border-line p-1.5" scope="col"></th>
            {letters.map((l) => (
              <th key={l} className="border-b border-r border-line p-1.5 font-semibold last:border-r-0" scope="col">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="bg-jade-50 font-bold text-jade-800">
            <th className="border-b border-r border-line bg-sand p-1.5 text-xs text-muted" scope="row">1</th>
            {sheet.columns.map((c) => (
              <td key={c} className="border-b border-r border-line px-3 py-1.5 last:border-r-0">
                {c}
              </td>
            ))}
          </tr>
          {sheet.rows.map((r, i) => (
            <tr key={i}>
              <th className="border-b border-r border-line bg-sand p-1.5 text-xs text-muted" scope="row">
                {i + 2}
              </th>
              {r.map((v, j) => (
                <td key={j} className={`border-b border-r border-line px-3 py-1.5 last:border-r-0 ${typeof v === "number" ? "text-right" : ""}`}>
                  {typeof v === "number" ? v.toLocaleString("en-US") : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
