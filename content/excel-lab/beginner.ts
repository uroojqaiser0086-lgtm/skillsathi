// Beginner level (Learn): cells, ranges, formatting, arithmetic, SUM, AVERAGE, MIN, MAX,
// COUNT, COUNTA, relative and absolute references, sort, filter and a first chart.
import { shuffle } from "@/lib/lab/random";
import type { Exercise } from "@/lib/excel/exercise";
import { checkColumn, checkFormula, nums, sum, pass, fail, cellValue, close } from "@/lib/excel/checks";
import { makeSheet } from "@/lib/excel/tools";
import { BUSINESSES, MONTH_NAMES, dailySales, int, monthlyByCategory, seedRand, transactions } from "@/lib/excel/datasets";
import type { Workbook } from "@/lib/excel/engine";
import { H, PKR, answerBlock, filterSafeAnswer, checkChart, checkFilter, checkFormat, checkSorted, rawColumn, txnSheet, wbOf } from "./kit";

const cafe = BUSINESSES.cafe;

export const B1: Exercise = {
  id: "xl-b1-sum",
  code: "B1",
  level: "beginner",
  kind: "lesson",
  title: H("Cells, formatting and SUM", "Cells, formatting aur SUM"),
  summary: H("Total two weeks of café sales and work out the average bill per customer.", "Café ki do hafton ki sales jama karein aur har customer ka average bill nikalein."),
  minutes: 10,
  objectives: [H("Select a range and format it as Pakistani rupees", "Range select karke Pakistani rupees mein format karein"), H("Add a column with SUM", "SUM se column jama karein"), H("Divide one cell by another", "Ek cell ko doosre se divide karein")],
  skills: ["ranges", "formatting", "SUM", "arithmetic"],
  prereq: [],
  xp: 30,
  passMark: 100,
  make(seed) {
    const days = dailySales(seed, 14);
    const sh = makeSheet("Sales", [["Date", "Customers", "Sales"], ...days.map((d) => [d.date, d.customers, d.sales])], { fmt: { 0: { num: "date" } } });
    sh.widths = { 0: 110, 1: 100, 2: 110 };
    answerBlock(sh, "E", 2, ["Total sales", "Total customers", "Average bill per customer"], [PKR, undefined, PKR]);
    const wb = wbOf(sh);
    const src = [{ sheet: "Sales", range: "B2:C15" }];
    return {
      wb,
      business: cafe.name,
      brief: H(`You help at ${cafe.name} in ${cafe.city}. The owner wants the totals for the last two weeks. Blank days were closed days.`, `Aap ${cafe.city} mein ${cafe.name} par madad karte hain. Owner ko pichhle do hafton ke totals chahiye. Khaali din band din thay.`),
      tasks: [
        {
          id: "fmt",
          title: H("Format sales as rupees", "Sales ko rupees mein format karein"),
          text: H("Select C2:C15 and choose the Rs format from the toolbar.", "C2:C15 select karein aur toolbar se Rs format chunein."),
          cells: ["Sales!C2:C15"],
          points: 1,
          hints: [H("Click C2, hold Shift and click C15 to select the range.", "C2 par click karein, Shift dabaye rakhein aur C15 par click karein."), H("With the range selected, open the number format menu (it says General).", "Range select karke number format menu kholein (jis par General likha hai)."), H("Pick 'Rs (PKR)'. The numbers stay the same, only how they look changes.", "'Rs (PKR)' chunein. Numbers wahi rehte hain, sirf dikhne ka tareeqa badalta hai.")],
          check: (w) => checkFormat(w, "Sales", "C2:C15", "pkr", H("Some sales cells aren't in Rs format yet. Select all of C2:C15 and apply Rs.", "Kuch sales cells abhi Rs format mein nahi. Poora C2:C15 select karke Rs lagayein.")),
        },
        {
          id: "total",
          title: H("Total sales", "Total sales"),
          text: H("In F2, add up all the sales with SUM.", "F2 mein SUM se tamam sales jama karein."),
          cells: ["Sales!F2"],
          points: 2,
          hints: [H("Every formula starts with =.", "Har formula = se shuru hota hai."), H("SUM needs a range: the first cell, a colon, then the last cell.", "SUM ko range chahiye: pehla cell, colon, phir aakhri cell."), H("Try =SUM(C2:C15).", "=SUM(C2:C15) try karein.")],
          check: (w) => checkFormula(w, { sheet: "Sales", cell: "F2", fns: ["SUM"], sources: src, expect: (x) => sum(nums(rawColumn(x, "Sales", "C2:C15"))) }),
        },
        {
          id: "cust",
          title: H("Total customers", "Total customers"),
          text: H("In F3, add up the customers.", "F3 mein customers jama karein."),
          cells: ["Sales!F3"],
          points: 2,
          hints: [H("It's the same idea as total sales, on a different column.", "Total sales jaisa hi hai, bas column alag hai."), H("Customers are in column B.", "Customers column B mein hain."), H("=SUM(B2:B15)", "=SUM(B2:B15)")],
          check: (w) => checkFormula(w, { sheet: "Sales", cell: "F3", fns: ["SUM"], sources: src, expect: (x) => sum(nums(rawColumn(x, "Sales", "B2:B15"))) }),
        },
        {
          id: "avg",
          title: H("Average bill", "Average bill"),
          text: H("In F4, divide total sales by total customers. Use the cells you just calculated, not typed numbers.", "F4 mein total sales ko total customers se divide karein. Abhi nikale hue cells use karein, type kiye numbers nahi."),
          cells: ["Sales!F4"],
          points: 2,
          hints: [H("Divide with the / sign.", "/ sign se divide karein."), H("Refer to the cells that hold your totals.", "Un cells ko refer karein jin mein aap ke totals hain."), H("=F2/F3", "=F2/F3")],
          check: (w) =>
            checkFormula(w, {
              sheet: "Sales",
              cell: "F4",
              sources: src,
              tol: 0.5,
              // F2 and F3 are marked by their own tasks; a typed F3 must not fail a correct =F2/F3
              inputs: [
                { cell: "F2", value: (x) => sum(nums(rawColumn(x, "Sales", "C2:C15"))) },
                { cell: "F3", value: (x) => sum(nums(rawColumn(x, "Sales", "B2:B15"))) },
              ],
              expect: (x) => sum(nums(rawColumn(x, "Sales", "C2:C15"))) / sum(nums(rawColumn(x, "Sales", "B2:B15"))),
            }),
        },
      ],
    };
  },
};

