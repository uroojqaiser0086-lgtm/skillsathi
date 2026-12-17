// Advanced level (Apply): PivotTable-style summaries, profit and trend analysis, KPI dashboards
// and written recommendations.
import type { Exercise } from "@/lib/excel/exercise";
import { checkColumn, checkFormula, fail, pass, sum, cellValue, close } from "@/lib/excel/checks";
import { makeSheet } from "@/lib/excel/tools";
import { MONTH_NAMES, seasonal, seedRand, transactions, type Business } from "@/lib/excel/datasets";
import type { Workbook } from "@/lib/excel/engine";
import { H, PCT, PKR, answerBlock, checkChart, checkChartOf, checkSummary, chooseBiz, rawColumn, tableRows, txnSheet, wbOf } from "./kit";

/** Orders with revenue, cost and profit, computed from the raw qty, price and unit cost columns. */
export function orderFacts(w: Workbook, sheet = "Orders") {
  return tableRows(w, sheet, 10).map((t) => {
    const qty = Number(t.v[6]) || 0;
    const rev = qty * (Number(t.v[7]) || 0);
    const cost = qty * (Number(t.v[9]) || 0);
    return { branch: String(t.v[2]), cat: String(t.v[5]), date: t.v[1], qty, rev, cost, profit: rev - cost };
  });
}
export const by = <K extends "branch" | "cat">(rows: ReturnType<typeof orderFacts>, k: K, v: "rev" | "profit" | "cost") => {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r[k], (m.get(r[k]) ?? 0) + r[v]);
  return m;
};
export const topOf = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

export function profitTxns(seed: number, biz: Business, n: number) {
  const set = transactions(seed, biz, n, { months: [7, 8, 9, 10, 11, 12] });
  const sh = txnSheet("Orders", set.clean, { revenue: true, cost: biz });
  return { set, sh, N: set.clean.length + 1 };
}

