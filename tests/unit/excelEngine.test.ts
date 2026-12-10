import { describe, expect, it } from "vitest";
import { Calc, display, functionsUsed, shiftFormula, type Workbook } from "@/lib/excel/engine";

function wb(cells: Record<string, string>, extra: Record<string, Record<string, string>> = {}): Workbook {
  const mk = (name: string, c: Record<string, string>) => ({ name, rows: 50, cols: 10, cells: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { input: v }])) });
  return { sheets: [mk("Sales", cells), ...Object.entries(extra).map(([n, c]) => mk(n, c))], charts: [] };
}
const val = (w: Workbook, a: string, s = 0) => {
  const c = new Calc(w, 46000);
  const m = /^([A-Z]+)(\d+)$/.exec(a)!;
  return c.value(s, Number(m[2]) - 1, m[1].charCodeAt(0) - 65);
};

describe("formula engine", () => {
  const data = { A1: "Product", B1: "Branch", C1: "Qty", D1: "Price", A2: "Lawn", B2: "Lahore", C2: "2", D2: "1,500", A3: "Pret", B3: "Karachi", C3: "3", D3: "2500", A4: "Lawn", B4: "Karachi", C4: "1", D4: "1500", A5: "Scarf", B5: "lahore", C5: "", D5: "800" };
  it("does arithmetic, aggregates and precedence like Excel", () => {
    const w = wb({ ...data, F1: "=SUM(C2:C5)", F2: "=AVERAGE(D2:D5)", F3: "=MAX(D:D)", F4: "=COUNT(C2:C5)", F5: "=COUNTA(A2:A5)", F6: "=-2^2", F7: "=2+3*4", F8: "=10/0", F9: "=COUNTBLANK(C2:C5)", F10: "=SUMPRODUCT(C2:C5,D2:D5)" });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => val(w, `F${i}`))).toEqual([6, 1575, 2500, 3, 4, 4, 14, { error: "#DIV/0!" }, 1, 2 * 1500 + 3 * 2500 + 1500]);
  });
  it("handles conditional functions with case-insensitive and operator criteria", () => {
    const w = wb({ ...data, F1: '=SUMIF(B2:B5,"Lahore",C2:C5)', F2: '=SUMIFS(C2:C5,A2:A5,"Lawn",B2:B5,"Karachi")', F3: '=COUNTIFS(D2:D5,">1000")', F4: '=AVERAGEIF(A2:A5,"Lawn",D2:D5)', F5: '=COUNTIF(A2:A5,"P*")', F6: '=IF(AND(C2>1,D2>=1500),"Bonus","No")', F7: '=IFERROR(VLOOKUP("Shoes",A2:D5,4,FALSE),"Not found")', F8: '=XLOOKUP("Pret",A2:A5,D2:D5)', F9: '=INDEX(A2:A5,MATCH(MAX(D2:D5),D2:D5,0))', F10: '=MAXIFS(D2:D5,B2:B5,"Karachi")' });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => val(w, `F${i}`))).toEqual([2, 1, 3, 1500, 1, "Bonus", "Not found", 2500, "Pret", 2500]);
  });
  it("reads other sheets, text and dates, and detects cycles", () => {
    const w = wb({ A1: "=Prices!B2*2", A2: '=PROPER(TRIM("  lahore   city "))', A3: "=YEAR(DATE(2026,3,15))", A4: '=TEXT(DATE(2026,3,15),"mmm")', A5: "=A6", A6: "=A5", A7: "2026-02-30", A8: '=TEXT(0.256,"0.0%")', A9: '=DATEDIF(DATE(2026,1,1),DATE(2026,3,15),"m")', A10: "=NOTAFUNCTION(1)" }, { Prices: { B2: "450" } });
    expect([1, 2, 3, 4, 5, 7, 8, 9, 10].map((i) => val(w, `A${i}`))).toEqual([900, "Lahore City", 2026, "Mar", { error: "#CIRC!" }, "2026-02-30", "25.6%", 2, { error: "#NAME?" }]);
  });
  it("shifts relative references only, and formats values", () => {
    expect(shiftFormula("=C2*$F$1+Sales!B2+SUM(A:A)", 1, 0)).toBe("=C3*$F$1+Sales!B3+SUM(A:A)");
    expect(shiftFormula("=SUM(B2:D2)&\"B2\"", 0, 1)).toBe('=SUM(C2:E2)&"B2"');
    expect(functionsUsed('=IFERROR(XLOOKUP(A2,B:B,C:C),"x")').sort()).toEqual(["IFERROR", "XLOOKUP"]);
    expect(display(1234.5, { num: "pkr" })).toBe("Rs 1,235");
    expect(display(0.125, { num: "percent" })).toBe("12.5%");
    expect(display(46000, { num: "date" })).toMatch(/^\d{2}-[A-Z][a-z]{2}-\d{4}$/);
  });
});
