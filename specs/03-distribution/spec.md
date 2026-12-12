# Spec: Distribution

- Feature: 03 Distribution Day
- Status: Checked

## 1. Goal
Volunteers need to give the correct monthly ration to eligible families, prevent repeat collections, and keep stock and slip records accurate. The desk should give a clear reason whenever a distribution is refused.

## 2. User stories
- As a volunteer, I want to find a family by CNIC and distribute its correct package so that ration goes to the right household.
- As a volunteer, I want the system to refuse invalid or unsafe distributions without changing stock so that records remain accurate.
- As a volunteer, I want a unique slip number and summary for each successful distribution so that the handover can be recorded.

## 3. Rules
- R16: Only families with status `eligible` may receive ration. `review` and `not_eligible` families are refused with a clear reason. If multiple checks fail, prioritize: unregistered, not eligible, already served within the limit, then insufficient stock.
- R17: A CNIC not in the family register is refused.
- R18: A family must wait 30 full days after a distribution. A new distribution is allowed on the 31st calendar day or later; requests before then are refused.
- R19: Use the Small package for 1-4 members and Large for 5 or more. If any package item is unavailable in the required quantity, refuse and change nothing.
- R20: On a successful distribution, subtract each package quantity from stock.
- R21: Every successful ration has a slip number in date-plus-sequence format, `RD-YYYYMM-NNNN`. The NNNN sequence continues across the desk, including month changes. Refused attempts do not consume a number.

## 4. Acceptance criteria
- R16-a: Given an eligible registered family and enough stock, when distribution is requested, then it succeeds. R16-b: Given a `review` family, when distribution is requested, then it is refused with a clear eligibility reason and no data changes. R16-c: Given a `not_eligible` family, when distribution is requested, then it is refused with a clear eligibility reason and no data changes.
- R17-a: Given a CNIC that is not registered, when distribution is requested, then it is refused with a clear not-registered reason and no data changes.
- R18-a: Given a family served on 2026-12-01, when it requests ration on 2026-12-31 (30 days later), then it is refused without changing data. R18-b: Given a family served on 2026-12-01, when it requests ration on 2027-01-01 (31 days later), then it is allowed if other checks pass.
- R19-a: Given a family of 4, when distribution succeeds, then its package is Small: flour 10, rice 5, sugar 2, oil 2, daal 2. R19-b: Given a family of 5, when distribution succeeds, then its package is Large: flour 20, rice 10, sugar 4, oil 4, daal 4. R19-c: Given stock exactly equal to the package, when distribution is requested, then it succeeds. R19-d: Given any one item below the required amount, when distribution is requested, then it is refused and all stock, ration records, and slip state remain unchanged.
- R20-a: Given a successful distribution, when stock is viewed afterward, then each item is reduced by exactly the package amount and no item is negative.
- R21-a: Given successful distributions on different dates, when each slip is returned, then each uses `RD-YYYYMM-NNNN` and the numeric sequence continues across the desk. R21-b: Given a refused request, when the result is returned, then the next successful slip number remains unconsumed.

## 5. Edge cases
- The 30th day after the prior distribution is refused; the 31st day is eligible.
- Duplicate request inside the rolling window and a later allowed date.
- Stock exactly sufficient and one item short by one unit.
- A family failing multiple checks; refusal priority must match the client's answer.
- Refused attempts must not change inventory, ration records, or slip state.

## 6. Not included
- Physical printing, SMS/WhatsApp notifications, editing/deleting family records, reports, or authentication.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Does “once a month” mean one ration per calendar month or a rolling period? | Wait 30 full days; next distribution is allowed on the 31st day. |
| What exact slip-number format and sequence should be used? | `RD-YYYYMM-NNNN`; suffix continues across the desk across month changes. |
| Does a refused attempt consume a slip number? | No. |
| If a request is both unregistered/ineligible/already served/short on stock, which refusal reason takes priority? | Unregistered, not eligible, already served within 30 days, insufficient stock. |

## 8. Change log
- v1 (2026-12-12): First version from R16-R21; client answers incorporated.
