// Excel capstone: a full annual review for a fictional Pakistani business, in ten steps, scored
// against a rubric. Learners can improve and resubmit; every attempt is a new dataset.
import type { Exercise, ExTask } from "@/lib/excel/exercise";
import { checkColumn, checkFormula, cellValue, close, fail, pass, sum, type TaskResult } from "@/lib/excel/checks";
import { makeSheet } from "@/lib/excel/tools";
import { MONTH_NAMES, transactions } from "@/lib/excel/datasets";
import { fromSerial, parseDateText, type Workbook } from "@/lib/excel/engine";
import { H, PCT, PKR, checkChartOf, checkSummary, chooseBiz, rawColumn, tableRows, txnSheet, wbOf } from "./kit";
import { cleaningChecks } from "./intermediate";

const T3 = <T,>(a: T, b: T, c: T): [T, T, T] => [a, b, c];

export const RUBRIC: Record<string, { label: { en: string; ur: string } }> = {
  cleaning: { label: H("Data cleaning", "Data ki safai") },
  formulas: { label: H("Formulas", "Formulas") },
  analysis: { label: H("Analysis", "Tajziya") },
  visualisation: { label: H("Charts", "Charts") },
  dashboard: { label: H("Dashboard", "Dashboard") },
  insights: { label: H("Insights", "Insights") },
  auditing: { label: H("Finding mistakes", "Ghaltiyan dhoondna") },
  presentation: { label: H("Presentation", "Pesh kash") },
};

