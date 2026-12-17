// Intermediate level (Practise): IF and nested IF, SUMIF(S), COUNTIF(S), AVERAGEIF, lookups
// across sheets with IFERROR, text and date functions, and cleaning messy data.
import type { Exercise } from "@/lib/excel/exercise";
import { checkColumn, checkFormula, fail, pass, sum, type TaskResult } from "@/lib/excel/checks";
import { makeSheet } from "@/lib/excel/tools";
import { BUSINESSES, STAFF_FIRST, STAFF_LAST, int, iso, pick, seedRand, transactions } from "@/lib/excel/datasets";
import { formatDate, parseDateText, type Workbook } from "@/lib/excel/engine";
import { H, PKR, answerBlock, chooseBiz, properTrim, rawColumn, tableRows, txnSheet, wbOf } from "./kit";

const raw = (w: Workbook, sheet: string, a: string) => rawColumn(w, sheet, a)[0];
const n = (w: Workbook, sheet: string, a: string) => Number(raw(w, sheet, a) ?? 0);

export const I1: Exercise = {
  id: "xl-i1-if",
  code: "I1",
  level: "intermediate",
  kind: "lesson",
  title: H("IF and nested IF", "IF aur nested IF"),
  summary: H("Decide which sales staff met their target and work out their bonus.", "Faisla karein ke kis sales staff ne target poora kiya aur un ka bonus nikalein."),
  minutes: 15,
  objectives: [H("Make a yes/no decision with IF", "IF se haan/nahi ka faisla"), H("Handle three outcomes with a nested IF", "Nested IF se teen nataij"), H("Count results with COUNTIF", "COUNTIF se nataij ginein")],
  skills: ["IF", "nested IF", "COUNTIF"],
  prereq: ["xl-b3-refs"],
  xp: 45,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["electronics", "clothing", "supermarket"]);
    const r = seedRand(seed, "i1");
    const rows = Array.from({ length: 10 }, (_, i) => {
      const target = Math.round((biz.id === "electronics" ? 2_000_000 : 600_000) * (0.8 + r() * 0.5) / 10000) * 10000;
      const actual = Math.round((target * (0.7 + r() * 0.65)) / 1000) * 1000;
      return [`${STAFF_FIRST[(i * 7 + int(r, 0, 19)) % 20]} ${pick(r, STAFF_LAST)}`, biz.branches[i % biz.branches.length], target, actual];
    });
    const sh = makeSheet("Staff", [["Name", "Branch", "Target", "Actual", "Met target?", "Bonus"], ...rows], { fmt: { 2: PKR, 3: PKR } });
    for (let i = 2; i <= 11; i++) {
      sh.cells[`E${i}`] = { input: "", fmt: { fill: "#fff7d6" } };
      sh.cells[`F${i}`] = { input: "", fmt: { fill: "#fff7d6", num: "pkr" } };
    }
    sh.widths = { 0: 150, 1: 110, 2: 110, 3: 110, 4: 100, 5: 100 };
    answerBlock(sh, "H", 2, ["Total bonus", "Staff who met target"], [PKR]);
    const src = [{ sheet: "Staff", range: "C2:D11" }];
    const bonus = (w: Workbook, row: number) => {
      const t = n(w, "Staff", `C${row}`);
      const a = n(w, "Staff", `D${row}`);
      return a >= t * 1.2 ? 10000 : a >= t ? 5000 : 0;
    };
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name} pays a bonus each quarter. Staff who reach their target get Rs 5,000. Staff who beat it by 20% or more get Rs 10,000. Everyone else gets 0.`, `${biz.name} har quarter bonus deta hai. Target poora karne walon ko Rs 5,000. 20% ya zyada aagay jane walon ko Rs 10,000. Baqi sab ko 0.`),
      tasks: [
        { id: "met", title: H("Met target?", "Target poora hua?"), text: H('In E2 show "Yes" if Actual is at least the Target, otherwise "No". Fill down to E11.', 'E2 mein "Yes" dikhayein agar Actual kam az kam Target ke barabar ho, warna "No". E11 tak fill karein.'), cells: ["Staff!E2:E11"], points: 2, hints: [H("IF has three parts: a test, the result if true, the result if false.", "IF ke teen hissay: test, sach ho to nateeja, ghalat ho to nateeja."), H("The test is D2>=C2. Text results go in double quotes.", 'Test D2>=C2 hai. Text nataij double quotes mein.'), H('=IF(D2>=C2,"Yes","No")', '=IF(D2>=C2,"Yes","No")')], check: (w) => checkColumn(w, { sheet: "Staff", col: "E", r1: 2, r2: 11, fns: ["IF"], sources: src, expectRow: (x, _c, row) => (n(x, "Staff", `D${row}`) >= n(x, "Staff", `C${row}`) ? "Yes" : "No") }) },
        { id: "bonus", title: H("Bonus with a nested IF", "Nested IF se bonus"), text: H("In F2 work out the bonus (10,000 / 5,000 / 0) with an IF inside an IF. Fill down to F11.", "F2 mein IF ke andar IF se bonus (10,000 / 5,000 / 0) nikalein. F11 tak fill karein."), cells: ["Staff!F2:F11"], points: 3, hints: [H("Check the biggest case first: 20% over target means Actual >= Target*1.2.", "Pehle sab se bara case check karein: 20% zyada ka matlab Actual >= Target*1.2."), H("If that's false, the 'else' part is another IF for reaching the target.", "Agar yeh ghalat ho to 'else' wala hissa ek aur IF hai, target tak pohanchne ke liye."), H("=IF(D2>=C2*1.2,10000,IF(D2>=C2,5000,0))", "=IF(D2>=C2*1.2,10000,IF(D2>=C2,5000,0))")], check: (w) => checkColumn(w, { sheet: "Staff", col: "F", r1: 2, r2: 11, fns: ["IF"], sources: src, expectRow: (x, _c, row) => bonus(x, row) }) },
        { id: "total", title: H("Total bonus", "Total bonus"), text: H("In I2, add up all bonuses.", "I2 mein tamam bonus jama karein."), cells: ["Staff!I2"], points: 1, hints: [H("SUM the bonus column.", "Bonus column ka SUM."), H("F2:F11", "F2:F11"), H("=SUM(F2:F11)", "=SUM(F2:F11)")], check: (w) => checkFormula(w, { sheet: "Staff", cell: "I2", fns: ["SUM"], sources: src, expect: (x) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].reduce((a, row) => a + bonus(x, row), 0) }) },
        { id: "count", title: H("How many met target", "Kitnon ne target poora kiya"), text: H('In I3, count the "Yes" answers with COUNTIF.', 'I3 mein COUNTIF se "Yes" ginein.'), cells: ["Staff!I3"], points: 2, hints: [H("COUNTIF(range, what to count).", "COUNTIF(range, kya ginna hai)."), H('The range is E2:E11 and the criteria is "Yes".', 'Range E2:E11 aur criteria "Yes" hai.'), H('=COUNTIF(E2:E11,"Yes")', '=COUNTIF(E2:E11,"Yes")')], check: (w) => checkFormula(w, { sheet: "Staff", cell: "I3", fns: ["COUNTIF"], sources: src, expect: (x) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((row) => n(x, "Staff", `D${row}`) >= n(x, "Staff", `C${row}`)).length }) },
      ],
    };
  },
};

export const I2: Exercise = {
  id: "xl-i2-ifs",
  code: "I2",
  level: "intermediate",
  kind: "lesson",
  title: H("SUMIF, SUMIFS, COUNTIF(S) and AVERAGEIF", "SUMIF, SUMIFS, COUNTIF(S) aur AVERAGEIF"),
  summary: H("Answer a manager's questions about branch and category sales with conditional formulas.", "Conditional formulas se branch aur category sales ke baare mein manager ke sawalon ke jawab dein."),
  minutes: 18,
  objectives: [H("Add up with one condition (SUMIF) and several (SUMIFS)", "Ek shart (SUMIF) aur kai sharton (SUMIFS) ke saath jama"), H("Count with conditions", "Sharton ke saath ginna"), H("Average with a condition", "Shart ke saath average")],
  skills: ["SUMIF", "SUMIFS", "COUNTIF", "COUNTIFS", "AVERAGEIF"],
  prereq: ["xl-i1-if"],
  xp: 50,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["clothing", "restaurant", "supermarket"]);
    const set = transactions(seed, biz, 40, { months: [10, 11] });
    const sh = txnSheet("Orders", set.clean, { revenue: true });
    const r = seedRand(seed, "i2");
    const X = pick(r, biz.branches);
    const Y = pick(r, biz.branches.filter((b) => b !== X));
    const C = pick(r, set.categories);
    answerBlock(sh, "K", 2, [`Revenue from ${X}`, `${C} revenue in ${X}`, "Orders with 3 or more items", `${C} orders in ${X}`, `Average order revenue in ${Y}`], [PKR, PKR, undefined, undefined, PKR]);
    const N = set.clean.length + 1;
    const src = [{ sheet: "Orders", range: `G2:H${N}` }];
    const rows = (w: Workbook) => tableRows(w, "Orders", 8, N + 1).map((t) => ({ branch: String(t.v[2]), cat: String(t.v[5]), qty: Number(t.v[6]), rev: Number(t.v[6]) * Number(t.v[7]) }));
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`The ops manager at ${biz.name} sends five quick questions about October and November. Answer each with a formula so the numbers stay right when more orders are added.`, `${biz.name} ke ops manager ne October aur November ke baare mein paanch sawal bheje. Har ek ka jawab formula se dein taake orders barhne par bhi numbers sahi rahein.`),
      tasks: [
        { id: "sumif", title: H(`Revenue from ${X}`, `${X} ki revenue`), text: H(`In L2, total the Revenue column for ${X} only, with SUMIF.`, `L2 mein SUMIF se sirf ${X} ki Revenue jama karein.`), cells: ["Orders!L2"], points: 2, hints: [H("SUMIF(range to check, condition, range to add).", "SUMIF(check karne wali range, shart, jama karne wali range)."), H(`Check the Branch column (C) for "${X}" and add the Revenue column (I).`, `Branch column (C) mein "${X}" check karein aur Revenue column (I) jama karein.`), H(`=SUMIF(C2:C${N},"${X}",I2:I${N})`, `=SUMIF(C2:C${N},"${X}",I2:I${N})`)], check: (w) => checkFormula(w, { sheet: "Orders", cell: "L2", fns: ["SUMIF"], sources: src, expect: (x) => sum(rows(x).filter((t) => t.branch === X).map((t) => t.rev)) }) },
        { id: "sumifs", title: H(`${C} in ${X}`, `${X} mein ${C}`), text: H(`In L3, total ${C} revenue in ${X}, with SUMIFS (two conditions).`, `L3 mein SUMIFS (do sharten) se ${X} mein ${C} ki revenue jama karein.`), cells: ["Orders!L3"], points: 3, hints: [H("SUMIFS puts the range to add first, then pairs of (range, condition).", "SUMIFS mein pehle jama karne wali range, phir (range, shart) ke jore."), H(`Pairs: Branch = "${X}" and Category = "${C}".`, `Jore: Branch = "${X}" aur Category = "${C}".`), H(`=SUMIFS(I2:I${N},C2:C${N},"${X}",F2:F${N},"${C}")`, `=SUMIFS(I2:I${N},C2:C${N},"${X}",F2:F${N},"${C}")`)], check: (w) => checkFormula(w, { sheet: "Orders", cell: "L3", fns: ["SUMIFS"], sources: src, expect: (x) => sum(rows(x).filter((t) => t.branch === X && t.cat === C).map((t) => t.rev)) }) },
        { id: "countif", title: H("Bigger orders", "Bare orders"), text: H("In L4, count orders with a Qty of 3 or more, with COUNTIF.", "L4 mein COUNTIF se 3 ya zyada Qty wale orders ginein."), cells: ["Orders!L4"], points: 2, hints: [H("Conditions with signs go in quotes.", "Signs wali sharten quotes mein jati hain."), H('The condition is ">=3".', 'Shart ">=3" hai.'), H(`=COUNTIF(G2:G${N},">=3")`, `=COUNTIF(G2:G${N},">=3")`)], check: (w) => checkFormula(w, { sheet: "Orders", cell: "L4", fns: ["COUNTIF"], sources: src, expect: (x) => rows(x).filter((t) => t.qty >= 3).length }) },
        { id: "countifs", title: H(`${C} orders in ${X}`, `${X} mein ${C} orders`), text: H(`In L5, count orders that are ${C} and from ${X}, with COUNTIFS.`, `L5 mein COUNTIFS se ${X} ke ${C} orders ginein.`), cells: ["Orders!L5"], points: 2, hints: [H("COUNTIFS is pairs of (range, condition), nothing to add.", "COUNTIFS sirf (range, shart) ke jore hain, jama kuch nahi."), H("Use the Branch and Category columns.", "Branch aur Category columns use karein."), H(`=COUNTIFS(C2:C${N},"${X}",F2:F${N},"${C}")`, `=COUNTIFS(C2:C${N},"${X}",F2:F${N},"${C}")`)], check: (w) => checkFormula(w, { sheet: "Orders", cell: "L5", fns: ["COUNTIFS"], sources: src, expect: (x) => rows(x).filter((t) => t.branch === X && t.cat === C).length }) },
        { id: "avgif", title: H(`Average order in ${Y}`, `${Y} ka average order`), text: H(`In L6, find the average Revenue per order in ${Y}, with AVERAGEIF.`, `L6 mein AVERAGEIF se ${Y} mein har order ki average Revenue nikalein.`), cells: ["Orders!L6"], points: 2, hints: [H("AVERAGEIF works exactly like SUMIF.", "AVERAGEIF bilkul SUMIF ki tarah kaam karta hai."), H(`Check Branch for "${Y}", average the Revenue column.`, `Branch mein "${Y}" check karein, Revenue column ka average.`), H(`=AVERAGEIF(C2:C${N},"${Y}",I2:I${N})`, `=AVERAGEIF(C2:C${N},"${Y}",I2:I${N})`)], check: (w) => checkFormula(w, { sheet: "Orders", cell: "L6", fns: ["AVERAGEIF"], sources: src, tol: 0.5, expect: (x) => { const v = rows(x).filter((t) => t.branch === Y).map((t) => t.rev); return v.length ? sum(v) / v.length : 0; } }) },
      ],
    };
  },
};

export const I3: Exercise = {
  id: "xl-i3-lookup",
  code: "I3",
  level: "intermediate",
  kind: "lesson",
  title: H("Lookups across sheets", "Sheets ke darmiyan lookup"),
  summary: H("Pull product names and prices from a price list, and handle a code that isn't in the list.", "Price list se product names aur prices laayein, aur aisa code sambhalein jo list mein nahi."),
  minutes: 20,
  objectives: [H("Use XLOOKUP or VLOOKUP with exact match", "Exact match ke saath XLOOKUP ya VLOOKUP"), H("Refer to another sheet", "Doosri sheet ko refer karna"), H("Catch missing values with IFERROR", "IFERROR se missing values pakarna")],
  skills: ["XLOOKUP", "VLOOKUP", "IFERROR", "cross-sheet references"],
  prereq: ["xl-i2-ifs"],
  xp: 50,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["clothing", "electronics", "cosmetics", "supermarket"]);
    const r = seedRand(seed, "i3");
    const products = makeSheet("Products", [["Code", "Product", "Category", "Price"], ...biz.products.map((p) => [p.code, p.name, p.category, p.price])], { fmt: { 3: PKR } });
    products.widths = { 0: 90, 1: 180, 2: 110, 3: 100 };
    const bad = int(r, 3, 12);
    const rows = Array.from({ length: 14 }, (_, i) => [`ORD-${2201 + i}`, i === bad ? `${biz.products[0].code.split("-")[0]}-999` : pick(r, biz.products).code, int(r, 1, 5)]);
    const orders = makeSheet("Orders", [["Order ID", "Product Code", "Qty", "Product", "Unit Price", "Revenue"], ...rows]);
    for (let i = 2; i <= 15; i++) {
      orders.cells[`D${i}`] = { input: "", fmt: { fill: "#fff7d6" } };
      orders.cells[`E${i}`] = { input: "", fmt: { fill: "#fff7d6", num: "pkr" } };
      orders.cells[`F${i}`] = { input: "", fmt: { fill: "#fff7d6", num: "pkr" } };
    }
    orders.widths = { 0: 90, 1: 110, 2: 60, 3: 180, 4: 100, 5: 110 };
    const src = [{ sheet: "Products", range: `D2:D${biz.products.length + 1}` }, { sheet: "Orders", range: "C2:C15" }];
    const P = (w: Workbook) => tableRows(w, "Products", 4).map((t) => ({ code: String(t.v[0]), name: String(t.v[1]), price: Number(t.v[3]) }));
    const find = (w: Workbook, row: number) => P(w).find((p) => p.code.toLowerCase() === String(raw(w, "Orders", `B${row}`)).toLowerCase());
    return {
      wb: wbOf(orders, products),
      business: biz.name,
      brief: H(`${biz.name}'s order sheet only has product codes. The names and prices live on the Products sheet. One order (row ${bad + 2}) has a code that isn't in the price list: it should say "Not found" instead of an error.`, `${biz.name} ki order sheet mein sirf product codes hain. Names aur prices Products sheet par hain. Ek order (row ${bad + 2}) ka code price list mein nahi: wahan error ki jagah "Not found" likha aana chahiye.`),
      tasks: [
        { id: "name", title: H("Product name", "Product ka naam"), text: H('In D2, look up the product name for the code in B2 from the Products sheet. Show "Not found" if the code is missing. Fill down to D15.', 'D2 mein B2 ke code ka product name Products sheet se dhoondein. Code na mile to "Not found" dikhayein. D15 tak fill karein.'), cells: ["Orders!D2:D15"], points: 3, hints: [H("XLOOKUP(what to find, where to find it, what to return). Lock the Products ranges with $.", "XLOOKUP(kya dhoondna hai, kahan, kya wapas dena hai). Products ranges ko $ se lock karein."), H("A range on another sheet looks like Products!$A$2:$A$8.", "Doosri sheet ki range aisi dikhti hai: Products!$A$2:$A$8."), H(`=IFERROR(XLOOKUP(B2,Products!$A$2:$A$${biz.products.length + 1},Products!$B$2:$B$${biz.products.length + 1}),"Not found")`, `=IFERROR(XLOOKUP(B2,Products!$A$2:$A$${biz.products.length + 1},Products!$B$2:$B$${biz.products.length + 1}),"Not found")`)], check: (w) => checkColumn(w, { sheet: "Orders", col: "D", r1: 2, r2: 15, anyOf: [["XLOOKUP", "VLOOKUP", "INDEX", "LOOKUP"], ["IFERROR", "IFNA", "XLOOKUP"]], sources: src, expectRow: (x, _c, row) => find(x, row)?.name ?? "Not found" }) },
        { id: "price", title: H("Unit price", "Unit price"), text: H("In E2, look up the price the same way. Show 0 when the code is missing. Fill down to E15.", "E2 mein isi tarah price dhoondein. Code na mile to 0 dikhayein. E15 tak fill karein."), cells: ["Orders!E2:E15"], points: 3, hints: [H("Same formula as the name, returning the Price column instead.", "Naam wala formula hi, bas Price column wapas karein."), H("With VLOOKUP, Price is column 4 of Products!$A$2:$D$8, and the last argument must be FALSE for an exact match.", "VLOOKUP mein Price Products!$A$2:$D$8 ka column 4 hai, aur exact match ke liye aakhri argument FALSE hona chahiye."), H(`=IFERROR(VLOOKUP(B2,Products!$A$2:$D$${biz.products.length + 1},4,FALSE),0)`, `=IFERROR(VLOOKUP(B2,Products!$A$2:$D$${biz.products.length + 1},4,FALSE),0)`)], check: (w) => checkColumn(w, { sheet: "Orders", col: "E", r1: 2, r2: 15, anyOf: [["XLOOKUP", "VLOOKUP", "INDEX", "LOOKUP"]], sources: src, expectRow: (x, _c, row) => find(x, row)?.price ?? 0 }) },
        { id: "rev", title: H("Revenue", "Revenue"), text: H("In F2, multiply Qty by Unit Price and fill down to F15.", "F2 mein Qty ko Unit Price se multiply karein aur F15 tak fill karein."), cells: ["Orders!F2:F15"], points: 1, hints: [H("Qty is in C, price in E.", "Qty C mein, price E mein."), H("=C2*E2", "=C2*E2"), H("Fill down.", "Neeche fill karein.")], check: (w) => checkColumn(w, { sheet: "Orders", col: "F", r1: 2, r2: 15, sources: src, expectRow: (x, _c, row) => n(x, "Orders", `C${row}`) * (find(x, row)?.price ?? 0) }) },
      ],
    };
  },
};

export const I4: Exercise = {
  id: "xl-i4-text",
  code: "I4",
  level: "intermediate",
  kind: "lesson",
  title: H("Text and date functions", "Text aur date functions"),
  summary: H("Tidy a messy customer list and work out how long each customer has been with the business.", "Gandi customer list saaf karein aur nikalein ke har customer kitne arsay se business ke saath hai."),
  minutes: 18,
  objectives: [H("Fix spacing and capitals with TRIM and PROPER", "TRIM aur PROPER se spacing aur capitals theek karein"), H("Pull out part of a text with LEFT and FIND", "LEFT aur FIND se text ka hissa nikalein"), H("Work with dates: TEXT and subtracting dates", "Dates ke saath kaam: TEXT aur dates ghatana")],
  skills: ["TRIM", "PROPER", "LEFT", "FIND", "TEXT", "dates"],
  prereq: ["xl-i2-ifs"],
  xp: 45,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["cosmetics", "cafe", "clothing"]);
    const r = seedRand(seed, "i4");
    const mess = (s: string) => pick(r, [s.toLowerCase(), s.toUpperCase(), `  ${s}`, `${s.split(" ")[0]}   ${s.split(" ")[1]}`, `${s.toLowerCase()} `]);
    const rows = Array.from({ length: 8 }, (_, i) => {
      const name = `${STAFF_FIRST[(i * 3 + int(r, 0, 19)) % 20]} ${pick(r, STAFF_LAST)}`;
      return [mess(name), iso(int(r, 2023, 2026), int(r, 1, 12), int(r, 1, 28))];
    });
    rows.sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const sh = makeSheet("Customers", [["Name (as typed)", "Joined", "Clean Name", "First Name", "Month Joined", "Days as customer"], ...rows], { fmt: { 1: { num: "date" } } });
    for (let i = 2; i <= 9; i++) for (const c of ["C", "D", "E", "F"]) sh.cells[`${c}${i}`] = { input: "", fmt: { fill: "#fff7d6" } };
    sh.cells.H1 = { input: "Report date", fmt: { bold: true } };
    sh.cells.I1 = { input: "2026-12-01", fmt: { num: "date", fill: "#e8f3ee" } };
    sh.widths = { 0: 180, 1: 100, 2: 160, 3: 100, 4: 100, 5: 120, 7: 100, 8: 110 };
    const src = [{ sheet: "Customers", range: "B2:B9" }];
    const clean = (w: Workbook, row: number) => properTrim(String(raw(w, "Customers", `A${row}`) ?? ""));
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`Customers signed up to ${biz.name}'s loyalty list by typing their own names, so the spacing and capitals are all over the place. Tidy the list for a WhatsApp campaign.`, `Customers ne ${biz.name} ki loyalty list mein apne naam khud type kiye, is liye spacing aur capitals bikhre hue hain. WhatsApp campaign ke liye list saaf karein.`),
      tasks: [
        { id: "clean", title: H("Clean names", "Saaf naam"), text: H("In C2, remove extra spaces and fix the capitals of A2. Fill down to C9.", "C2 mein A2 ki extra spaces hatayein aur capitals theek karein. C9 tak fill karein."), cells: ["Customers!C2:C9"], points: 3, hints: [H("TRIM removes extra spaces. PROPER makes each word start with a capital.", "TRIM extra spaces hatata hai. PROPER har lafz ko capital se shuru karta hai."), H("You can put one function inside another.", "Ek function doosre ke andar rakh sakte hain."), H("=PROPER(TRIM(A2))", "=PROPER(TRIM(A2))")], check: (w) => checkColumn(w, { sheet: "Customers", col: "C", r1: 2, r2: 9, fns: ["PROPER", "TRIM"], sources: src, expectRow: (x, _c, row) => clean(x, row) }) },
        { id: "first", title: H("First name", "Pehla naam"), text: H("In D2, take the first name from the clean name in C2 (everything before the space). Fill down.", "D2 mein C2 ke saaf naam se pehla naam nikalein (space se pehle sab kuch). Neeche fill karein."), cells: ["Customers!D2:D9"], points: 3, hints: [H("FIND(\" \",C2) tells you where the space is.", "FIND(\" \",C2) batata hai space kahan hai."), H("LEFT(text, how many characters). You want one fewer than the space's position.", "LEFT(text, kitne characters). Aap ko space ki position se ek kam chahiye."), H('=LEFT(C2,FIND(" ",C2)-1)', '=LEFT(C2,FIND(" ",C2)-1)')], check: (w) => checkColumn(w, { sheet: "Customers", col: "D", r1: 2, r2: 9, fns: ["LEFT"], anyOf: [["FIND", "SEARCH"]], sources: src, expectRow: (x, _c, row) => clean(x, row).split(" ")[0] }) },
        { id: "month", title: H("Month joined", "Shamil hone ka mahina"), text: H('In E2, show the month the customer joined as three letters (like "Mar") with TEXT. Fill down.', 'E2 mein TEXT se customer ke shamil hone ka mahina teen huroof mein dikhayein (jaise "Mar"). Neeche fill karein.'), cells: ["Customers!E2:E9"], points: 2, hints: [H("TEXT(value, format) shows a date in any format.", "TEXT(value, format) date ko kisi bhi format mein dikhata hai."), H('The format code for a short month name is "mmm".', 'Chhote mahine ke naam ka format code "mmm" hai.'), H('=TEXT(B2,"mmm")', '=TEXT(B2,"mmm")')], check: (w) => checkColumn(w, { sheet: "Customers", col: "E", r1: 2, r2: 9, fns: ["TEXT"], sources: src, expectRow: (x, _c, row) => { const d = raw(x, "Customers", `B${row}`); return typeof d === "number" ? formatDate(d, "mmm") : ""; } }) },
        { id: "days", title: H("Days as customer", "Customer kitne din se"), text: H("In F2, subtract the Joined date from the Report date in I1. Lock I1. Fill down.", "F2 mein Report date (I1) se Joined date ghatayein. I1 lock karein. Neeche fill karein."), cells: ["Customers!F2:F9"], points: 2, hints: [H("Dates are numbers underneath, so you can subtract them.", "Dates andar se numbers hain, is liye ghata sakte hain."), H("Use $I$1 so every row uses the same report date.", "$I$1 use karein taake har row wahi report date le."), H("=$I$1-B2 (format the result as a number, not a date)", "=$I$1-B2 (nateeje ko date nahi, number format dein)")], check: (w) => checkColumn(w, { sheet: "Customers", col: "F", r1: 2, r2: 9, absolute: [{ cell: "I1" }], sources: src, expectRow: (x, _c, row) => Number(raw(x, "Customers", "I1")) - Number(raw(x, "Customers", `B${row}`)) }) },
      ],
    };
  },
};

