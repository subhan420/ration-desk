# Plan: Monthly Report

- Spec: specs/04-monthly-report/spec.md

## 1. Approach
Use the desk's saved distribution records as the source of truth for the selected `YYYY-MM` report. Build totals by filtering successful ration records for that month, resolve each served family's registered area, sum the package quantities, and find currently eligible families whose CNIC is absent from the selected month's served set. Add a report page with month selection, readable totals, and a CSV download generated in the browser.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements `getMonthlyReport(month)` using saved families and ration history. |
| `app/report/page.tsx` | New | Loads persisted desk data, presents a selected month's report, masks CNICs, and downloads CSV. |
| `app/page.tsx`, `app/stock/page.tsx`, `app/distribution/page.tsx` | Changed | Adds navigation to the report page. |
| `app/globals.css` | Changed | Styles report summary, tables, and download action. |
| `tests/04-monthly-report.test.ts` | New | Rule-labeled coverage for R22-R26. |

## 3. Data
The report reuses existing `families` and `rations` state. A ration record already contains the distribution date, CNIC, and package quantities; area is resolved from the registered family. `MonthlyReport` returns a distribution count, a complete `Record<Area, number>`, a complete `Record<Item, number>`, and the ordered CNICs of currently eligible families not served in the selected month.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `getMonthlyReport` | Month in `YYYY-MM` form | `MonthlyReport` with zero-filled area/item records and eligible unserved CNICs | R22-R25 |

## 5. Screens
- Report page includes a month selector defaulted to the current local month and a download button.
- Show total distributions, every area count, every item used, and currently eligible families not served.
- Display masked CNICs for listed families.
- CSV includes labeled sections/rows for the distribution total, all areas, all item quantities, and eligible unserved families, with masked CNICs.
- Navigation connects Families, Stock, Distribution, and Monthly Report.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| Month filter and successful distribution count | R22-a | `tests/04-monthly-report.test.ts` |
| Every area is included, including zeroes | R23-a | `tests/04-monthly-report.test.ts` |
| Per-item quantities are summed and zero-filled | R24-a | `tests/04-monthly-report.test.ts` |
| Currently eligible unserved family selection | R25-a/b | `tests/04-monthly-report.test.ts` |
| Empty-month totals and unserved list | R22-a, R23-a, R24-a, R25-a | `tests/04-monthly-report.test.ts` |
| CSV contents and CNIC masking | R26-a | `tests/04-monthly-report.test.ts` |

## 7. Risks
- Reports must filter by the distribution date, not registration date or browser date.
- A missing family record should not cause the report page to reveal unmasked identifiers; use safe fallbacks when rendering historical records.
- Build the CSV from the same report state shown on screen to prevent the download and page from disagreeing.
