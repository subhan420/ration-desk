# Plan: Stock

- Spec: specs/02-stock/spec.md

## 1. Approach
Extend each desk's existing private state with the five-item stock record and preserve it when desk data is serialized and restored. Validate item names and positive whole quantities before mutation. Show current quantities, units, the two client-defined package guides, and low-stock warnings in the stock screen. Keep R14 pending until its threshold and equality rule are confirmed.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements stock initialization, validation, accumulation, and low-stock behavior after R14 is clarified; preserves family data. |
| `app/stock/page.tsx` | New | Stock entry form, inventory table, package guide, and warning list. |
| `app/page.tsx` | Changed | Adds navigation between Families and Stock and carries browser-saved desk data across pages. |
| `tests/02-stock.test.ts` | New | Rule-labeled tests for R11-R15 and saved desk state. |
| `app/globals.css` | Changed | Shared navigation and stock screen styles. |

## 3. Data
The serialized desk data extends the existing family data with stock quantities. Stock is represented for every item from the beginning.

```json
{
  "families": [],
  "stock": { "flour": 0, "rice": 0, "sugar": 0, "oil": 0, "daal": 0 }
}
```

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `addStock` | Item name and quantity | Success or clear failure | R11, R12, R15 |
| `getStock` | None | Quantity for every item | R11, R15 |
| `getLowStockItems` | None | Items below the confirmed client threshold | R14 |
| `createRationDesk` | Optional saved data | Desk instance with restored families and stock | R11, R15 |

## 5. Screens
- Add stock form with one of the five items and a positive whole quantity.
- Inventory table shows every item, its unit, and current amount.
- Package guide shows Small and Large contents and their family-size ranges.
- Warning area names low-stock items; threshold behavior is not finalized until the client answers R14.
- Navigation links connect Families and Stock.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| Initialization and unknown item refusal | R11-a, R11-b | `tests/02-stock.test.ts` |
| Positive additions and invalid quantities | R12-a, R12-b | `tests/02-stock.test.ts` |
| Package guide boundary/contents check | R13-a, R13-b | UI check (package data is displayed by the page) |
| Threshold and exact-level warning tests | R14-a | `tests/02-stock.test.ts`, after client answer |
| Nonnegative and restored stock | R15-a | `tests/02-stock.test.ts` |

## 7. Risks
- R14 is intentionally unresolved; implementing an arbitrary threshold would contradict the assignment's instruction to ask the client.
- Updating serialization must preserve existing family records and must not create shared mutable state between desk instances.
