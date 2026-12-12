# Spec: Stock

- Feature: 02 Stock
- Status: Checked

## 1. Goal
Volunteers need an accurate view of the five ration items, the amounts available, and the package contents used during distribution. This helps the desk keep stock records and notice shortages in time.

## 2. User stories
- As a volunteer, I want to add received stock so that the desk's available quantities stay current.
- As a volunteer, I want to see item units, package sizes, and low-stock warnings so that I can prepare distribution.

## 3. Rules
- R11: Track flour, rice, sugar, oil, and daal. Flour, rice, sugar, and daal use kg; oil uses litres. Initial stock for each is zero.
- R12: A volunteer may add a positive whole-number quantity for a known stock item.
- R13: Families of 1-4 members get the Small package (flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg). Families of 5 or more get Large (20 kg, 10 kg, 4 kg, 4 litres, 4 kg).
- R14: For each item, compare current stock with the total amount received for that same item. Show a low-stock warning only when current stock is strictly less than 10% of that item's cumulative received amount; equality is not low.
- R15: Available stock must never be negative.

## 4. Acceptance criteria
- R11-a: Given a new desk, when stock is viewed, then flour, rice, sugar, oil, and daal are each present with quantity 0 and their correct unit.
- R11-b: Given an item outside the five-item list, when a stock addition is attempted, then it is refused and no tracked quantity changes.
- R12-a: Given a known item and a positive whole quantity, when stock is added, then exactly that amount is added to the item's existing quantity. R12-c: Given an accepted stock delivery, when it is recorded, then the cumulative received amount for that item increases by the delivered quantity.
- R12-b: Given quantity 0, a negative quantity, or a fractional quantity, when stock is added, then it is refused and all quantities remain unchanged.
- R13-a: Given a family of 1 or 4 members, when the package guide is viewed, then the Small package shows flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, and daal 2 kg.
- R13-b: Given a family of 5 or more members, when the package guide is viewed, then the Large package shows flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, and daal 4 kg.
- R14-a: Given an item with 10 units received and 1 unit currently available, when low-stock status is checked, then the item is not low because it is exactly 10% of the received total.
- R14-b: Given an item with 10 units received and 0 units currently available, when low-stock status is checked, then the item is named as low.
- R14-c: Given multiple item types with different received totals, when low-stock status is checked, then each item is compared to its own cumulative received amount.
- R15-a: Given a new desk or a refused stock addition, when stock is viewed, then no item has a negative quantity.

## 5. Edge cases
- Exactly quantity 1 is accepted; quantity 0, negative, fractional, and unknown-item additions are refused.
- Adding stock more than once accumulates quantities.
- The 10% threshold uses each item's cumulative accepted receipts; equality is not low.
- Package boundary sizes 4 and 5 select different packages.

## 6. Not included
- Ration distribution or reducing stock during distribution.
- Supplier records, stock purchase costs, or stock adjustment history.
- Monthly reports or database storage.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What does “total stock” mean for R14, and does equality trigger a warning? | The baseline is total received for that item; warn only when remaining stock is strictly below 10% of that amount. |

## 8. Change log
- v1 (2026-12-12): First version from R11-R15; R14 uses the client's confirmed per-item cumulative-receipt baseline and strict less-than comparison.