/** Shared checks for cleaning tasks: compares the learner's table to the answer key by Order ID. */
export function cleaningChecks(sheet: string, clean: { id: string; branch: string; category: string; qty: number | null; date: string }[], removedIds: string[] = []) {
  const key = new Map(clean.map((t) => [t.id, t]));
  const rows = (w: Workbook) => tableRows(w, sheet, 8).map((t) => ({ row: t.row, id: String(t.v[0]), date: t.v[1], branch: t.v[2], cat: t.v[5], qty: t.v[6] }));
  const keep = clean.filter((t) => !removedIds.includes(t.id));
  return {
    dupes(w: Workbook): TaskResult {
      const rs = rows(w);
      const seen = new Set<string>();
      const dup = rs.find((x) => (seen.has(x.id) ? true : (seen.add(x.id), false)));
      if (dup) return fail("structure", H(`Order ${dup.id} still appears more than once (row ${dup.row}).`, `Order ${dup.id} abhi bhi aik se zyada baar hai (row ${dup.row}).`));
      const missing = keep.find((t) => !seen.has(t.id));
      if (missing) return fail("structure", H(`Order ${missing.id} is gone. Only the extra copies should be removed, not the original.`, `Order ${missing.id} ghaib hai. Sirf faltu copies hatani thin, asal nahi.`));
      return pass(H("Every order appears exactly once.", "Har order bilkul ek baar hai."));
    },
    field(w: Workbook, f: "branch" | "cat", label: string): TaskResult {
      const bad = rows(w).filter((x) => key.has(x.id)).find((x) => String(x[f] ?? "") !== (f === "branch" ? key.get(x.id)!.branch : key.get(x.id)!.category));
      return bad ? fail("structure", H(`${label} in row ${bad.row} is "${bad[f] ?? ""}". It should match the standard spelling exactly.`, `Row ${bad.row} mein ${label} "${bad[f] ?? ""}" hai. Yeh standard spelling se bilkul milna chahiye.`)) : pass(H(`Every ${label.toLowerCase()} uses one consistent spelling.`, `Har ${label.toLowerCase()} ki ek jaisi spelling hai.`));
    },
    negatives(w: Workbook, negIds: string[]): TaskResult {
      const rs = rows(w);
      const neg = rs.find((x) => typeof x.qty === "number" && x.qty < 0);
      if (neg) return fail("structure", H(`Row ${neg.row} still has a negative quantity.`, `Row ${neg.row} mein abhi bhi manfi quantity hai.`));
      const wrong = rs.find((x) => negIds.includes(x.id) && x.qty !== key.get(x.id)!.qty);
      return wrong ? fail("structure", H(`Order ${wrong.id}: the fixed quantity should be ${key.get(wrong.id)!.qty} (the same number, without the minus).`, `Order ${wrong.id}: theek quantity ${key.get(wrong.id)!.qty} honi chahiye (wahi number, minus ke baghair).`)) : pass(H("Quantities fixed.", "Quantities theek ho gayin."));
    },
    dates(w: Workbook): TaskResult {
      const rs = rows(w);
      const bad = rs.find((x) => typeof x.date !== "number" && (typeof x.date !== "string" || parseDateText(x.date) === null));
      if (bad) return fail("structure", H(`Row ${bad.row} still has an impossible date (${bad.date}).`, `Row ${bad.row} mein abhi bhi namumkin date (${bad.date}) hai.`));
      const left = rs.find((x) => removedIds.includes(x.id));
      if (left) return fail("structure", H(`Order ${left.id} had an impossible date and should be removed.`, `Order ${left.id} ki date namumkin thi, ise hatana tha.`));
      return pass(H("All dates are real dates.", "Tamam dates asal dates hain."));
    },
  };
}

