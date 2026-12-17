// Challenge mode: five scenario challenges (A to E). Each attempt uses a new dataset, so the
// learner has to think rather than copy answers.
import type { Exercise } from "@/lib/excel/exercise";
import { checkColumn, checkFormula, cellValue, close, fail, pass, sum } from "@/lib/excel/checks";
import { makeSheet } from "@/lib/excel/tools";
import { BUSINESSES, int, pick, seedRand, transactions } from "@/lib/excel/datasets";
import { parseDateText, toSerial, type Workbook } from "@/lib/excel/engine";
import { H, PCT, PKR, answerBlock, chooseBiz, rawColumn, tableRows, txnSheet, wbOf } from "./kit";
import { cleaningChecks } from "./intermediate";
import { by, dashboardInstance, topOf } from "./advanced";

const T3 = <T,>(a: T, b: T, c: T): [T, T, T] => [a, b, c];

export const CA: Exercise = {
  id: "xl-ch-a-fix",
  code: "Challenge A",
  level: "intermediate",
  kind: "challenge",
  title: H("Fix the Spreadsheet", "Spreadsheet theek karein"),
  summary: H("A business's order log is a mess. Clean it, then report the real units sold. (Each dataset is a different Pakistani business.)", "Ek business ka order log gadbad hai. Ise saaf karein, phir asal units batayein. (Har dataset alag Pakistani business ka hai.)"),
  minutes: 30,
  objectives: [H("Clean duplicates, spellings, negatives and impossible dates", "Duplicates, spellings, manfi numbers aur namumkin dates saaf karein"), H("Report a total from clean data", "Saaf data se total batayein")],
  skills: ["data cleaning", "remove duplicates", "find and replace", "dates"],
  prereq: ["xl-i5-clean"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const biz = chooseBiz(seed, ["textile", "electronics", "clothing"]);
    const set = transactions(seed, biz, 45, { months: [8, 9, 10], issues: { duplicates: 4, branchSpelling: 5, categoryCase: 4, negativeQty: 3, invalidDates: 3 } });
    const removed = Array.from(new Set(set.rows.filter((t) => parseDateText(t.date) === null).map((t) => t.id)));
    const sh = txnSheet("Orders", set.rows);
    answerBlock(sh, "J", 2, ["Total units (clean data)"]);
    const c = cleaningChecks("Orders", set.clean, removed);
    const negIds = set.rows.filter((t) => typeof t.qty === "number" && t.qty < 0).map((t) => t.id);
    const units = sum(set.clean.filter((t) => !removed.includes(t.id)).map((t) => t.qty ?? 0));
    const where = biz.id === "textile" ? "market" : "branch";
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name}'s order log was typed by three people over three months. The buyer meeting is tomorrow and the units total can't be trusted. Remove duplicate orders, make ${where} and category names consistent (${biz.branches.join(", ")}; ${set.categories.join(", ")}), fix negative quantities, delete orders with impossible dates, then total the units.`, `${biz.name} ka order log teen logon ne teen mahine mein type kiya. Kal buyer meeting hai aur units ke total par bharosa nahi. Duplicate orders hatayein, ${where} aur category names ek jaise karein (${biz.branches.join(", ")}; ${set.categories.join(", ")}), manfi quantities theek karein, namumkin dates wale orders delete karein, phir units jama karein.`),
      tasks: [
        { id: "dupes", title: H("Duplicates", "Duplicates"), text: H("Every order once.", "Har order ek baar."), points: 2, criterion: "cleaning", hints: T3(H("Same Order ID twice is a duplicate.", "Ek Order ID do baar duplicate hai."), H("Press Remove duplicates in the toolbar, key column Order ID.", "Toolbar mein 'Remove duplicates' dabayein, key column Order ID."), H("Check the count reported.", "Batayi gayi ginti check karein.")), check: (w) => c.dupes(w) },
        { id: "branch", title: H("Consistent names", "Ek jaise naam"), text: H(`Every ${where} spelled exactly as listed.`, `Har ${where} bilkul list ki tarah.`), points: 2, criterion: "cleaning", hints: T3(H("Filter the column to see every variant.", "Column filter karke har shakal dekhein."), H("Find and Replace, 'Match entire cell'.", "Find and Replace, 'Match entire cell'."), H("TRIM/PROPER in a helper column, then Paste values.", "Helper column mein TRIM/PROPER, phir Paste values.")), check: (w) => c.field(w, "branch", where === "market" ? "Market" : "Branch") },
        { id: "cat", title: H("Consistent categories", "Ek jaisi categories"), text: H("Every category spelled exactly as listed.", "Har category bilkul list ki tarah."), points: 2, criterion: "cleaning", hints: T3(H("Same as names.", "Naamon jaisa."), H("Watch for capitals and trailing spaces.", "Capitals aur aakhri spaces dekhein."), H("Filter shows every variant.", "Filter har shakal dikhata hai.")), check: (w) => c.field(w, "cat", "Category") },
        { id: "neg", title: H("Negative quantities", "Manfi quantities"), text: H("Quantities typed with a minus by mistake.", "Ghalti se minus ke saath quantities."), points: 2, criterion: "cleaning", hints: T3(H("Sort Qty smallest first.", "Qty chhote se bare sort karein."), H("Retype without the minus.", "Minus ke baghair dobara likhein."), H("Or ABS() in a helper cell, then Paste values.", "Ya helper cell mein ABS(), phir Paste values.")), check: (w) => c.negatives(w, negIds) },
        { id: "dates", title: H("Impossible dates", "Namumkin dates"), text: H("Delete the whole row for any order whose date can't exist (like 30 February).", "Har us order ki poori row delete karein jis ki date mumkin nahi (jaise 30 February)."), points: 2, criterion: "cleaning", hints: T3(H("Real dates show as dd-Mmm-yyyy. Impossible ones stay as typed text.", "Asal dates dd-Mmm-yyyy dikhti hain. Namumkin dates waisi hi text rehti hain."), H("Sort by Date: text dates collect at the bottom.", "Date se sort karein: text dates neeche jama ho jati hain."), H("Select those rows and Delete row.", "Woh rows select karke Delete row.")), check: (w) => c.dates(w) },
        { id: "units", title: H("Total units", "Total units"), text: H("In K2, total the Qty of your cleaned data.", "K2 mein saaf data ki Qty jama karein."), cells: ["Orders!K2"], points: 2, criterion: "formulas", hints: T3(H("SUM the Qty column.", "Qty column ka SUM."), H("Blank rows at the bottom don't matter for SUM.", "Neeche khaali rows SUM ke liye farq nahi dalti."), H("=SUM(G2:G60)", "=SUM(G2:G60)")), check: (w) => { const r = checkFormula(w, { sheet: "Orders", cell: "K2", fns: ["SUM"], sources: [], expect: () => units }); return r.ok ? r : { ...r, msg: H("Your total doesn't match the clean data yet. Finish the cleaning steps first, then SUM Qty.", "Aap ka total abhi saaf data se nahi milta. Pehle safai mukammal karein, phir Qty ka SUM.") }; } },
      ],
    };
  },
};

export const CB: Exercise = {
  id: "xl-ch-b-analyst",
  code: "Challenge B",
  level: "intermediate",
  kind: "challenge",
  title: H("Business Analyst", "Business Analyst"),
  summary: H("Five questions from a supermarket's regional manager. Answer each with a formula.", "Supermarket ke regional manager ke paanch sawal. Har ek ka jawab formula se dein."),
  minutes: 25,
  objectives: [H("Pick the right function for each question", "Har sawal ke liye sahi function chunein"), H("Use dates as conditions", "Dates ko shart ke tor par use karein")],
  skills: ["SUMIFS", "COUNTIF", "AVERAGEIF", "dates", "percentages"],
  prereq: ["xl-i3-lookup"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const biz = BUSINESSES.supermarket;
    const set = transactions(seed, biz, 70, { months: [9, 10, 11] });
    const sh = txnSheet("Orders", set.clean, { revenue: true });
    const N = set.clean.length + 1;
    const r = seedRand(seed, "cb");
    const X = pick(r, biz.branches);
    const C = pick(r, set.categories);
    const M = pick(r, [9, 10, 11]);
    const mName = ["September", "October", "November"][M - 9];
    const big = pick(r, [2000, 3000, 4000]);
    answerBlock(sh, "K", 2, ["Top category by revenue", `${X} revenue in ${mName}`, `Average units per ${C} order`, `Orders above Rs ${big.toLocaleString("en-US")}`, "Top branch's share of revenue"], [undefined, PKR, undefined, undefined, PCT]);
    const src = [{ sheet: "Orders", range: `G2:H${N}` }];
    const rows = (w: Workbook) => tableRows(w, "Orders", 8).map((t) => ({ date: Number(t.v[1]), branch: String(t.v[2]), cat: String(t.v[5]), qty: Number(t.v[6]), rev: Number(t.v[6]) * Number(t.v[7]) }));
    const start = toSerial(2026, M, 1);
    const end = toSerial(2026, M + 1, 1);
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name}'s regional manager emails five questions about September to November and wants the answers in this sheet. She'll check whether the formulas still work when December's orders are added.`, `${biz.name} ki regional manager ne September se November ke baare mein paanch sawal email kiye aur jawab isi sheet mein chahti hain. Woh check karengi ke December ke orders jurne par formulas chalte hain ya nahi.`),
      tasks: [
        { id: "topcat", title: H("Top category", "Top category"), text: H("L2: the category with the highest revenue.", "L2: sab se zyada revenue wali category."), cells: ["Orders!L2"], points: 2, criterion: "analysis", hints: T3(H("Summarise revenue by category first.", "Pehle category ke hisaab se revenue ka summary."), H("A PivotTable summary does it in one step.", "PivotTable summary yeh ek qadam mein karta hai."), H("Type or look up the name with the biggest total.", "Sab se bare total wala naam likhein ya lookup karein.")), check: (w) => { const m = new Map<string, number>(); rows(w).forEach((x) => m.set(x.cat, (m.get(x.cat) ?? 0) + x.rev)); const want = [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]; return close(cellValue(w, "Orders", "L2"), want) ? pass(H(`Yes, ${want}.`, `Ji, ${want}.`)) : fail("wrong_value", H("Not that one. Compare total revenue per category.", "Yeh nahi. Har category ki total revenue compare karein.")); } },
        { id: "month", title: H(`${X} in ${mName}`, `${mName} mein ${X}`), text: H(`L3: ${X}'s revenue in ${mName}, with SUMIFS and date conditions.`, `L3: SUMIFS aur date sharton se ${mName} mein ${X} ki revenue.`), cells: ["Orders!L3"], points: 3, criterion: "formulas", hints: T3(H("Three conditions: branch, date on or after the 1st, date before the 1st of next month.", "Teen sharten: branch, 1 tareekh ya baad ki date, aglay mahine ki 1 se pehle ki date."), H('Join a sign and a date with &: ">="&DATE(2026,10,1).', 'Sign aur date ko & se joren: ">="&DATE(2026,10,1).'), H(`=SUMIFS(I2:I${N},C2:C${N},"${X}",B2:B${N},">="&DATE(2026,${M},1),B2:B${N},"<"&DATE(2026,${M + 1},1))`, `=SUMIFS(I2:I${N},C2:C${N},"${X}",B2:B${N},">="&DATE(2026,${M},1),B2:B${N},"<"&DATE(2026,${M + 1},1))`)), check: (w) => checkFormula(w, { sheet: "Orders", cell: "L3", fns: ["SUMIFS"], sources: src, expect: (x) => sum(rows(x).filter((t) => t.branch === X && t.date >= start && t.date < end).map((t) => t.rev)) }) },
        { id: "units", title: H(`Units per ${C} order`, `${C} order mein units`), text: H(`L4: the average Qty of ${C} orders.`, `L4: ${C} orders ki average Qty.`), cells: ["Orders!L4"], points: 2, criterion: "formulas", hints: T3(H("Average with one condition.", "Ek shart ke saath average."), H("AVERAGEIF(category column, category, Qty column).", "AVERAGEIF(category column, category, Qty column)."), H(`=AVERAGEIF(F2:F${N},"${C}",G2:G${N})`, `=AVERAGEIF(F2:F${N},"${C}",G2:G${N})`)), check: (w) => checkFormula(w, { sheet: "Orders", cell: "L4", fns: ["AVERAGEIF"], sources: src, tol: 0.005, expect: (x) => { const v = rows(x).filter((t) => t.cat === C).map((t) => t.qty); return sum(v) / v.length; } }) },
        { id: "big", title: H("Big orders", "Bare orders"), text: H(`L5: how many orders have revenue above Rs ${big.toLocaleString("en-US")}.`, `L5: kitne orders ki revenue Rs ${big.toLocaleString("en-US")} se zyada hai.`), cells: ["Orders!L5"], points: 2, criterion: "formulas", hints: T3(H("Count with a condition on the Revenue column.", "Revenue column par shart ke saath ginein."), H(`The condition is ">${big}".`, `Shart ">${big}" hai.`), H(`=COUNTIF(I2:I${N},">${big}")`, `=COUNTIF(I2:I${N},">${big}")`)), check: (w) => checkFormula(w, { sheet: "Orders", cell: "L5", fns: ["COUNTIF"], sources: src, expect: (x) => rows(x).filter((t) => t.rev > big).length }) },
        { id: "share", title: H("Top branch's share", "Top branch ka hissa"), text: H("L6: the top branch's revenue as a % of total revenue.", "L6: top branch ki revenue kul revenue ka kitna %."), cells: ["Orders!L6"], points: 3, criterion: "analysis", hints: T3(H("Find the top branch first.", "Pehle top branch dhoondein."), H("Its SUMIF divided by the SUM of all revenue.", "Us ka SUMIF, kul revenue ke SUM se divide."), H(`=SUMIF(C2:C${N},"Clifton",I2:I${N})/SUM(I2:I${N}) (with your top branch)`, `=SUMIF(C2:C${N},"Clifton",I2:I${N})/SUM(I2:I${N}) (apni top branch ke saath)`)), check: (w) => checkFormula(w, { sheet: "Orders", cell: "L6", anyOf: [["SUMIF", "SUMIFS"], ["SUM"]], sources: src, tol: 0.0005, expect: (x) => { const m = new Map<string, number>(); rows(x).forEach((t) => m.set(t.branch, (m.get(t.branch) ?? 0) + t.rev)); const all = sum([...m.values()]); return Math.max(...m.values()) / all; } }) },
      ],
    };
  },
};

