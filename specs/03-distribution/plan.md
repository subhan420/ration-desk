# Plan: Distribution

- Spec: specs/03-distribution/spec.md

## 1. Approach
Extend each desk's private saved state with successful ration records and a persisted slip counter. Validate the family, monthly limit, and full package stock before mutating any state. On success, subtract all five package amounts atomically, record the ration date and slip, and return the package from the existing contract. Add a client page for CNIC/date entry and a clear handover summary. Finalize month semantics, refusal priority, and slip behavior from the client answers before writing dependent tests and implementation.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements distribution checks, package calculation, atomic stock deduction, slip assignment, and saved ration history. |
| `app/distribution/page.tsx` | New | CNIC/date distribution form and successful slip summary. |
| `app/page.tsx`, `app/stock/page.tsx` | Changed | Add navigation to Distribution and retain desk data across pages. |
| `tests/03-distribution.test.ts` | New | Rule-labeled tests for eligibility, registered family, package, monthly limit, stock, and slip behavior. |
| `app/globals.css` | Changed | Styles the distribution page, navigation, and slip summary. |

## 3. Data
Extend `getData()` output with successful ration records and the last assigned slip sequence. A ration record stores the family's CNIC, ISO date, slip number, and package quantities; refused attempts are never recorded.

```json
{
  "rations": [
    { "cnic": "42101-1234567-1", "date": "2026-12-14", "slip": "(client format pending)", "package": { "flour": 10, "rice": 5, "sugar": 2, "oil": 2, "daal": 2 } }
  ],
  "lastSlipNumber": 1
}
```

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `distribute` | CNIC and date string | Success with slip and package, or clear failure | R16-R21 |
| `getStock` | None | Current amount for every item | R19-R20 |
| `getLowStockItems` | None | Current warning items | R14, updated after distribution |
| `getData` / `createRationDesk` | Saved desk state | Serialized/restored ration history and slip sequence | R18, R21 |

## 5. Screens
- Distribution page has a CNIC field, date field defaulted to today, and a Give ration button.
- Success displays slip number, family name, masked CNIC, area, date, package size, and quantities of all five items.
- Refusal displays the confirmed highest-priority reason and leaves stock unchanged.
- Navigation connects Families, Stock, and Distribution.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| Eligibility and unknown-family refusal | R16-a/b/c, R17-a | `tests/03-distribution.test.ts` |
| Monthly restriction and boundary | R18-a | `tests/03-distribution.test.ts`, after client answer |
| Small/Large package and exact-stock success | R19-a/b/c | `tests/03-distribution.test.ts` |
| One-item-short atomic refusal and exact stock deduction | R19-d, R20-a | `tests/03-distribution.test.ts` |
| Slip sequence, format, refusal, and restore | R21-a | `tests/03-distribution.test.ts`, after client answer |

## 7. Risks
- The client answers affect business behavior and hidden-test expectations; do not substitute guessed defaults.
- All five stock checks must pass before any stock, ration-history, or slip state is mutated.
- Saved state must retain existing family, stock, and cumulative-receipt data from earlier features.