export const A1: Exercise = {
  id: "xl-a1-pivot",
  code: "A1",
  level: "advanced",
  kind: "lesson",
  title: H("PivotTable summaries", "PivotTable summaries"),
  summary: H("Summarise six months of a business's orders by branch and category, and find the most profitable branch.", "Ek business ke chhe mahine ke orders ka branch aur category ke hisaab se khulasa karein, aur sab se munafa bakhsh branch dhoondein."),
  minutes: 20,
  objectives: [H("Group and total data with a PivotTable summary", "PivotTable summary se data group aur total karein"), H("Read a summary to answer a business question", "Summary parh kar business sawal ka jawab dein")],
  skills: ["PivotTable", "grouping", "SUMIFS"],
  prereq: ["xl-i3-lookup"],
  xp: 60,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["restaurant", "clothing", "electronics"]);
    const { set, sh, N } = profitTxns(seed, biz, 60);
    answerBlock(sh, "N", 2, ["Most profitable branch"]);
    const src = [{ sheet: "Orders", range: `G2:H${N}` }, { sheet: "Orders", range: `J2:J${N}` }];
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name}'s owner wants to know which branches and categories bring in the money. Use the PivotTable summary button in the toolbar above the grid (or SUMIFS on a new sheet). SkillSathi's PivotTable summary writes live SUMIFS formulas, so you can see exactly how it's calculated.`, `${biz.name} ke owner jaan'na chahte hain ke paisa kaun si branches aur categories laati hain. Toolbar ka 'PivotTable summary' button use karein (ya nayi sheet par SUMIFS). SkillSathi ka PivotTable summary live SUMIFS formulas likhta hai, taake aap dekh saken ke hisaab kaise hua.`),
      tasks: [
        { id: "branch", title: H("Revenue by branch", "Branch ke hisaab se revenue"), text: H("Make a summary with one row per Branch and the Sum of Revenue.", "Har Branch ki ek row aur Sum of Revenue wala summary banayein."), points: 3, hints: [H("Click inside the orders table, then press PivotTable summary in the toolbar.", "Orders table mein click karein, phir toolbar mein 'PivotTable summary' dabayein."), H("Rows: Branch. Values: Revenue, Sum. Leave Columns empty.", "Rows: Branch. Values: Revenue, Sum. Columns khaali chhor dein."), H("Or on a new sheet: list the branches, then =SUMIFS(Orders!$I$2:$I$61,Orders!$C$2:$C$61,A2).", "Ya nayi sheet par: branches likhein, phir =SUMIFS(Orders!$I$2:$I$61,Orders!$C$2:$C$61,A2).")], check: (w) => checkSummary(w, { exclude: "Orders", labels: biz.branches, sources: src, what: H("Rows should be branches, values the sum of Revenue.", "Rows branches hon, values Revenue ka sum."), expect: (x, l) => by(orderFacts(x), "branch", "rev").get(l) ?? 0 }) },
        { id: "cat", title: H("Profit by category", "Category ke hisaab se profit"), text: H("Make a second summary with one row per Category and the Sum of Profit.", "Doosra summary banayein: har Category ki row aur Sum of Profit."), points: 3, hints: [H("Insert another PivotTable summary on a new sheet.", "Nayi sheet par ek aur PivotTable summary lagayein."), H("Rows: Category. Values: Profit, Sum.", "Rows: Category. Values: Profit, Sum."), H("Profit is column L in Orders.", "Profit Orders mein column L hai.")], check: (w) => checkSummary(w, { exclude: "Orders", labels: set.categories, sources: src, what: H("Rows should be categories, values the sum of Profit.", "Rows categories hon, values Profit ka sum."), expect: (x, l) => by(orderFacts(x), "cat", "profit").get(l) ?? 0 }) },
        { id: "top", title: H("Most profitable branch", "Sab se munafa bakhsh branch"), text: H("Which branch makes the most profit? Write its name in O2. (Revenue and profit don't always point to the same branch.)", "Kaun si branch sab se zyada profit kamati hai? Us ka naam O2 mein likhein. (Revenue aur profit hamesha ek hi branch nahi batate.)"), cells: ["Orders!O2"], points: 2, hints: [H("You need profit by branch, which isn't in your first summary.", "Aap ko branch ka profit chahiye, jo pehle summary mein nahi."), H("Add a summary with Rows: Branch, Values: Profit.", "Ek summary banayein: Rows Branch, Values Profit."), H("Pick the branch with the largest total.", "Sab se bare total wali branch chunein.")], check: (w) => { const want = topOf(by(orderFacts(w), "branch", "profit")); const v = cellValue(w, "Orders", "O2"); return typeof v === "string" && close(v, want) ? pass(H(`Yes: ${want}.`, `Ji: ${want}.`)) : fail("wrong_value", H("Not quite. Compare profit, not revenue, across branches.", "Bilkul nahi. Branches ka profit compare karein, revenue nahi.")); } },
      ],
    };
  },
};

export const A2: Exercise = {
  id: "xl-a2-profit",
  code: "A2",
  level: "advanced",
  kind: "lesson",
  title: H("Profit, margins and trends", "Profit, margins aur trends"),
  summary: H("Analyse a year of revenue and costs: profit, margin, month-on-month growth, the best month and the warning signs.", "Saal bhar ki revenue aur costs ka tajziya: profit, margin, mahana growth, behtareen mahina aur khatre ki nishaniyan."),
  minutes: 25,
  objectives: [H("Calculate profit, margin and growth", "Profit, margin aur growth nikalein"), H("Find the month behind the biggest number", "Sab se bare number wala mahina dhoondein"), H("Highlight warning signs and chart the trend", "Khatre ki nishaniyan highlight karein aur trend ka chart banayein")],
  skills: ["profit", "margin", "growth", "XLOOKUP", "MAX", "conditional formatting", "line chart"],
  prereq: ["xl-a1-pivot"],
  xp: 60,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["clothing", "cafe", "restaurant", "cosmetics"]);
    const r = seedRand(seed, "a2");
    const base = biz.id === "cafe" ? 1_800_000 : 4_500_000;
    const rows = MONTH_NAMES.map((m, i) => {
      const rev = seasonal(r, base, i, biz.id);
      return [m, rev, Math.round((rev * (0.58 + r() * 0.2)) / 100) * 100];
    });
    const sh = makeSheet("Monthly", [["Month", "Revenue", "Cost", "Profit", "Margin", "Growth"], ...rows], { fmt: { 1: PKR, 2: PKR } });
    for (let i = 2; i <= 13; i++) {
      sh.cells[`D${i}`] = { input: "", fmt: { num: "pkr", fill: "#fff7d6" } };
      sh.cells[`E${i}`] = { input: "", fmt: { ...PCT, fill: "#fff7d6" } };
      if (i > 2) sh.cells[`F${i}`] = { input: "", fmt: { ...PCT, fill: "#fff7d6" } };
    }
    sh.widths = { 0: 70, 1: 120, 2: 120, 3: 120, 4: 80, 5: 80 };
    answerBlock(sh, "H", 2, ["Best month (profit)", "Average margin", "Months revenue fell"], [undefined, PCT]);
    const src = [{ sheet: "Monthly", range: "B2:C13" }];
    const rev = (w: Workbook, i: number) => Number(rawColumn(w, "Monthly", `B${i}`)[0]);
    const cost = (w: Workbook, i: number) => Number(rawColumn(w, "Monthly", `C${i}`)[0]);
    const R = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    return {
      wb: wbOf(sh),
      business: biz.name,
      brief: H(`${biz.name} is preparing for its annual review. The finance lead needs profit, margin and growth for every month, plus the best month and how often revenue dropped.`, `${biz.name} saalana review ki tayari kar raha hai. Finance lead ko har mahine ka profit, margin aur growth chahiye, saath behtareen mahina aur revenue kitni baar gira.`),
      tasks: [
        { id: "profit", title: H("Profit", "Profit"), text: H("D2:D13: Revenue minus Cost.", "D2:D13: Revenue minus Cost."), cells: ["Monthly!D2:D13"], points: 1, hints: [H("=B2-C2", "=B2-C2"), H("Fill down to row 13.", "Row 13 tak fill karein."), H("Profit = what came in minus what went out.", "Profit = jo aaya minus jo gaya.")], check: (w) => checkColumn(w, { sheet: "Monthly", col: "D", r1: 2, r2: 13, sources: src, expectRow: (x, _c, i) => rev(x, i) - cost(x, i) }) },
        { id: "margin", title: H("Margin", "Margin"), text: H("E2:E13: Profit as a percentage of Revenue.", "E2:E13: Revenue ke muqablay mein Profit ka percentage."), cells: ["Monthly!E2:E13"], points: 2, hints: [H("Margin = Profit ÷ Revenue.", "Margin = Profit ÷ Revenue."), H("=D2/B2, already formatted as %.", "=D2/B2, pehle se % format mein."), H("A 30% margin means Rs 30 profit on every Rs 100 sold.", "30% margin ka matlab har Rs 100 ki sale par Rs 30 profit.")], check: (w) => checkColumn(w, { sheet: "Monthly", col: "E", r1: 2, r2: 13, sources: src, tol: 0.0005, inputsRow: (i) => [{ cell: `D${i}`, value: (x) => rev(x, i) - cost(x, i) }], expectRow: (x, _c, i) => (rev(x, i) - cost(x, i)) / rev(x, i) }) },
        { id: "growth", title: H("Month-on-month growth", "Mahana growth"), text: H("F3:F13: how much revenue changed from the previous month, as a %.", "F3:F13: pichhle mahine se revenue kitni badli, % mein."), cells: ["Monthly!F3:F13"], points: 2, hints: [H("Growth = (this month − last month) ÷ last month.", "Growth = (is mahine − pichhla mahina) ÷ pichhla mahina."), H("Start in F3, because January has no previous month here.", "F3 se shuru karein, kyun ke yahan January ka pichhla mahina nahi."), H("=(B3-B2)/B2", "=(B3-B2)/B2")], check: (w) => checkColumn(w, { sheet: "Monthly", col: "F", r1: 3, r2: 13, sources: src, tol: 0.0005, expectRow: (x, _c, i) => (rev(x, i) - rev(x, i - 1)) / rev(x, i - 1) }) },
        { id: "best", title: H("Best month", "Behtareen mahina"), text: H("In I2, return the name of the month with the highest profit, using MAX with a lookup.", "I2 mein MAX aur lookup se sab se zyada profit wale mahine ka naam laayein."), cells: ["Monthly!I2"], points: 3, hints: [H("MAX(D2:D13) gives the biggest profit, but you need the month's name.", "MAX(D2:D13) sab se bara profit deta hai, magar aap ko mahine ka naam chahiye."), H("Look up that MAX value in the Profit column and return the Month column.", "Woh MAX value Profit column mein dhoondein aur Month column wapas karein."), H("=XLOOKUP(MAX(D2:D13),D2:D13,A2:A13) or =INDEX(A2:A13,MATCH(MAX(D2:D13),D2:D13,0))", "=XLOOKUP(MAX(D2:D13),D2:D13,A2:A13) ya =INDEX(A2:A13,MATCH(MAX(D2:D13),D2:D13,0))")], check: (w) => checkFormula(w, { sheet: "Monthly", cell: "I2", fns: ["MAX"], anyOf: [["XLOOKUP", "INDEX", "VLOOKUP", "LOOKUP"]], sources: src, expect: (x) => { let b = 2; for (const i of R) if (rev(x, i) - cost(x, i) > rev(x, b) - cost(x, b)) b = i; return MONTH_NAMES[b - 2]; } }) },
        { id: "avg", title: H("Average margin", "Average margin"), text: H("In I3, the average of the monthly margins.", "I3 mein mahana margins ka average."), cells: ["Monthly!I3"], points: 1, hints: [H("AVERAGE of E2:E13.", "E2:E13 ka AVERAGE."), H("=AVERAGE(E2:E13)", "=AVERAGE(E2:E13)"), H("This is the simple average of the 12 margins.", "Yeh 12 margins ka seedha average hai.")], check: (w) => checkFormula(w, { sheet: "Monthly", cell: "I3", fns: ["AVERAGE"], sources: src, tol: 0.0005, expect: (x) => sum(R.map((i) => (rev(x, i) - cost(x, i)) / rev(x, i))) / 12 }) },
        { id: "falls", title: H("Months revenue fell", "Jin mahinon revenue giri"), text: H("In I4, count the months with negative growth.", "I4 mein manfi growth wale mahine ginein."), cells: ["Monthly!I4"], points: 1, hints: [H("COUNTIF with a condition.", "Shart ke saath COUNTIF."), H('The condition is "<0".', 'Shart "<0" hai.'), H('=COUNTIF(F3:F13,"<0")', '=COUNTIF(F3:F13,"<0")')], check: (w) => checkFormula(w, { sheet: "Monthly", cell: "I4", fns: ["COUNTIF"], sources: src, expect: (x) => R.slice(1).filter((i) => rev(x, i) < rev(x, i - 1)).length }) },
        { id: "cf", title: H("Highlight the drops", "Giraawat highlight karein"), text: H("Use conditional formatting to colour negative growth in F3:F13 red.", "Conditional formatting se F3:F13 mein manfi growth ko laal rang dein."), cells: ["Monthly!F3:F13"], points: 1, hints: [H("Select F3:F13, then Conditional formatting.", "F3:F13 select karein, phir Conditional formatting."), H("Rule: 'Less than' 0.", "Rule: 'Less than' 0."), H("Pick a light red fill.", "Halka laal rang chunein.")], check: (w) => { const sh2 = w.sheets.find((s) => s.name === "Monthly")!; const ok = (sh2.cf ?? []).some((c) => c.type === "lt" && Number(c.a) === 0 && /F/i.test(c.range)); return ok ? pass(H("Drops are highlighted.", "Giraawat highlight ho gayi.")) : fail("format", H("Add a 'Less than 0' rule on the Growth column.", "Growth column par 'Less than 0' rule lagayein.")); } },
        { id: "chart", title: H("Revenue vs cost chart", "Revenue vs cost chart"), text: H("Chart Revenue and Cost over the year (A1:C13) so both lines are visible. Give it a title.", "Saal bhar ki Revenue aur Cost (A1:C13) ka chart banayein taake dono lines nazar aayen. Title dein."), cells: ["Monthly!A1:C13"], points: 2, hints: [H("Two series over time.", "Waqt ke saath do series."), H("Select A1:C13 so the months become labels.", "A1:C13 select karein taake mahine labels ban jayen."), H("A line chart, titled e.g. 'Revenue vs cost 2026'.", "Line chart, title jaise 'Revenue vs cost 2026'.")], check: (w) => checkChart(w, { types: ["line"], sourceSheet: "Monthly", mustInclude: "B2:C13", wrongTypeHelp: H("Two values over 12 months read best as a line chart.", "12 mahinon mein do values line chart mein sab se achi parhi jati hain.") }) },
      ],
    };
  },
};

export function dashboardInstance(seed: number, biz: Business, n: number) {
  const { set, sh, N } = profitTxns(seed, biz, n);
  const dash = makeSheet("Dashboard", [[`${biz.name}: July to December`], [], ["KPI", "Value"], ["Total Revenue"], ["Total Profit"], ["Profit Margin"], ["Number of Orders"], ["Average Order Value"], ["Best Branch (revenue)"], ["Best Category (profit)"]], { header: false, minCols: 14 });
  dash.cells.A1.fmt = { bold: true };
  dash.cells.A3.fmt = { bold: true, fill: "#e8f3ee" };
  dash.cells.B3 = { input: "Value", fmt: { bold: true, fill: "#e8f3ee" } };
  const fm = [PKR, PKR, PCT, undefined, PKR, undefined, undefined];
  for (let i = 4; i <= 10; i++) dash.cells[`B${i}`] = { input: "", fmt: { ...(fm[i - 4] ?? {}), fill: "#fff7d6" } };
  dash.widths = { 0: 200, 1: 150 };
  const src = [{ sheet: "Orders", range: `G2:H${N}` }, { sheet: "Orders", range: `J2:J${N}` }];
  const F = (w: Workbook) => orderFacts(w);
  const tot = (w: Workbook, k: "rev" | "profit") => sum(F(w).map((x) => x[k]));
  const tasks = [
    { id: "rev", title: H("Total Revenue", "Total Revenue"), text: H("Dashboard!B4: total revenue from the Orders sheet.", "Dashboard!B4: Orders sheet se total revenue."), cells: ["Dashboard!B4"], points: 1, hints: [H("SUM the Revenue column on the other sheet.", "Doosri sheet ka Revenue column SUM karein."), H(`Orders!I2:I${N}`, `Orders!I2:I${N}`), H(`=SUM(Orders!I2:I${N})`, `=SUM(Orders!I2:I${N})`)] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkFormula(w, { sheet: "Dashboard", cell: "B4", fns: ["SUM"], sources: src, expect: (x) => tot(x, "rev") }) },
    { id: "profit", title: H("Total Profit", "Total Profit"), text: H("Dashboard!B5: total profit.", "Dashboard!B5: total profit."), cells: ["Dashboard!B5"], points: 1, hints: [H("Profit is column L.", "Profit column L hai."), H("SUM it.", "Us ka SUM."), H(`=SUM(Orders!L2:L${N})`, `=SUM(Orders!L2:L${N})`)] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkFormula(w, { sheet: "Dashboard", cell: "B5", anyOf: [["SUM", "SUMPRODUCT"]], sources: src, expect: (x) => tot(x, "profit") }) },
    { id: "margin", title: H("Profit Margin", "Profit Margin"), text: H("Dashboard!B6: profit as a % of revenue, from the two cells above.", "Dashboard!B6: upar ke do cells se revenue ke muqablay profit ka %."), cells: ["Dashboard!B6"], points: 1, hints: [H("Profit ÷ Revenue.", "Profit ÷ Revenue."), H("Use B5 and B4.", "B5 aur B4 use karein."), H("=B5/B4", "=B5/B4")] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkFormula(w, { sheet: "Dashboard", cell: "B6", sources: src, tol: 0.0005, inputs: [{ cell: "B4", value: (x) => tot(x, "rev") }, { cell: "B5", value: (x) => tot(x, "profit") }], expect: (x) => tot(x, "profit") / tot(x, "rev") }) },
    { id: "orders", title: H("Number of Orders", "Orders ki tadaad"), text: H("Dashboard!B7: count the orders.", "Dashboard!B7: orders ginein."), cells: ["Dashboard!B7"], points: 1, hints: [H("Count the Order ID column.", "Order ID column ginein."), H("IDs are text, so COUNT won't work. Use COUNTA.", "IDs text hain, is liye COUNT nahi chalega. COUNTA use karein."), H(`=COUNTA(Orders!A2:A${N})`, `=COUNTA(Orders!A2:A${N})`)] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkFormula(w, { sheet: "Dashboard", cell: "B7", anyOf: [["COUNTA", "ROWS", "COUNT"]], sources: [], expect: (x) => F(x).length }) },
    { id: "aov", title: H("Average Order Value", "Average Order Value"), text: H("Dashboard!B8: revenue per order.", "Dashboard!B8: har order ki revenue."), cells: ["Dashboard!B8"], points: 1, hints: [H("Revenue ÷ number of orders.", "Revenue ÷ orders ki tadaad."), H("Both are already on this sheet.", "Dono isi sheet par hain."), H("=B4/B7", "=B4/B7")] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkFormula(w, { sheet: "Dashboard", cell: "B8", sources: src, tol: 0.5, inputs: [{ cell: "B4", value: (x) => tot(x, "rev") }, { cell: "B7", value: (x) => F(x).length }], expect: (x) => tot(x, "rev") / F(x).length }) },
    { id: "best", title: H("Best branch and category", "Behtareen branch aur category"), text: H("Dashboard!B9: the branch with the most revenue. B10: the category with the most profit. Build summaries first.", "Dashboard!B9: sab se zyada revenue wali branch. B10: sab se zyada profit wali category. Pehle summaries banayein."), cells: ["Dashboard!B9", "Dashboard!B10"], points: 2, hints: [H("Make two PivotTable summaries on a new sheet.", "Nayi sheet par do PivotTable summaries banayein."), H("Read the top value, or use XLOOKUP(MAX(...)) to pull the name automatically.", "Sab se upar wali value parhein, ya XLOOKUP(MAX(...)) se naam khud laayein."), H("Branch: by Revenue. Category: by Profit.", "Branch: Revenue se. Category: Profit se.")] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => {
      const b = topOf(by(F(w), "branch", "rev"));
      const c = topOf(by(F(w), "cat", "profit"));
      const okB = close(cellValue(w, "Dashboard", "B9"), b);
      const okC = close(cellValue(w, "Dashboard", "B10"), c);
      if (okB && okC) return pass(H(`${b} and ${c}.`, `${b} aur ${c}.`));
      return { ...fail("wrong_value", okB ? H("The branch is right. Check the category: it's by profit, not revenue.", "Branch sahi hai. Category check karein: profit se, revenue se nahi.") : H("Check the best branch: compare total revenue per branch.", "Behtareen branch check karein: har branch ki total revenue compare karein.")), score: okB || okC ? 0.5 : 0 };
    } },
    { id: "chart1", title: H("Branch chart", "Branch chart"), text: H("Add a chart comparing revenue by branch (from your summary, not the raw orders). Give it a title.", "Branch ke hisaab se revenue ka chart lagayein (apne summary se, raw orders se nahi). Title dein."), points: 2, hints: [H("Select the summary's branch labels and totals (not the Grand Total row).", "Summary ke branch labels aur totals select karein (Grand Total row nahi)."), H("Comparing groups → column or bar.", "Groups ka muqabla → column ya bar."), H("Then Insert chart and type a title.", "Phir Insert chart aur title likhein.")] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkChartOf(w, { types: ["column", "bar"], labels: biz.branches, expect: (x, l) => by(F(x), "branch", "rev").get(l) ?? 0, what: H("No chart shows revenue for every branch yet. Chart your branch summary (labels + totals).", "Abhi koi chart har branch ki revenue nahi dikhata. Apne branch summary ka chart banayein (labels + totals)."), wrongType: H("For comparing branches, use a column or bar chart.", "Branches ke muqablay ke liye column ya bar chart use karein.") }) },
    { id: "chart2", title: H("Category profit chart", "Category profit chart"), text: H("Add a chart of profit by category. Give it a title.", "Category ke hisaab se profit ka chart lagayein. Title dein."), points: 2, hints: [H("Summarise Profit by Category first.", "Pehle Category ke hisaab se Profit ka summary."), H("A pie works for share of the total if there are only a few categories; columns work too.", "Kam categories hon to kul mein hissa dikhane ke liye pie chal jata hai; columns bhi."), H("Don't include the Grand Total in the chart.", "Chart mein Grand Total shamil na karein.")] as [ReturnType<typeof H>, ReturnType<typeof H>, ReturnType<typeof H>], check: (w: Workbook) => checkChartOf(w, { types: ["pie", "column", "bar"], labels: set.categories, expect: (x, l) => by(F(x), "cat", "profit").get(l) ?? 0, what: H("No chart shows profit for every category yet.", "Abhi koi chart har category ka profit nahi dikhata."), wrongType: H("A line chart suggests time order. Use pie, column or bar for categories.", "Line chart waqt ki tarteeb dikhata hai. Categories ke liye pie, column ya bar use karein.") }) },
  ];
  return { set, wb: wbOf(dash, sh), N, tasks, bestBranch: (w: Workbook) => topOf(by(F(w), "branch", "rev")) };
}

export const A3: Exercise = {
  id: "xl-a3-dashboard",
  code: "A3",
  level: "advanced",
  kind: "lesson",
  title: H("KPI dashboard and recommendations", "KPI dashboard aur recommendations"),
  summary: H("Build a one-page dashboard with KPIs and two charts, then write a short recommendation for the owner.", "KPIs aur do charts ke saath ek safhay ka dashboard banayein, phir owner ke liye mukhtasar recommendation likhein."),
  minutes: 35,
  objectives: [H("Calculate the KPIs a manager reads first", "Woh KPIs nikalein jo manager sab se pehle parhta hai"), H("Choose the right chart for each question", "Har sawal ke liye sahi chart chunein"), H("Turn numbers into a recommendation", "Numbers ko recommendation mein badlein")],
  skills: ["KPIs", "dashboards", "charts", "insights"],
  prereq: ["xl-a2-profit"],
  xp: 80,
  passMark: 100,
  make(seed) {
    const biz = chooseBiz(seed, ["cosmetics", "electronics", "restaurant", "clothing"]);
    const d = dashboardInstance(seed, biz, 80);
    const best = d.bestBranch(d.wb);
    return {
      wb: d.wb,
      business: biz.name,
      brief: H(`${biz.name}'s owner has five minutes before a meeting. Build the Dashboard sheet from the Orders data, add two charts, and write 3 to 5 sentences on what she should do next.`, `${biz.name} ki owner ke paas meeting se pehle paanch minute hain. Orders data se Dashboard sheet banayein, do charts lagayein, aur 3 se 5 jumlay likhein ke unhein aage kya karna chahiye.`),
      tasks: d.tasks,
      insight: { prompt: H("What's going well, what isn't, and one clear recommendation. Use numbers from your dashboard.", "Kya acha chal raha hai, kya nahi, aur ek wazeh recommendation. Apne dashboard ke numbers use karein."), mustMention: [best], minWords: 40, maxWords: 160, points: 3 },
    };
  },
};

export const ADVANCED = [A1, A2, A3];