export const CC: Exercise = {
  id: "xl-ch-c-budget",
  code: "Challenge C",
  level: "intermediate",
  kind: "challenge",
  title: H("Budget Manager", "Budget Manager"),
  summary: H("A university society's annual event went over budget. Find where, flag it, and recommend a fix.", "University society ka saalana event budget se bahar gaya. Dhoondein kahan, nishan lagayein, aur hal tajweez karein."),
  minutes: 25,
  objectives: [H("Calculate budget variance in rupees and %", "Rupees aur % mein budget variance nikalein"), H("Flag overspending with IF and conditional formatting", "IF aur conditional formatting se zyada kharch nishan zad karein")],
  skills: ["variance", "IF", "COUNTIF", "XLOOKUP", "conditional formatting"],
  prereq: ["xl-i1-if"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const r = seedRand(seed, "cc");
    const society = pick(r, ["Campus Music Society", "Debating Society", "Entrepreneurship Society", "Film Club"]);
    const event = pick(r, ["Annual Dinner", "Spring Fest", "National Summit", "Gala Night"]);
    const lines = ["Venue", "Food", "Decor", "Marketing", "Sound & Lights", "Transport", "Printing", "Prizes"];
    const rows = lines.map((l) => {
      const b = int(r, 4, 40) * 5000;
      return [l, b, Math.round((b * (0.75 + r() * 0.55)) / 500) * 500];
    });
    const sh = makeSheet("Budget", [["Item", "Budget", "Actual", "Variance", "Variance %", "Status"], ...rows], { fmt: { 1: PKR, 2: PKR } });
    for (let i = 2; i <= 9; i++) {
      sh.cells[`D${i}`] = { input: "", fmt: { num: "pkr", fill: "#fff7d6" } };
      sh.cells[`E${i}`] = { input: "", fmt: { ...PCT, fill: "#fff7d6" } };
      sh.cells[`F${i}`] = { input: "", fmt: { fill: "#fff7d6" } };
    }
    sh.cells.A10 = { input: "Total", fmt: { bold: true } };
    for (const c of ["B", "C", "D"]) sh.cells[`${c}10`] = { input: "", fmt: { num: "pkr", bold: true, fill: "#fff7d6" } };
    sh.widths = { 0: 140, 1: 110, 2: 110, 3: 110, 4: 90, 5: 80 };
    answerBlock(sh, "H", 2, ["Items over budget", "Biggest overspend (item)"]);
    const src = [{ sheet: "Budget", range: "B2:C9" }];
    const B = (w: Workbook, i: number) => Number(rawColumn(w, "Budget", `B${i}`)[0]);
    const A = (w: Workbook, i: number) => Number(rawColumn(w, "Budget", `C${i}`)[0]);
    const R = [2, 3, 4, 5, 6, 7, 8, 9];
    const worst = (w: Workbook) => { let b = 2; for (const i of R) if (A(w, i) - B(w, i) > A(w, b) - B(w, b)) b = i; return lines[b - 2]; };
    return {
      wb: wbOf(sh),
      business: `${society}, ${event}`,
      brief: H(`You're the finance secretary of the ${society}. The ${event} is over and the president wants to know where the money went over, before next year's budget is approved.`, `Aap ${society} ke finance secretary hain. ${event} khatam ho gaya aur president jaan'na chahte hain ke paisa kahan zyada laga, aglay saal ka budget manzoor hone se pehle.`),
      tasks: [
        { id: "var", title: H("Variance", "Variance"), text: H("D2:D9: Actual minus Budget (positive = overspent).", "D2:D9: Actual minus Budget (musbat = zyada kharch)."), cells: ["Budget!D2:D9"], points: 2, criterion: "formulas", hints: T3(H("=C2-B2", "=C2-B2"), H("Fill down.", "Neeche fill karein."), H("Positive means you spent more than planned.", "Musbat ka matlab plan se zyada kharch.")), check: (w) => checkColumn(w, { sheet: "Budget", col: "D", r1: 2, r2: 9, sources: src, expectRow: (x, _c, i) => A(x, i) - B(x, i) }) },
        { id: "pct", title: H("Variance %", "Variance %"), text: H("E2:E9: variance as a % of budget.", "E2:E9: budget ke muqablay variance ka %."), cells: ["Budget!E2:E9"], points: 2, criterion: "formulas", hints: T3(H("Variance ÷ Budget.", "Variance ÷ Budget."), H("=D2/B2", "=D2/B2"), H("Already formatted as %.", "Pehle se % format.")), check: (w) => checkColumn(w, { sheet: "Budget", col: "E", r1: 2, r2: 9, sources: src, tol: 0.0005, inputsRow: (i) => [{ cell: `D${i}`, value: (x) => A(x, i) - B(x, i) }], expectRow: (x, _c, i) => (A(x, i) - B(x, i)) / B(x, i) }) },
        { id: "status", title: H("Status", "Status"), text: H('F2:F9: "Over" if Actual is more than Budget, otherwise "Within".', 'F2:F9: "Over" agar Actual Budget se zyada ho, warna "Within".'), cells: ["Budget!F2:F9"], points: 2, criterion: "formulas", hints: T3(H("IF(test, if true, if false).", "IF(test, sach, ghalat)."), H("Test: C2>B2.", "Test: C2>B2."), H('=IF(C2>B2,"Over","Within")', '=IF(C2>B2,"Over","Within")')), check: (w) => checkColumn(w, { sheet: "Budget", col: "F", r1: 2, r2: 9, fns: ["IF"], sources: src, expectRow: (x, _c, i) => (A(x, i) > B(x, i) ? "Over" : "Within") }) },
        { id: "tot", title: H("Totals", "Totals"), text: H("B10, C10, D10: totals of Budget, Actual and Variance.", "B10, C10, D10: Budget, Actual aur Variance ke totals."), cells: ["Budget!B10:D10"], points: 2, criterion: "formulas", hints: T3(H("SUM each column.", "Har column ka SUM."), H("=SUM(B2:B9), then fill right.", "=SUM(B2:B9), phir right fill karein."), H("D10 should equal C10 − B10.", "D10 ko C10 − B10 ke barabar hona chahiye.")), check: (w) => { for (const [col, f] of [["B", B], ["C", A]] as const) { const r = checkFormula(w, { sheet: "Budget", cell: `${col}10`, fns: ["SUM"], sources: src, expect: (x) => sum(R.map((i) => f(x, i))) }); if (!r.ok) return r; } return checkFormula(w, { sheet: "Budget", cell: "D10", sources: src, inputs: R.map((i) => ({ cell: `D${i}`, value: (x: Workbook) => A(x, i) - B(x, i) })), expect: (x) => sum(R.map((i) => A(x, i) - B(x, i))) }); } },
        { id: "cf", title: H("Flag overspending", "Zyada kharch nishan zad karein"), text: H('Highlight "Over" in the Status column with conditional formatting.', 'Status column mein "Over" ko conditional formatting se highlight karein.'), cells: ["Budget!F2:F9"], points: 1, criterion: "presentation", hints: T3(H("Select F2:F9 → Conditional formatting.", "F2:F9 select karein → Conditional formatting."), H("Rule: 'Text contains' Over.", "Rule: 'Text contains' Over."), H("A red or orange fill works.", "Laal ya narangi rang theek hai.")), check: (w) => { const s = w.sheets.find((x) => x.name === "Budget")!; return (s.cf ?? []).some((c) => (c.type === "text" && /over/i.test(c.a ?? "")) || (c.type === "eq" && /over/i.test(c.a ?? "")) || (c.type === "gt" && /D/i.test(c.range) && Number(c.a) === 0)) ? pass(H("Overspending stands out.", "Zyada kharch wazeh nazar aata hai.")) : fail("format", H('Add a rule that highlights "Over".', '"Over" highlight karne wala rule lagayein.')); } },
        { id: "count", title: H("How many over", "Kitne zyada"), text: H("I2: count the items over budget.", "I2: budget se zyada items ginein."), cells: ["Budget!I2"], points: 1, criterion: "analysis", hints: T3(H("COUNTIF on Status.", "Status par COUNTIF."), H('Criteria "Over".', 'Criteria "Over".'), H('=COUNTIF(F2:F9,"Over")', '=COUNTIF(F2:F9,"Over")')), check: (w) => checkFormula(w, { sheet: "Budget", cell: "I2", anyOf: [["COUNTIF", "COUNTIFS"]], sources: src, expect: (x) => R.filter((i) => A(x, i) > B(x, i)).length }) },
        { id: "worst", title: H("Biggest overspend", "Sab se bara zyada kharch"), text: H("I3: the item with the largest variance, using MAX and a lookup.", "I3: sab se bare variance wala item, MAX aur lookup se."), cells: ["Budget!I3"], points: 2, criterion: "analysis", hints: T3(H("MAX(D2:D9) is the biggest variance.", "MAX(D2:D9) sab se bara variance hai."), H("Look it up in D and return A.", "Use D mein dhoondein aur A wapas karein."), H("=XLOOKUP(MAX(D2:D9),D2:D9,A2:A9)", "=XLOOKUP(MAX(D2:D9),D2:D9,A2:A9)")), check: (w) => checkFormula(w, { sheet: "Budget", cell: "I3", fns: ["MAX"], anyOf: [["XLOOKUP", "INDEX", "VLOOKUP", "LOOKUP"]], sources: src, expect: (x) => worst(x) }) },
      ],
      insight: { prompt: H("Write to the president: what went over, by how much in total, and what to change in next year's budget.", "President ko likhein: kya zyada hua, kul kitna, aur aglay saal ke budget mein kya badalna chahiye."), mustMention: [worst(wbOf(sh))], minWords: 35, maxWords: 140, points: 3 },
    };
  },
};