export const CAPSTONE: Exercise = {
  id: "xl-capstone",
  code: "Capstone",
  level: "advanced",
  kind: "capstone",
  title: H("Capstone: annual business review", "Capstone: saalana business review"),
  summary: H("Take a year of messy orders from raw data to a dashboard and a recommendation, in ten steps.", "Saal bhar ke gande orders ko raw data se dashboard aur recommendation tak, das qadmon mein le jayein."),
  minutes: 90,
  objectives: [H("Clean, calculate, summarise and chart a real-looking dataset", "Asal jaisa dataset saaf karein, hisaab lagayein, khulasa aur chart banayein"), H("Present KPIs and a recommendation a manager can act on", "Aise KPIs aur recommendation pesh karein jin par manager amal kar sake")],
  skills: ["data cleaning", "lookups", "IF", "PivotTable", "charts", "dashboards", "insights"],
  prereq: ["xl-a3-dashboard"],
  xp: 150,
  passMark: 70,
  make(seed) {
    const biz = chooseBiz(seed, ["clothing", "restaurant", "electronics", "cosmetics"]);
    const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const set = transactions(seed, biz, 110, { months, issues: { duplicates: 4, branchSpelling: 6, categoryCase: 4, negativeQty: 3, invalidDates: 2 } });
    const removed = Array.from(new Set(set.rows.filter((t) => parseDateText(t.date) === null).map((t) => t.id)));
    const orders = txnSheet("Orders", set.rows);
    const thr = biz.id === "electronics" ? 150000 : biz.id === "restaurant" ? 6000 : 10000;
    for (const [c, h] of [["I", "Revenue"], ["J", "Unit Cost"], ["K", "Cost"], ["L", "Profit"], ["M", "Order Size"]]) orders.cells[`${c}1`] = { input: h, fmt: { bold: true, fill: "#fff7d6" } };
    orders.cells.O1 = { input: "Large order from (Rs)", fmt: { bold: true } };
    orders.cells.P1 = { input: String(thr), fmt: { num: "pkr", fill: "#e8f3ee" } };
    orders.widths = { ...(orders.widths ?? {}), 12: 100, 14: 170, 15: 110 };
    const products = makeSheet("Products", [["Code", "Product", "Category", "Price", "Unit Cost"], ...biz.products.map((p) => [p.code, p.name, p.category, p.price, p.cost])], { fmt: { 3: PKR, 4: PKR } });
    products.widths = { 0: 90, 1: 180, 2: 110, 3: 100, 4: 100 };
    const dash = makeSheet("Dashboard", [[`${biz.name}: 2026 review`], [], ["KPI", "Value"], ["Total Revenue"], ["Total Profit"], ["Profit Margin"], ["Number of Orders"], ["Most profitable branch"], ["Most profitable product"]], { header: false, minCols: 14 });
    dash.cells.A1.fmt = { bold: true };
    dash.cells.A3.fmt = { bold: true, fill: "#e8f3ee" };
    dash.cells.B3 = { input: "Value", fmt: { bold: true, fill: "#e8f3ee" } };
    [PKR, PKR, PCT, undefined, undefined, undefined].forEach((f, i) => (dash.cells[`B${4 + i}`] = { input: "", fmt: { ...(f ?? {}), fill: "#fff7d6" } }));
    dash.widths = { 0: 200, 1: 170 };
    const wb = wbOf(dash, orders, products);
    const NP = biz.products.length + 1;

    const costOf = (w: Workbook) => new Map(tableRows(w, "Products", 5).map((t) => [String(t.v[0]).toLowerCase(), { cost: Number(t.v[4]), name: String(t.v[1]) }]));
    const facts = (w: Workbook) => {
      const cm = costOf(w);
      return tableRows(w, "Orders", 8).map((t) => {
        const qty = Number(t.v[6]) || 0;
        const rev = qty * (Number(t.v[7]) || 0);
        const p = cm.get(String(t.v[3]).toLowerCase());
        const cost = qty * (p?.cost ?? 0);
        return { row: t.row, branch: String(t.v[2]), product: p?.name ?? String(t.v[4]), date: t.v[1], rev, cost, profit: rev - cost };
      });
    };
    const group = (w: Workbook, k: "branch" | "product", v: "rev" | "profit") => {
      const m = new Map<string, number>();
      for (const f of facts(w)) m.set(f[k], (m.get(f[k]) ?? 0) + f[v]);
      return m;
    };
    const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const byMonth = (w: Workbook) => {
      const m = new Map<string, number>();
      for (const f of facts(w)) if (typeof f.date === "number") m.set(MONTH_NAMES[fromSerial(f.date).m - 1], (m.get(MONTH_NAMES[fromSerial(f.date).m - 1]) ?? 0) + f.rev);
      return m;
    };
    const lastRow = (w: Workbook) => Math.max(2, ...tableRows(w, "Orders", 1).map((t) => t.row));
    const src = (w: Workbook) => [{ sheet: "Orders", range: `G2:H${lastRow(w)}` }, { sheet: "Products", range: `E2:E${NP}` }];
    const raw = (w: Workbook, a: string) => rawColumn(w, "Orders", a)[0];
    const rowRev = (w: Workbook, r: number) => Number(raw(w, `G${r}`) ?? 0) * Number(raw(w, `H${r}`) ?? 0);
    const rowCost = (w: Workbook, r: number) => costOf(w).get(String(raw(w, `D${r}`)).toLowerCase())?.cost ?? 0;
    const c = cleaningChecks("Orders", set.clean, removed);
    const negIds = set.rows.filter((t) => typeof t.qty === "number" && t.qty < 0).map((t) => t.id);
    const avg = (rs: TaskResult[]): TaskResult => {
      const bad = rs.find((x) => !x.ok);
      const score = rs.reduce((a, x) => a + (x.ok ? 1 : x.score), 0) / rs.length;
      return bad ? { ...bad, score } : pass(H("All correct.", "Sab sahi."));
    };

    const tasks: ExTask[] = [
      { id: "s1", title: H("1. Remove duplicates", "1. Duplicates hatayein"), text: H("Every order should appear once.", "Har order ek baar aaye."), points: 2, criterion: "cleaning", hints: T3(H("Same Order ID = duplicate.", "Ek jaisi Order ID = duplicate."), H("Press Remove duplicates in the toolbar, key column Order ID.", "Toolbar mein 'Remove duplicates' dabayein, key column Order ID."), H("Do this first: later steps depend on it.", "Yeh pehle karein: agle qadam is par munhasir hain.")), check: (w) => c.dupes(w) },
      { id: "s2", title: H("2. Fix data errors", "2. Data ki ghaltiyan theek karein"), text: H(`Consistent names (${biz.branches.join(", ")}; ${set.categories.join(", ")}), no negative quantities, and delete rows with impossible dates.`, `Ek jaise naam (${biz.branches.join(", ")}; ${set.categories.join(", ")}), koi manfi quantity nahi, aur namumkin dates wali rows delete karein.`), points: 4, criterion: "cleaning", hints: T3(H("Use filters to see every variant of a name.", "Filters se har naam ki har shakal dekhein."), H("Find and Replace for typos; ABS for negatives.", "Typos ke liye Find and Replace; manfi ke liye ABS."), H("Sort by Date: impossible dates stay as text and collect together.", "Date se sort karein: namumkin dates text rehti hain aur ikatthi ho jati hain.")), check: (w) => avg([c.field(w, "branch", "Branch"), c.field(w, "cat", "Category"), c.negatives(w, negIds), c.dates(w)]) },
      { id: "s3", title: H("3. Revenue", "3. Revenue"), text: H("Column I: Qty × Unit Price for every order.", "Column I: har order ke liye Qty × Unit Price."), cells: ["Orders!I2:I120"], points: 2, criterion: "formulas", hints: T3(H("=G2*H2", "=G2*H2"), H("Fill down to the last order.", "Aakhri order tak fill karein."), H("Double-click the fill handle to fill to the end of the data.", "Data ke aakhir tak fill ke liye fill handle par double-click karein.")), check: (w) => checkColumn(w, { sheet: "Orders", col: "I", r1: 2, r2: lastRow(w), sources: src(w), expectRow: (x, _c, r) => rowRev(x, r) }) },
      { id: "s4", title: H("4. Cost and profit (lookup)", "4. Cost aur profit (lookup)"), text: H("J: look up each product's Unit Cost from the Products sheet by Product Code. K: Qty × Unit Cost. L: Revenue − Cost.", "J: Products sheet se Product Code ke zariye Unit Cost dhoondein. K: Qty × Unit Cost. L: Revenue − Cost."), cells: ["Orders!J2:L120"], points: 3, criterion: "formulas", hints: T3(H("Lock the Products ranges with $.", "Products ranges ko $ se lock karein."), H(`=XLOOKUP(D2,Products!$A$2:$A$${NP},Products!$E$2:$E$${NP})`, `=XLOOKUP(D2,Products!$A$2:$A$${NP},Products!$E$2:$E$${NP})`), H("=G2*J2 and =I2-K2, filled down.", "=G2*J2 aur =I2-K2, neeche fill.")), check: (w) => avg([
        checkColumn(w, { sheet: "Orders", col: "J", r1: 2, r2: lastRow(w), anyOf: [["XLOOKUP", "VLOOKUP", "INDEX", "LOOKUP"]], sources: src(w), expectRow: (x, _c, r) => rowCost(x, r) }),
        checkColumn(w, { sheet: "Orders", col: "K", r1: 2, r2: lastRow(w), sources: src(w), expectRow: (x, _c, r) => Number(raw(x, `G${r}`) ?? 0) * rowCost(x, r) }),
        checkColumn(w, { sheet: "Orders", col: "L", r1: 2, r2: lastRow(w), sources: src(w), expectRow: (x, _c, r) => rowRev(x, r) - Number(raw(x, `G${r}`) ?? 0) * rowCost(x, r) }),
      ]) },
      { id: "s5", title: H("5. Order size", "5. Order size"), text: H('Column M: "Large" if Revenue is at least the threshold in P1, otherwise "Standard". Lock P1.', 'Column M: "Large" agar Revenue P1 ki hadd ke barabar ya zyada ho, warna "Standard". P1 lock karein.'), cells: ["Orders!M2:M120", "Orders!P1"], points: 2, criterion: "formulas", hints: T3(H("IF with a comparison.", "Comparison ke saath IF."), H("Use $P$1 so the threshold doesn't move.", "$P$1 use karein taake hadd na hile."), H('=IF(I2>=$P$1,"Large","Standard")', '=IF(I2>=$P$1,"Large","Standard")')), check: (w) => checkColumn(w, { sheet: "Orders", col: "M", r1: 2, r2: lastRow(w), fns: ["IF"], absolute: [{ cell: "P1" }], sources: [...src(w), { sheet: "Orders", range: "P1" }], expectRow: (x, _c, r) => (rowRev(x, r) >= Number(raw(x, "P1")) ? "Large" : "Standard") }) },
      { id: "s6", title: H("6. Branch summary", "6. Branch summary"), text: H("A PivotTable summary (or SUMIFS) of Revenue and of Profit by Branch.", "Branch ke hisaab se Revenue aur Profit ka PivotTable summary (ya SUMIFS)."), points: 3, criterion: "analysis", hints: T3(H("Two summaries: Rows Branch with Values Revenue, then Values Profit.", "Do summaries: Rows Branch, Values Revenue, phir Values Profit."), H("Put each on its own sheet.", "Har ek apni sheet par."), H("Revenue and Profit columns must be filled first.", "Pehle Revenue aur Profit columns bharein.")), check: (w) => avg([
        checkSummary(w, { exclude: "Orders", labels: biz.branches, sources: src(w), what: H("Summarise Revenue by Branch.", "Branch ke hisaab se Revenue ka summary."), expect: (x, l) => group(x, "branch", "rev").get(l) ?? 0 }),
        checkSummary(w, { exclude: "Orders", labels: biz.branches, sources: src(w), what: H("Summarise Profit by Branch.", "Branch ke hisaab se Profit ka summary."), expect: (x, l) => group(x, "branch", "profit").get(l) ?? 0 }),
      ]) },
      { id: "s7", title: H("7. Product analysis", "7. Product tajziya"), text: H("Summarise Profit by Product, and find the most profitable product.", "Product ke hisaab se Profit ka summary, aur sab se munafa bakhsh product dhoondein."), points: 3, criterion: "analysis", hints: T3(H("Rows: Product. Values: Profit.", "Rows: Product. Values: Profit."), H("Look for the largest total.", "Sab se bara total dekhein."), H("Write it on the Dashboard in step 9.", "Qadam 9 mein Dashboard par likhein.")), check: (w) => checkSummary(w, { exclude: "Orders", labels: [...group(w, "product", "profit").keys()], sources: src(w), what: H("Summarise Profit by Product.", "Product ke hisaab se Profit ka summary."), expect: (x, l) => group(x, "product", "profit").get(l) ?? 0 }) },
      { id: "s8", title: H("8. Charts", "8. Charts"), text: H("Two charts: revenue by branch (compare) and revenue by month (trend). Tip: add a Month column with =TEXT(B2,\"mmm\") and summarise by it.", "Do charts: branch ke hisaab se revenue (muqabla) aur mahine ke hisaab se revenue (trend). Tip: =TEXT(B2,\"mmm\") se Month column banayein aur us ka summary."), points: 3, criterion: "visualisation", hints: T3(H("Chart from your summaries, not from the raw orders.", "Apne summaries se chart banayein, raw orders se nahi."), H("Comparison → column or bar. Trend over time → line.", "Muqabla → column ya bar. Waqt ke saath trend → line."), H("Leave out the Grand Total row when you select.", "Select karte waqt Grand Total row chhor dein.")), check: (w) => avg([
        checkChartOf(w, { types: ["column", "bar"], labels: biz.branches, expect: (x, l) => group(x, "branch", "rev").get(l) ?? 0, what: H("No chart compares revenue across all branches yet.", "Abhi koi chart tamam branches ki revenue compare nahi karta."), wrongType: H("Use a column or bar chart to compare branches.", "Branches compare karne ke liye column ya bar chart.") }),
        checkChartOf(w, { types: ["line"], labels: [...byMonth(w).keys()], expect: (x, l) => byMonth(x).get(l) ?? 0, what: H("No chart shows revenue for every month yet. Summarise revenue by month first.", "Abhi koi chart har mahine ki revenue nahi dikhata. Pehle mahine ke hisaab se revenue ka summary banayein."), wrongType: H("A trend over months reads best as a line chart.", "Mahinon ka trend line chart mein sab se acha parha jata hai.") }),
      ]) },
      { id: "s9", title: H("9. Dashboard", "9. Dashboard"), text: H("Fill Dashboard B4:B9 with live formulas (names in B8 and B9 can be typed or looked up).", "Dashboard B4:B9 ko live formulas se bharein (B8 aur B9 ke naam type ya lookup kar sakte hain)."), cells: ["Dashboard!B4:B9"], points: 4, criterion: "dashboard", hints: T3(H("Totals: SUM of Orders columns I and L.", "Totals: Orders ke columns I aur L ka SUM."), H("Margin = Profit ÷ Revenue. Orders = COUNTA of Order IDs.", "Margin = Profit ÷ Revenue. Orders = Order IDs ka COUNTA."), H("Best branch and product: by Profit, from your summaries.", "Behtareen branch aur product: Profit se, apne summaries se.")), check: (w) => {
        const rev = (x: Workbook) => sum(facts(x).map((f) => f.rev));
        const pro = (x: Workbook) => sum(facts(x).map((f) => f.profit));
        const S = src(w);
        const parts: TaskResult[] = [
          checkFormula(w, { sheet: "Dashboard", cell: "B4", anyOf: [["SUM", "SUMPRODUCT"]], sources: S, expect: rev }),
          checkFormula(w, { sheet: "Dashboard", cell: "B5", anyOf: [["SUM", "SUMPRODUCT"]], sources: S, expect: pro }),
          checkFormula(w, { sheet: "Dashboard", cell: "B6", sources: S, tol: 0.0005, expect: (x) => pro(x) / rev(x) }),
          checkFormula(w, { sheet: "Dashboard", cell: "B7", anyOf: [["COUNTA", "COUNT", "ROWS", "COUNTIF"]], sources: [], expect: (x) => facts(x).length }),
          close(cellValue(w, "Dashboard", "B8"), top(group(w, "branch", "profit"))) ? pass() : fail("wrong_value", H("B8: check the most profitable branch (by profit, not revenue).", "B8: sab se munafa bakhsh branch check karein (profit se, revenue se nahi).")),
          close(cellValue(w, "Dashboard", "B9"), top(group(w, "product", "profit"))) ? pass() : fail("wrong_value", H("B9: check the most profitable product.", "B9: sab se munafa bakhsh product check karein.")),
        ];
        return avg(parts);
      } },
    ];
    return {
      wb,
      business: biz.name,
      brief: H(`You're the analyst for ${biz.name} (${biz.city}). The owner wants a 2026 review: clean the order log, calculate revenue, cost and profit, summarise by branch and product, chart it, fill the dashboard, and recommend what to do in 2027. The data has duplicates, inconsistent names, negative quantities and impossible dates. Product costs are on the Products sheet.`, `Aap ${biz.name} (${biz.city}) ke analyst hain. Owner ko 2026 ka review chahiye: order log saaf karein, revenue, cost aur profit nikalein, branch aur product ke hisaab se khulasa, chart, dashboard bharein, aur 2027 ke liye tajweez dein. Data mein duplicates, mukhtalif naam, manfi quantities aur namumkin dates hain. Product costs Products sheet par hain.`),
      tasks,
      insight: { prompt: H("10. Insights: 4 to 6 sentences for the owner. What drove profit, what's weak, and two actions for 2027. Use your numbers.", "10. Insights: owner ke liye 4 se 6 jumlay. Profit kis se aaya, kya kamzor hai, aur 2027 ke liye do iqdamaat. Apne numbers use karein."), mustMention: [], mentionsFrom: (w) => [top(group(w, "branch", "profit"))], minWords: 60, maxWords: 220, points: 6 },
    };
  },
};