export const B2: Exercise = {
  id: "xl-b2-stats",
  code: "B2",
  level: "beginner",
  kind: "lesson",
  title: H("AVERAGE, MIN, MAX and COUNT", "AVERAGE, MIN, MAX aur COUNT"),
  summary: H("Summarise a month of café sales: best day, worst day, average, and how many days were open.", "Café ki ek mahine ki sales ka khulasa: behtareen din, kamzor din, average, aur kitne din khula raha."),
  minutes: 12,
  objectives: [H("Use AVERAGE, MIN and MAX", "AVERAGE, MIN aur MAX use karein"), H("Know the difference between COUNT and COUNTA", "COUNT aur COUNTA ka farq samjhein")],
  skills: ["AVERAGE", "MIN", "MAX", "COUNT", "COUNTA"],
  prereq: ["xl-b1-sum"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const days = dailySales(seed + 7, 30);
    const sh = makeSheet("Sales", [["Date", "Customers", "Sales"], ...days.map((d) => [d.date, d.customers, d.sales])], { fmt: { 0: { num: "date" }, 2: PKR } });
    sh.widths = { 0: 110, 1: 100, 2: 110 };
    answerBlock(sh, "E", 2, ["Average daily sales (open days)", "Best day's sales", "Worst day's sales (open days)", "Days the café was open", "Days in the report"], [PKR, PKR, PKR]);
    const src = [{ sheet: "Sales", range: "B2:C31" }];
    const sales = (x: Workbook) => nums(rawColumn(x, "Sales", "C2:C31"));
    return {
      wb: wbOf(sh),
      business: cafe.name,
      brief: H(`${cafe.name} closed on a few days in November (blank rows). The owner asks for a quick summary of the month.`, `${cafe.name} November mein kuch din band raha (khaali rows). Owner mahine ka mukhtasar khulasa maangte hain.`),
      tasks: [
        { id: "avg", title: H("Average daily sales", "Average daily sales"), text: H("In F2, use AVERAGE on the sales column. Blank days are skipped automatically.", "F2 mein sales column par AVERAGE lagayein. Khaali din khud hi chhoot jate hain."), cells: ["Sales!F2"], points: 2, hints: [H("AVERAGE works like SUM: give it a range.", "AVERAGE SUM ki tarah kaam karta hai: range dein."), H("Sales are in C2:C31.", "Sales C2:C31 mein hain."), H("=AVERAGE(C2:C31)", "=AVERAGE(C2:C31)")], check: (w) => checkFormula(w, { sheet: "Sales", cell: "F2", fns: ["AVERAGE"], sources: src, tol: 0.5, expect: (x) => { const s = sales(x); return sum(s) / s.length; } }) },
        { id: "max", title: H("Best day", "Behtareen din"), text: H("In F3, find the highest sales with MAX.", "F3 mein MAX se sab se zyada sales nikalein."), cells: ["Sales!F3"], points: 1, hints: [H("MAX returns the biggest number in a range.", "MAX range ka sab se bara number deta hai."), H("Use the same range as before.", "Pehle wali range use karein."), H("=MAX(C2:C31)", "=MAX(C2:C31)")], check: (w) => checkFormula(w, { sheet: "Sales", cell: "F3", fns: ["MAX"], sources: src, expect: (x) => Math.max(...sales(x)) }) },
        { id: "min", title: H("Worst open day", "Sab se kamzor khula din"), text: H("In F4, find the lowest sales with MIN. Closed (blank) days don't count.", "F4 mein MIN se sab se kam sales nikalein. Band (khaali) din shamil nahi."), cells: ["Sales!F4"], points: 1, hints: [H("MIN is the opposite of MAX.", "MIN MAX ka ulat hai."), H("MIN ignores blank cells, so closed days won't give zero.", "MIN khaali cells ko ignore karta hai, is liye band din zero nahi denge."), H("=MIN(C2:C31)", "=MIN(C2:C31)")], check: (w) => checkFormula(w, { sheet: "Sales", cell: "F4", fns: ["MIN"], sources: src, expect: (x) => Math.min(...sales(x)) }) },
        { id: "count", title: H("Open days", "Khule din"), text: H("In F5, count the days that have a sales number, using COUNT.", "F5 mein COUNT se un dinon ko ginein jin mein sales number hai."), cells: ["Sales!F5"], points: 2, hints: [H("COUNT counts cells that contain numbers.", "COUNT un cells ko ginta hai jin mein numbers hon."), H("Count the sales column, because closed days are blank there.", "Sales column ginein, kyun ke band din wahan khaali hain."), H("=COUNT(C2:C31)", "=COUNT(C2:C31)")], check: (w) => checkFormula(w, { sheet: "Sales", cell: "F5", fns: ["COUNT"], sources: src, expect: (x) => sales(x).length }) },
        { id: "counta", title: H("Days in the report", "Report ke din"), text: H("In F6, count all the dates with COUNTA. Dates are filled even on closed days.", "F6 mein COUNTA se tamam dates ginein. Band dinon par bhi date likhi hai."), cells: ["Sales!F6"], points: 2, hints: [H("COUNTA counts any cell that isn't empty: numbers, dates or text.", "COUNTA har bhare hue cell ko ginta hai: number, date ya text."), H("Use the Date column.", "Date column use karein."), H("=COUNTA(A2:A31)", "=COUNTA(A2:A31)")], check: (w) => checkFormula(w, { sheet: "Sales", cell: "F6", fns: ["COUNTA"], sources: src, expect: () => 30 }) },
      ],
    };
  },
};