export const CD: Exercise = {
  id: "xl-ch-d-dashboard",
  code: "Challenge D",
  level: "advanced",
  kind: "challenge",
  title: H("Build a Dashboard", "Dashboard banayein"),
  summary: H("A bigger dataset, the same owner's questions: KPIs, two charts and a recommendation.", "Bara dataset, owner ke wahi sawal: KPIs, do charts aur recommendation."),
  minutes: 40,
  objectives: [H("Build a dashboard without step-by-step help", "Qadam ba qadam madad ke baghair dashboard banayein")],
  skills: ["KPIs", "PivotTable", "charts", "insights"],
  prereq: ["xl-a3-dashboard"],
  xp: 90,
  passMark: 70,
  make(seed) {
    const biz = chooseBiz(seed, ["supermarket", "textile", "cafe", "electronics"]);
    const d = dashboardInstance(seed + 11, biz, 120);
    return {
      wb: d.wb,
      business: biz.name,
      brief: H(`${biz.name} hired you for a day. Fill the Dashboard sheet, add a branch chart and a category profit chart, and write the recommendation.`, `${biz.name} ne aap ko ek din ke liye hire kiya. Dashboard sheet bharein, branch chart aur category profit chart lagayein, aur recommendation likhein.`),
      tasks: d.tasks.map((t) => ({ ...t, criterion: t.id.startsWith("chart") ? "visualisation" : t.id === "best" ? "analysis" : "formulas" })),
      insight: { prompt: H("3 to 5 sentences: what's working, what isn't, and what to do next, with numbers.", "3 se 5 jumlay: kya chal raha hai, kya nahi, aur aage kya karna hai, numbers ke saath."), mustMention: [d.bestBranch(d.wb)], minWords: 40, maxWords: 160, points: 4 },
    };
  },
};

