# Excel Analytics Lab

Route `/excel-lab` (own full-width workspace). Linked from the home page and the Excel for Work
course ("Practice in Excel Lab" tab). Staging only until approved.

## Parts
- **Engine** `src/lib/excel/engine.ts`: tokenizer and parser to a syntax tree, Excel semantics,
  about 80 functions, cross-sheet references, `#CIRC!`. No `eval`. Runs in browser and server.
- **Tools** `src/lib/excel/tools.ts`: sort, filter, remove duplicates, conditional formatting,
  PivotTable summary (writes live SUMIFS/COUNTIFS formulas; labelled as an educational
  equivalent), chart data, CSV.
- **Datasets** `src/lib/excel/datasets.ts`: seeded, fictional businesses (Lahore clothing,
  Karachi supermarket, Islamabad café, online cosmetics, electronics, restaurant chain, textile
  exporter) with injected duplicates, misspellings, inconsistent categories, impossible dates,
  blank and negative quantities, seasonality.
- **Exercises** `content/excel-lab/`: B1–B5, I1–I5, A1–A3, Challenges A–E, Capstone.
  `make(seed)` builds the workbook, brief and tasks. Seed = hash(user, exercise, dataset number).
- **Checks** `src/lib/excel/checks.ts`: a formula task needs a formula, the taught function and
  the right value; then source numbers are changed and everything recalculated, so typed answers
  and wrong references fail. Cleaning tasks compare against the answer key by Order ID.
- **Server** `POST /api/excel/submit` re-grades from the learner's seed, stores the attempt
  (`practice_attempts`) and pays XP once (`practice_xp`). `POST /api/excel/mentor` calls the
  n8n *Excel Mentor (STAGING)* workflow (env `N8N_EXCEL_MENTOR_URL`), guarded by the tutor quota.

## Not supported (shown honestly)
Real PivotTables, macros, Power Query, dynamic arrays (spill), charts inside downloaded .xlsx,
column resizing by drag. Autosave is per browser; attempts are stored on the server.