export const B3: Exercise = {
  id: "xl-b3-refs",
  code: "B3",
  level: "beginner",
  kind: "lesson",
  title: H("Relative and absolute references", "Relative aur absolute references"),
  summary: H("Build an invoice: line totals, sales tax from one rate cell, and a grand total.", "Invoice banayein: line totals, ek rate cell se sales tax, aur grand total."),
  minutes: 15,
  objectives: [H("Fill a formula down a column", "Formula ko column mein neeche fill karein"), H("Lock a cell with $ so it doesn't move", "$ se cell lock karein taake woh na hile")],
  skills: ["relative references", "absolute references", "fill down"],
  prereq: ["xl-b1-sum"],
  xp: 40,
  passMark: 100,
  make(seed) {
    const biz = BUSINESSES.clothing;
    const r = seedRand(seed, "b3");
    const items = shuffle(biz.products, r).slice(0, 6);
    const rows = items.map((p) => [p.name, int(r, 1, 6), p.price]);
    const sh = makeSheet("Invoice", [["Product", "Qty", "Unit Price", "Line Total", "Sales Tax", "Total"], ...rows], { fmt: { 2: PKR } });
    sh.cells.H1 = { input: "Sales tax rate", fmt: { bold: true } };
    sh.cells.I1 = { input: "18%", fmt: { num: "percent", dp: 0, fill: "#e8f3ee" } };
    sh.cells.E8 = { input: "Grand total", fmt: { bold: true } };
    sh.cells.F8 = { input: "", fmt: { fill: "#fff7d6", num: "pkr", bold: true } };
    for (let i = 2; i <= 7; i++) for (const c of ["D", "E", "F"]) sh.cells[`${c}${i}`] = { input: "", fmt: { num: "pkr", fill: "#fff7d6" } };
    sh.widths = { 0: 180, 1: 60, 2: 100, 3: 110, 4: 100, 5: 110, 7: 120 };
    const src = [{ sheet: "Invoice", range: "B2:C7" }, { sheet: "Invoice", range: "I1:I1" }];
    const qty = (w: Workbook, row: number) => Number(rawColumn(w, "Invoice", `B${row}`)[0]);
    const price = (w: Workbook, row: number) => Number(rawColumn(w, "Invoice", `C${row}`)[0]);
    const rate = (w: Workbook) => Number(rawColumn(w, "Invoice", "I1")[0]);
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`A shop in Lahore orders stock from ${biz.name}. Finish the invoice. The sales tax rate is in I1, so if the government changes it, only one cell needs editing.`, `Lahore ki ek shop ${biz.name} se maal mangwati hai. Invoice mukammal karein. Sales tax rate I1 mein hai, taake government badle to sirf ek cell edit karna pare.`),
      tasks: [
        { id: "line", title: H("Line totals", "Line totals"), text: H("In D2 multiply Qty by Unit Price, then fill it down to D7.", "D2 mein Qty ko Unit Price se multiply karein, phir D7 tak neeche fill karein."), cells: ["Invoice!D2:D7"], points: 2, hints: [H("Multiply with *. Start with row 2 only.", "* se multiply karein. Pehle sirf row 2."), H("=B2*C2 in D2. Then drag the small square at the cell's corner down to D7, or copy D2 and paste into D3:D7.", "D2 mein =B2*C2. Phir cell ke kone wala chhota square D7 tak drag karein, ya D2 copy karke D3:D7 mein paste karein."), H("When copied down, B2 becomes B3, B4... That's a relative reference.", "Neeche copy karne par B2, B3, B4 ban jata hai. Yeh relative reference hai.")], check: (w) => checkColumn(w, { sheet: "Invoice", col: "D", r1: 2, r2: 7, sources: src, expectRow: (x, _c, row) => qty(x, row) * price(x, row) }) },
        { id: "tax", title: H("Sales tax with a locked rate", "Locked rate ke saath sales tax"), text: H("In E2 multiply the line total by the tax rate in I1, then fill down. Lock I1 with $ signs.", "E2 mein line total ko I1 ke tax rate se multiply karein, phir neeche fill karein. I1 ko $ signs se lock karein."), cells: ["Invoice!E2:E7"], points: 3, hints: [H("If you fill =D2*I1 down, the next row becomes =D3*I2, and I2 is empty.", "Agar =D2*I1 neeche fill karein to agli row =D3*I2 ban jati hai, aur I2 khaali hai."), H("A $ before the column and the row keeps that part fixed when copied.", "Column aur row se pehle $ copy karne par us hissay ko fix rakhta hai."), H("=D2*$I$1 (or press F4 after typing I1).", "=D2*$I$1 (ya I1 likh kar F4 dabayein).")], check: (w) => checkColumn(w, { sheet: "Invoice", col: "E", r1: 2, r2: 7, sources: src, absolute: [{ cell: "I1" }], inputsRow: (row) => [{ cell: `D${row}`, value: (x) => qty(x, row) * price(x, row) }], expectRow: (x, _c, row) => qty(x, row) * price(x, row) * rate(x) }) },
        { id: "total", title: H("Total per line", "Har line ka total"), text: H("In F2 add the line total and tax, and fill down to F7.", "F2 mein line total aur tax jama karein, aur F7 tak fill karein."), cells: ["Invoice!F2:F7"], points: 2, hints: [H("Add the two cells to the left.", "Baayen ke do cells jama karein."), H("=D2+E2", "=D2+E2"), H("Then fill down.", "Phir neeche fill karein.")], check: (w) => checkColumn(w, { sheet: "Invoice", col: "F", r1: 2, r2: 7, sources: src, inputsRow: (row) => [{ cell: `D${row}`, value: (x) => qty(x, row) * price(x, row) }, { cell: `E${row}`, value: (x) => qty(x, row) * price(x, row) * rate(x) }], expectRow: (x, _c, row) => qty(x, row) * price(x, row) * (1 + rate(x)) }) },
        { id: "grand", title: H("Grand total", "Grand total"), text: H("In F8, add up F2:F7.", "F8 mein F2:F7 jama karein."), cells: ["Invoice!F8"], points: 1, hints: [H("You know this one: SUM.", "Yeh aap jaante hain: SUM."), H("Range F2:F7.", "Range F2:F7."), H("=SUM(F2:F7)", "=SUM(F2:F7)")], check: (w) => checkFormula(w, { sheet: "Invoice", cell: "F8", fns: ["SUM"], sources: src, inputs: [2, 3, 4, 5, 6, 7].map((row) => ({ cell: `F${row}`, value: (x: Workbook) => qty(x, row) * price(x, row) * (1 + rate(x)) })), expect: (x) => [2, 3, 4, 5, 6, 7].reduce((a, row) => a + qty(x, row) * price(x, row) * (1 + rate(x)), 0) }) },
      ],
    };
  },
};