export const I5: Exercise = {
  id: "xl-i5-clean",
  code: "I5",
  level: "intermediate",
  kind: "lesson",
  title: H("Clean messy data", "Gande data ki safai"),
  summary: H("Remove duplicate orders, fix inconsistent spellings, correct negative quantities and flag missing values.", "Duplicate orders hatayein, mukhtalif spellings theek karein, manfi quantities durust karein aur missing values nishan zad karein."),
  minutes: 25,
  objectives: [H("Remove duplicates safely", "Duplicates mehfooz tareeqay se hatayein"), H("Standardise text with Find and Replace, TRIM and PROPER", "Find and Replace, TRIM aur PROPER se text ek jaisa karein"), H("Highlight missing values with conditional formatting", "Conditional formatting se missing values highlight karein")],
  skills: ["remove duplicates", "find and replace", "conditional formatting", "COUNTBLANK", "data cleaning"],
  prereq: ["xl-i4-text"],
  xp: 60,
  passMark: 100,
  make(seed) {
    const biz = BUSINESSES.supermarket;
    const set = transactions(seed, biz, 30, { months: [11], issues: { duplicates: 3, branchSpelling: 4, categoryCase: 3, negativeQty: 2, blankQty: 2 } });
    const sh = txnSheet("Orders", set.rows);
    const N = set.rows.length + 1;
    answerBlock(sh, "J", 2, ["Orders with missing Qty"]);
    const negIds = set.rows.filter((t) => typeof t.qty === "number" && t.qty < 0).map((t) => t.id);
    const blanks = new Set(set.rows.filter((t) => t.qty === null).map((t) => t.id)).size;
    const c = cleaningChecks("Orders", set.clean);
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name}'s November orders were exported from three tills and merged badly. Before anyone analyses them: remove duplicate orders, make branch and category names consistent (${biz.branches.join(", ")}; ${set.categories.join(", ")}), fix the negative quantities (typed with a minus by mistake), and flag the missing quantities. Fix the data in place.`, `${biz.name} ke November orders teen tills se nikale gaye aur ghalat tareeqay se jore gaye. Analysis se pehle: duplicate orders hatayein, branch aur category names ek jaise karein (${biz.branches.join(", ")}; ${set.categories.join(", ")}), manfi quantities theek karein (ghalti se minus lag gaya), aur missing quantities nishan zad karein. Data usi jagah theek karein.`),
      facts: { problems: `${set.issues.duplicates} duplicates, ${set.issues.branchSpelling} branch spellings, ${set.issues.categoryCase} category spellings, ${set.issues.negativeQty} negative quantities, ${set.issues.blankQty} blank quantities` },
      tasks: [
        { id: "dupes", title: H("Remove duplicate orders", "Duplicate orders hatayein"), text: H("Some orders appear twice. Use the Remove duplicates button in the toolbar on the Order ID column.", "Kuch orders do baar hain. Order ID column par toolbar ka 'Remove duplicates' button use karein."), cells: [`Orders!A1:H${N}`], points: 2, hints: [H("A duplicate here means the same Order ID twice.", "Yahan duplicate ka matlab ek hi Order ID do baar."), H("Select the table, open Remove duplicates and tick only 'Order ID'.", "Table select karein, Remove duplicates kholein aur sirf 'Order ID' tick karein."), H("Check the count it reports: it should match the duplicates you expected.", "Jo ginti yeh bataye check karein: aap ke andaze ke duplicates se milni chahiye.")], check: (w) => c.dupes(w) },
        { id: "branch", title: H("Fix branch names", "Branch names theek karein"), text: H(`Every branch must be exactly one of: ${biz.branches.join(", ")}.`, `Har branch bilkul inmein se ek ho: ${biz.branches.join(", ")}.`), cells: [`Orders!C2:C${N}`], points: 2, hints: [H("Filter the Branch column to see every spelling that exists.", "Branch column filter karein taake har spelling nazar aaye."), H("Extra spaces and capitals: TRIM/PROPER in a helper column, then copy and Paste values back. Typos: Find and Replace.", "Extra spaces aur capitals: helper column mein TRIM/PROPER, phir copy karke Paste values wapas. Typos: Find and Replace."), H("Delete any helper column when you're done.", "Kaam ke baad helper column delete kar dein.")], check: (w) => c.field(w, "branch", "Branch") },
        { id: "cat", title: H("Fix category names", "Category names theek karein"), text: H(`Every category must be exactly one of: ${set.categories.join(", ")}.`, `Har category bilkul inmein se ek ho: ${set.categories.join(", ")}.`), cells: [`Orders!F2:F${N}`], points: 2, hints: [H("Same approach as branches.", "Branches wala tareeqa."), H("Watch for trailing spaces: 'Dairy ' isn't the same as 'Dairy'.", "Aakhir ki spaces par nazar rakhein: 'Dairy ' aur 'Dairy' ek nahi."), H("Find and Replace with 'Match entire cell' fixes one wrong spelling everywhere at once.", "'Match entire cell' ke saath Find and Replace ek ghalat spelling har jagah ek dam theek kar deta hai.")], check: (w) => c.field(w, "cat", "Category") },
        { id: "neg", title: H("Fix negative quantities", "Manfi quantities theek karein"), text: H("A quantity can't be negative. Remove the minus sign from those quantities.", "Quantity manfi nahi ho sakti. Un quantities se minus hata dein."), cells: [`Orders!G2:G${N}`], points: 2, hints: [H("Sort or filter Qty smallest first to find them.", "Unhein dhoondne ke liye Qty ko chhote se bare sort ya filter karein."), H("There are only a few, so you can retype them.", "Sirf chand hain, aap dobara type kar sakte hain."), H("Or use =ABS(G5) in a helper cell and paste the value back.", "Ya helper cell mein =ABS(G5) use karke value wapas paste karein.")], check: (w) => c.negatives(w, negIds) },
        { id: "blank", title: H("Flag missing quantities", "Missing quantities nishan zad karein"), text: H("Highlight blank Qty cells with conditional formatting (rule: 'Cell is blank'), then count them in K2 with COUNTBLANK. Use only the rows of your cleaned table.", "Conditional formatting (rule: 'Cell is blank') se khaali Qty cells highlight karein, phir K2 mein COUNTBLANK se ginein. Sirf apni saaf table ki rows use karein."), cells: [`Orders!G2:G${N}`, "Orders!K2"], points: 2, hints: [H("Don't guess missing quantities. Flag them so the manager can check the till slips.", "Missing quantities ka andaza na lagayein. Nishan lagayein taake manager till slips check kar sake."), H("Select the Qty cells, open Conditional formatting, choose 'Cell is blank' and a fill colour.", "Qty cells select karein, Conditional formatting kholein, 'Cell is blank' aur rang chunein."), H("=COUNTBLANK(G2:G28) if your cleaned data ends at row 28.", "=COUNTBLANK(G2:G28) agar aap ka saaf data row 28 par khatam hota hai.")], check: (w) => {
          const sh2 = w.sheets.find((s) => s.name === "Orders")!;
          const rule = (sh2.cf ?? []).find((x) => x.type === "blank" && /G/i.test(x.range));
          const f = checkFormula(w, { sheet: "Orders", cell: "K2", anyOf: [["COUNTBLANK", "COUNTIF", "COUNTIFS"]], sources: [], expect: () => blanks });
          if (!rule) return { ...fail("format", H("Add a conditional formatting rule 'Cell is blank' on the Qty column.", "Qty column par 'Cell is blank' wala conditional formatting rule lagayein.")), score: f.ok ? 0.5 : 0 };
          return f.ok ? pass(H(`Flagged and counted: ${blanks} missing.`, `Nishan aur ginti: ${blanks} missing.`)) : { ...f, score: 0.5 };
        } },
      ],
    };
  },
};

export const INTERMEDIATE = [I1, I2, I3, I4, I5];
