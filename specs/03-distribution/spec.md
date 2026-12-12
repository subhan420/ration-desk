# Spec: Distribution

- Feature: 03 Distribution Day
- Status: Draft (client answers pending)

## 1. Goal
Volunteers need to give the correct monthly ration to eligible families, prevent repeat collections, and keep stock and slip records accurate. The desk should give a clear reason whenever a distribution is refused.

## 2. User stories
- As a volunteer, I want to find a family by CNIC and distribute its correct package so that ration goes to the right household.
- As a volunteer, I want the system to refuse invalid or unsafe distributions without changing stock so that records remain accurate.
- As a volunteer, I want a unique slip number and summary for each successful distribution so that the handover can be recorded.

## 3. Rules
- R16: Only families with status `eligible` may receive ration. `review` and `not_eligible` families are refused with a clear reason.
- R17: A CNIC not in the family register is refused.
- R18: A family may receive ration only once in the applicable month. The client has not yet confirmed whether “month” means calendar month or a rolling period.
- R19: Use the Small package for 1-4 members and Large for 5 or more. If any package item is unavailable in the required quantity, refuse and change nothing.
- R20: On a successful distribution, subtract each package quantity from stock.
- R21: Every successful ration has a slip number. Format and whether a refused attempt advances the sequence need client confirmation.

## 4. Acceptance criteria
- R16-a: Given an eligible registered family and enough stock, when distribution is requested, then it succeeds. R16-b: Given a `review` family, when distribution is requested, then it is refused with a clear eligibility reason and no data changes. R16-c: Given a `not_eligible` family, when distribution is requested, then it is refused with a clear eligibility reason and no data changes.
- R17-a: Given a CNIC that is not registered, when distribution is requested, then it is refused with a clear not-registered reason and no data changes.
- R18-a: Pending client answer: add criteria for the confirmed once-per-month rule, including December 31 followed by January 1.
- R19-a: Given a family of 4, when distribution succeeds, then its package is Small: flour 10, rice 5, sugar 2, oil 2, daal 2. R19-b: Given a family of 5, when distribution succeeds, then its package is Large: flour 20, rice 10, sugar 4, oil 4, daal 4. R19-c: Given stock exactly equal to the package, when distribution is requested, then it succeeds. R19-d: Given any one item below the required amount, when distribution is requested, then it is refused and all stock, ration records, and slip state remain unchanged.
- R20-a: Given a successful distribution, when stock is viewed afterward, then each item is reduced by exactly the package amount and no item is negative.
- R21-a: Pending client answer: define the slip format, numbering sequence, and behavior for refused attempts before finalizing slip tests.

## 5. Edge cases
- Calendar month boundary, if confirmed: December 31 then January 1.
- Duplicate request in the same month and a later allowed month.
- Stock exactly sufficient and one item short by one unit.
- A family failing multiple checks; refusal priority must match the client's answer.
- Refused attempts must not change inventory, ration records, or slip state.

## 6. Not included
- Physical printing, SMS/WhatsApp notifications, editing/deleting family records, reports, or authentication.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Does “once a month” mean one ration per calendar month or a rolling period? | Pending. |
| What exact slip-number format and sequence should be used? | Pending. |
| Does a refused attempt consume a slip number? | Pending. |
| If a request is both unregistered/ineligible/already served/short on stock, which refusal reason takes priority? | Pending. |

## 8. Change log
- v1 (2026-12-12): First version from R16-R21; client questions recorded before behavior is finalized.