export const B4: Exercise = {
  id: "xl-b4-sort",
  code: "B4",
  level: "beginner",
  kind: "lesson",
  title: H("Sort and filter", "Sort aur filter"),
  summary: H("Sort a supermarket's orders by price and filter to one branch.", "Supermarket ke orders ko price se sort karein aur ek branch tak filter karein."),
  minutes: 10,
  objectives: [H("Sort a whole table without breaking rows", "Rows tore baghair poori table sort karein"), H("Filter a table to show only some rows", "Table ko filter karke sirf kuch rows dikhayein")],
  skills: ["sort", "filter"],
  prereq: ["xl-b1-sum"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const biz = BUSINESSES.supermarket;
    const set = transactions(seed, biz, 24, { months: [11] });
    const sh = txnSheet("Orders", set.clean);
    const branch = set.clean[Math.floor(seedRand(seed, "b4")() * set.clean.length)].branch;
    filterSafeAnswer(sh, "J", `Most expensive order in ${branch} (Order ID)`); // K1: stays visible when the filter hides rows
    const wb = wbOf(sh);
    const original = wbOf(txnSheet("Orders", set.clean));
    const inBranch = set.clean.filter((t) => t.branch === branch);
    const top = Math.max(...inBranch.map((t) => t.price));
    const ids = inBranch.filter((t) => t.price === top).map((t) => t.id);
    return {
      wb,
      business: biz.name,
      brief: H(`${biz.name} (${biz.city}) wants to see its priciest items first, and the ${branch} branch manager only wants her branch.`, `${biz.name} (${biz.city}) mehngi items pehle dekhna chahta hai, aur ${branch} branch manager sirf apni branch dekhna chahti hain.`),
      tasks: [
        { id: "sort", title: H("Sort by Unit Price, largest first", "Unit Price se sort, bara pehle"), text: H("Click inside the table, choose Sort, pick 'Unit Price' and 'Largest to smallest'.", "Table ke andar click karein, Sort chunein, 'Unit Price' aur 'Largest to smallest' chunein."), cells: ["Orders!A1:H25"], points: 2, hints: [H("Sorting one column alone mixes up the rows. Sort the whole table.", "Sirf ek column sort karne se rows gadbad ho jati hain. Poori table sort karein."), H("Select A1:H25 (or click any cell in it) and press Sort.", "A1:H25 select karein (ya us mein koi cell click karein) aur Sort dabayein."), H("Keep 'My data has headers' ticked so row 1 stays on top.", "'My data has headers' tick rakhein taake row 1 upar rahe.")], check: (w) => checkSorted(w, original, "Orders", "A2:H25", 7, true, H("Unit Price should go from largest to smallest", "Unit Price bare se chhote ki taraf jaye")) },
        { id: "filter", title: H(`Show only ${branch}`, `Sirf ${branch} dikhayein`), text: H(`Turn on the filter and keep only the ${branch} branch.`, `Filter on karein aur sirf ${branch} branch rakhein.`), cells: ["Orders!C1"], points: 2, hints: [H("Click inside the table and press Filter. Small arrows appear on the headers.", "Table mein click karke Filter dabayein. Headers par chhote arrows aa jate hain."), H("Open the arrow on 'Branch'.", "'Branch' wala arrow kholein."), H(`Untick everything except ${branch}.`, `${branch} ke ilawa sab untick karein.`)], check: (w) => checkFilter(w, "Orders", 2, [branch]) },
        { id: "read", title: H("Read the answer", "Jawab parhein"), text: H(`Now the top visible row is the most expensive ${branch} order. Type its Order ID in K1, next to the label at the top.`, `Ab sab se upar wali row ${branch} ka sab se mehnga order hai. Us ki Order ID upar label ke saath K1 mein likhein.`), cells: ["Orders!K1"], points: 1, hints: [H("After sorting and filtering, look at the first row under the header.", "Sort aur filter ke baad header ke neeche pehli row dekhein."), H("The Order ID is in column A.", "Order ID column A mein hai."), H("Type it exactly, for example SA-1012.", "Bilkul waisa likhein, jaise SA-1012.")], check: (w) => { const v = cellValue(w, "Orders", "K1"); return typeof v === "string" && ids.some((id) => close(v, id)) ? pass(H("Correct.", "Sahi.")) : fail("wrong_value", H(`That isn't the most expensive ${branch} order. Check that both the sort and the filter are on.`, `Yeh ${branch} ka sab se mehnga order nahi. Check karein ke sort aur filter dono lage hain.`)); } },
      ],
    };
  },
};

