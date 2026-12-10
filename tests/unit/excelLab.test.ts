import { describe, expect, it } from "vitest";
import { EXCEL_EXERCISES, getExercise } from "@content/excel-lab";
import { grade } from "@/lib/excel/exercise";
import { pivotCells, removeDuplicates } from "@/lib/excel/tools";
import { Calc, type Workbook } from "@/lib/excel/engine";

const set = (wb: Workbook, sheet: string, cells: Record<string, string>): Workbook => ({ ...wb, sheets: wb.sheets.map((s) => (s.name === sheet ? { ...s, cells: { ...s.cells, ...Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { ...(s.cells[k] ?? {}), input: v }])) } } : s)) });

describe("Excel Lab exercises", () => {
  it("every exercise builds and grades a blank attempt without throwing, and is deterministic", () => {
    for (const ex of EXCEL_EXERCISES) {
      for (const seed of [1, 99]) {
        const a = ex.make(seed);
        const b = ex.make(seed);
        expect(JSON.stringify(a.wb)).toBe(JSON.stringify(b.wb));
        const g = grade(ex, a, a.wb, "");
        expect(g.passed).toBe(false);
        expect(g.tasks.length).toBeGreaterThan(0);
      }
    }
  });
  it("B1: correct formulas pass; a typed answer is rejected as hardcoded", () => {
    const ex = getExercise("xl-b1-sum")!;
    const inst = ex.make(5);
    let wb = set(inst.wb, "Sales", { F2: "=SUM(C2:C15)", F3: "=SUM(B2:B15)", F4: "=F2/F3" });
    wb = { ...wb, sheets: wb.sheets.map((s) => ({ ...s, cells: { ...s.cells, ...Object.fromEntries(Array.from({ length: 14 }, (_, k) => [`C${k + 2}`, { input: s.cells[`C${k + 2}`]?.input ?? "", fmt: { num: "pkr" as const } }])) } })) };
    expect(grade(ex, inst, wb).passed).toBe(true);
    const typed = grade(ex, inst, wb).tasks.find((t) => t.id === "total")!;
    expect(typed.ok).toBe(true);
    const v = new Calc(wb).value(0, 1, 5);
    const bad = grade(ex, inst, set(wb, "Sales", { F2: `=SUM(${v})` })).tasks.find((t) => t.id === "total")!;
    expect(bad.code).toBe("hardcoded");
    const wrongRange = grade(ex, inst, set(wb, "Sales", { F2: "=SUM(C3:C15)+" + String(new Calc(wb).value(0, 1, 2) ?? 0) })).tasks.find((t) => t.id === "total")!;
    expect(wrongRange.ok).toBe(false);
  });
  it("A1: the pivot tool's live SUMIFS output passes the branch summary", () => {
    const ex = getExercise("xl-a1-pivot")!;
    const inst = ex.make(3);
    const cells = pivotCells(inst.wb, { sourceSheet: "Orders", range: "A1:L61", rowField: 2, colField: null, valueField: 8, agg: "sum" });
    const wb: Workbook = { ...inst.wb, sheets: [...inst.wb.sheets, { name: "Summary", cells, rows: 30, cols: 10 }] };
    const g = grade(ex, inst, wb);
    expect(g.tasks.find((t) => t.id === "branch")!.ok).toBe(true);
    expect(g.tasks.find((t) => t.id === "cat")!.ok).toBe(false);
  });
  it("I5: remove duplicates fixes the duplicate task", () => {
    const ex = getExercise("xl-i5-clean")!;
    const inst = ex.make(8);
    const r = removeDuplicates(inst.wb, 0, `A1:H${40}`, [0], true);
    expect(r.removed).toBe(3);
    expect(grade(ex, inst, r.wb).tasks.find((t) => t.id === "dupes")!.ok).toBe(true);
  });
  it("Challenge E: fixing the five mistakes passes", () => {
    const ex = getExercise("xl-ch-e-mistakes")!;
    const inst = ex.make(4);
    const fix: Record<string, string> = { E7: "=C7*D7", E12: "=SUM(E2:E11)", C13: "=AVERAGE(C2:C11)", I9: '=VLOOKUP("Phones",H5:I7,2,FALSE)' };
    for (let r = 2; r <= 11; r++) fix[`F${r}`] = `=E${r}*$I$1`;
    const g = grade(ex, inst, set(inst.wb, "Sales", fix));
    expect(g.tasks.filter((t) => !t.ok).map((t) => t.id)).toEqual([]);
    expect(grade(ex, inst, inst.wb).passed).toBe(false);
  });
});