export const CE: Exercise = {
  id: "xl-ch-e-mistakes",
  code: "Challenge E",
  level: "intermediate",
  kind: "challenge",
  title: H("Find the Mistake", "Ghalti dhoondein"),
  summary: H("An intern's sales sheet has five hidden mistakes. Find and fix them all.", "Intern ki sales sheet mein paanch chhupi ghaltiyan hain. Sab dhoond kar theek karein."),
  minutes: 25,
  objectives: [H("Audit someone else's formulas", "Kisi aur ke formulas ka audit"), H("Spot hardcoding, wrong ranges and broken references", "Hardcoding, ghalat ranges aur toote references pehchanein")],
  skills: ["auditing", "absolute references", "ranges", "VLOOKUP"],
  prereq: ["xl-i3-lookup"],
  xp: 70,
  passMark: 80,
  make(seed) {
    const biz = BUSINESSES.electronics;
    const r = seedRand(seed, "ce");
    const items = Array.from({ length: 10 }, () => pick(r, biz.products));
    const rows = items.map((p, i) => {
      const q = int(r, 1, 4);
      const row = i + 2;
      return [p.name, p.category, q, p.price, row === 7 ? String(q * p.price) : `=C${row}*D${row}`, `=E${row}*I${row - 1}`];
    });
    rows[0][5] = "=E2*I1";
    const sh = makeSheet("Sales", [["Product", "Category", "Qty", "Unit Price", "Revenue", "Discount"], ...rows], { fmt: { 3: PKR, 4: PKR, 5: PKR } });
    sh.cells.H1 = { input: "Discount rate", fmt: { bold: true } };
    sh.cells.I1 = { input: "5%", fmt: { num: "percent", dp: 0, fill: "#e8f3ee" } };
    sh.cells.A12 = { input: "Total", fmt: { bold: true } };
    sh.cells.C12 = { input: "=SUM(C2:C11)", fmt: { bold: true } };
    sh.cells.E12 = { input: "=SUM(E2:E10)", fmt: { num: "pkr", bold: true } };
    sh.cells.A13 = { input: "Average Qty per line", fmt: { bold: true } };
    sh.cells.C13 = { input: "=AVERAGE(C2:C12)", fmt: { bold: true } };
    const rates: [string, number][] = [["Phones", 0.04], ["Laptops", 0.03], ["Accessories", 0.08]];
    sh.cells.H4 = { input: "Category", fmt: { bold: true } };
    sh.cells.I4 = { input: "Commission", fmt: { bold: true } };
    rates.forEach(([c, v], i) => {
      sh.cells[`H${5 + i}`] = { input: c };
      sh.cells[`I${5 + i}`] = { input: String(v), fmt: { num: "percent", dp: 0 } };
    });
    sh.cells.H9 = { input: "Commission on Phones", fmt: { bold: true } };
    sh.cells.I9 = { input: '=VLOOKUP("Phones",H5:I7,2)', fmt: { num: "percent", dp: 0 } };
    sh.widths = { 0: 170, 1: 100, 2: 60, 3: 100, 4: 110, 5: 100, 7: 170, 8: 100 };
    const src = [{ sheet: "Sales", range: "C2:D11" }, { sheet: "Sales", range: "I1" }];
    const q = (w: Workbook, i: number) => Number(rawColumn(w, "Sales", `C${i}`)[0]);
    const p = (w: Workbook, i: number) => Number(rawColumn(w, "Sales", `D${i}`)[0]);
    const R = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`An intern at ${biz.name} built this sheet and the totals look off. There are five separate mistakes. Find and fix each one. Don't change the Qty, Unit Price or rate inputs.`, `${biz.name} ke intern ne yeh sheet banayi aur totals ghalat lagte hain. Paanch alag ghaltiyan hain. Har ek dhoond kar theek karein. Qty, Unit Price ya rate inputs na badlein.`),
      tasks: [
        { id: "rev", title: H("Revenue column", "Revenue column"), text: H("Every revenue cell should calculate, not be typed.", "Har revenue cell calculate kare, type na ho."), points: 2, criterion: "auditing", hints: T3(H("Click through E2:E11 and watch the formula bar.", "E2:E11 par click karte jayein aur formula bar dekhein."), H("One cell shows a number in the formula bar instead of a formula.", "Ek cell formula bar mein formula ki jagah number dikhata hai."), H("E7 is typed. Replace it with =C7*D7.", "E7 type kiya gaya hai. Ise =C7*D7 se badlein.")), check: (w) => checkColumn(w, { sheet: "Sales", col: "E", r1: 2, r2: 11, sources: src, expectRow: (x, _c, i) => q(x, i) * p(x, i) }) },
        { id: "disc", title: H("Discount column", "Discount column"), text: H("Every discount should use the rate in I1.", "Har discount I1 ka rate use kare."), points: 2, criterion: "auditing", hints: T3(H("Only the first discount looks right.", "Sirf pehla discount sahi lagta hai."), H("When copied down, I1 became I2, I3...", "Neeche copy karne par I1, I2, I3 ban gaya."), H("=E2*$I$1, then fill down.", "=E2*$I$1, phir neeche fill karein.")), check: (w) => checkColumn(w, { sheet: "Sales", col: "F", r1: 2, r2: 11, sources: src, absolute: [{ cell: "I1" }], expectRow: (x, _c, i) => q(x, i) * p(x, i) * Number(rawColumn(x, "Sales", "I1")[0]) }) },
        { id: "total", title: H("Total revenue", "Total revenue"), text: H("The total should include every line.", "Total mein har line shamil ho."), cells: ["Sales!E12"], points: 2, criterion: "auditing", hints: T3(H("Compare the range in E12 with the rows of data.", "E12 ki range ko data rows se milayein."), H("The data ends at row 11.", "Data row 11 par khatam hota hai."), H("=SUM(E2:E11)", "=SUM(E2:E11)")), check: (w) => checkFormula(w, { sheet: "Sales", cell: "E12", fns: ["SUM"], sources: src, expect: (x) => sum(R.map((i) => q(x, i) * p(x, i))) }) },
        { id: "avg", title: H("Average quantity", "Average quantity"), text: H("The average should only use the item lines.", "Average sirf item lines use kare."), cells: ["Sales!C13"], points: 2, criterion: "auditing", hints: T3(H("What's in C12?", "C12 mein kya hai?"), H("The average includes the Total row, which inflates it.", "Average mein Total row shamil hai, jo ise barha deti hai."), H("=AVERAGE(C2:C11)", "=AVERAGE(C2:C11)")), check: (w) => checkFormula(w, { sheet: "Sales", cell: "C13", fns: ["AVERAGE"], sources: src, tol: 0.005, expect: (x) => sum(R.map((i) => q(x, i))) / 10 }) },
        { id: "lookup", title: H("Commission lookup", "Commission lookup"), text: H("I9 should show the Phones commission from the table.", "I9 table se Phones ka commission dikhaye."), cells: ["Sales!I9"], points: 2, criterion: "auditing", hints: T3(H("Compare I9 with the Phones row in the table.", "I9 ko table ki Phones row se milayein."), H("VLOOKUP without a 4th argument assumes the list is sorted and finds an approximate match.", "4th argument ke baghair VLOOKUP samajhta hai list sorted hai aur qareebi match dhoondta hai."), H('=VLOOKUP("Phones",H5:I7,2,FALSE) or =XLOOKUP("Phones",H5:H7,I5:I7)', '=VLOOKUP("Phones",H5:I7,2,FALSE) ya =XLOOKUP("Phones",H5:H7,I5:I7)')), check: (w) => { const r2 = checkFormula(w, { sheet: "Sales", cell: "I9", anyOf: [["VLOOKUP", "XLOOKUP", "INDEX"]], sources: [{ sheet: "Sales", range: "I5:I7" }], tol: 0.0001, expect: (x) => Number(rawColumn(x, "Sales", "I5")[0]) }); return r2; } },
      ],
    };
  },
};

export const CHALLENGES = [CA, CB, CC, CD, CE];
export { topOf, by };
