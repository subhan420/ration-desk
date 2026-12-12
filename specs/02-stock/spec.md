# Spec: Stock

- Feature: 02 Stock
- Status: Draft (R14 client answer pending)

## 1. Goal
Volunteers need an accurate view of the five ration items, the amounts available, and the package contents used during distribution. This helps the desk keep stock records and notice shortages in time.

## 2. User stories
- As a volunteer, I want to add received stock so that the desk's available quantities stay current.
- As a volunteer, I want to see item units, package sizes, and low-stock warnings so that I can prepare distribution.

## 3. Rules
- R11: Track flour, rice, sugar, oil, and daal. Flour, rice, sugar, and daal use kg; oil uses litres. Initial stock for each is zero.
- R12: A volunteer may add a positive whole-number quantity for a known stock item.
- R13: Families of 1-4 members get the Small package (flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg). Families of 5 or more get Large (20 kg, 10 kg, 4 kg, 4 litres, 4 kg).
- R14: Show a warning for items whose stock is running low. The client has not yet supplied a numeric low-stock threshold or confirmed whether equality triggers the warning.
- R15: Available stock must never be negative.

## 4. Acceptance criteria
- R11-a: Given a new desk, when stock is viewed, then flour, rice, sugar, oil, and daal are each present with quantity 0 and their correct unit.
- R11-b: Given an item outside the five-item list, when a stock addition is attempted, then it is refused and no tracked quantity changes.
- R12-a: Given a known item and a positive whole quantity, when stock is added, then exactly that amount is added to the item's existing quantity.
- R12-b: Given quantity 0, a negative quantity, or a fractional quantity, when stock is added, then it is refused and all quantities remain unchanged.
- R13-a: Given a family of 1 or 4 members, when the package guide is viewed, then the Small package shows flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, and daal 2 kg.
- R13-b: Given a family of 5 or more members, when the package guide is viewed, then the Large package shows flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, and daal 4 kg.
- R14-a: Pending client answer. Add criteria for the confirmed threshold and equality behavior before writing the low-stock tests or implementation.
- R15-a: Given a new desk or a refused stock addition, when stock is viewed, then no item has a negative quantity.

## 5. Edge cases
- Exactly quantity 1 is accepted; quantity 0, negative, fractional, and unknown-item additions are refused.
- Adding stock more than once accumulates quantities.
- Low-stock behavior at the threshold cannot be specified until the client answers R14.
- Package boundary sizes 4 and 5 select different packages.

## 6. Not included
- Ration distribution or reducing stock during distribution.
- Supplier records, stock purchase costs, or stock adjustment history.
- Monthly reports or database storage.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What numeric amount makes each item “running low”? Is one threshold shared by all items or does each item have its own amount? Does stock exactly at the threshold trigger the warning? | Pending lead/client answer. |

## 8. Change log
- v1 (2026-12-12): First version from R11-R15; R14 threshold recorded as pending.