export const B5: Exercise = {
  id: "xl-b5-chart",
  code: "B5",
  level: "beginner",
  kind: "lesson",
  title: H("Your first charts", "Aap ke pehle charts"),
  summary: H("Show a year of café sales as a trend, and compare menu categories.", "Café ki saal bhar ki sales ko trend ke tor par dikhayein, aur menu categories ka muqabla karein."),
  minutes: 12,
  objectives: [H("Use a line chart for a trend over time", "Waqt ke saath trend ke liye line chart"), H("Use a column or bar chart to compare categories", "Categories ke muqablay ke liye column ya bar chart")],
  skills: ["charts", "chart choice"],
  prereq: ["xl-b2-stats"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const cats = ["Drinks", "Food", "Desserts"];
    const m = monthlyByCategory(seed, cafe, cats, 380000);
    const monthly = makeSheet("Monthly", [["Month", "Sales"], ...MONTH_NAMES.map((mn, i) => [mn, m[i].reduce((a, b) => a + b, 0)])], { fmt: { 1: PKR } });
    monthly.cells.A14 = { input: "Total", fmt: { bold: true } };
    monthly.cells.B14 = { input: "", fmt: { num: "pkr", bold: true, fill: "#fff7d6" } };
    const categories = makeSheet("Categories", [["Category", "Sales"], ...cats.map((c, j) => [c, m.reduce((a, row) => a + row[j], 0)])], { fmt: { 1: PKR } });
    monthly.widths = { 0: 80, 1: 120 };
    categories.widths = { 0: 110, 1: 120 };
    return {
      wb: wbOf(monthly, categories),
      business: cafe.name,
      brief: H(`${cafe.name}'s owner is presenting to an investor. She needs a chart of the year's monthly sales and one comparing Drinks, Food and Desserts.`, `${cafe.name} ki owner investor ko presentation de rahi hain. Unhein saal ki monthly sales ka chart aur Drinks, Food aur Desserts ka muqabla karta chart chahiye.`),
      tasks: [
        { id: "total", title: H("Year total", "Saal ka total"), text: H("In Monthly!B14, add up the 12 months.", "Monthly!B14 mein 12 mahine jama karein."), cells: ["Monthly!B14"], points: 1, hints: [H("SUM again.", "Phir SUM."), H("Months are in B2:B13.", "Mahine B2:B13 mein hain."), H("=SUM(B2:B13)", "=SUM(B2:B13)")], check: (w) => checkFormula(w, { sheet: "Monthly", cell: "B14", fns: ["SUM"], sources: [{ sheet: "Monthly", range: "B2:B13" }], expect: (x) => sum(nums(rawColumn(x, "Monthly", "B2:B13"))) }) },
        { id: "trend", title: H("Trend chart", "Trend chart"), text: H("On Monthly, select A1:B13 (not the total) and insert a chart that shows the trend over the year. Give it a title.", "Monthly par A1:B13 select karein (total nahi) aur aisa chart lagayein jo saal bhar ka trend dikhaye. Title dein."), cells: ["Monthly!A1:B13"], points: 2, hints: [H("Which chart shows how something goes up and down over time?", "Kaun sa chart dikhata hai ke cheez waqt ke saath kaise barhti ghatti hai?"), H("Don't include row 14: the total would look like a 13th month.", "Row 14 shamil na karein: total 13wan mahina lagega."), H("A line chart. Then type a title like 'Monthly sales 2026'.", "Line chart. Phir 'Monthly sales 2026' jaisa title likhein.")], check: (w) => checkChart(w, { types: ["line"], sourceSheet: "Monthly", mustInclude: "B2:B13", wrongTypeHelp: H("A line chart shows a trend over time best. Columns work, but a line makes rises and dips easier to see.", "Waqt ke saath trend line chart sab se acha dikhata hai. Columns chal jate hain, magar line mein utaar chadhao zyada wazeh hai.") }) },
        { id: "compare", title: H("Compare categories", "Categories ka muqabla"), text: H("On Categories, chart A1:B4 so it's easy to compare the three categories. Give it a title.", "Categories par A1:B4 ka chart banayein taake teen categories ka muqabla aasaan ho. Title dein."), cells: ["Categories!A1:B4"], points: 2, hints: [H("You're comparing separate groups, not a time series.", "Aap alag groups ka muqabla kar rahe hain, waqt ka silsila nahi."), H("Bars of different lengths are the easiest to compare.", "Mukhtalif lambai ki bars ka muqabla sab se aasaan hai."), H("A column or bar chart.", "Column ya bar chart.")], check: (w) => checkChart(w, { types: ["column", "bar"], sourceSheet: "Categories", mustInclude: "B2:B4", wrongTypeHelp: H("For comparing categories, a column or bar chart is clearer. A pie only shows shares, and a line suggests a time order that isn't there.", "Categories ke muqablay ke liye column ya bar chart zyada wazeh hai. Pie sirf hissay dikhata hai, aur line aisi tarteeb dikhati hai jo hai nahi.") }) },
      ],
    };
  },
};

export const BEGINNER = [B1, B2, B3, B4, B5];
