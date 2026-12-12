# Spec: Families

- Feature: 01 Families
- Status: Draft (lead review pending)

## 1. Goal
Volunteers need one reliable register for families seeking monthly ration. The register validates information, assigns an eligibility status, and protects each family's CNIC on screen.

## 2. User stories
- As a volunteer, I want to register a family with valid details so that the desk can decide whether it may receive ration.
- As a volunteer, I want a clear reason when details are invalid so that I can correct them without creating a bad record.

## 3. Rules
- R1: A family must have a non-empty head-of-family name.
- R2: CNIC must match five digits, a dash, seven digits, a dash, and one digit.
- R3: Phone must be exactly 11 digits and start with `03`.
- R4: Area must be one of Naya Nazimabad, Orangi, Korangi, Lyari, or Malir.
- R5: Members must be a whole number from 1 through 20, inclusive.
- R6: Monthly family income must be a whole number of rupees and cannot be negative.
- R7: A CNIC already registered cannot be registered again.
- R8: Income per person up to Rs 8,000 is eligible; above Rs 8,000 through Rs 12,000 is review; above Rs 12,000 is not eligible. Compare the quotient without rounding.
- R9: Never display a full CNIC; display the five-digit prefix, seven asterisks, and final digit.
- R10: Invalid registration returns a clear error and makes no change to saved family data.

## 4. Acceptance criteria
- R1-a: Given a name containing non-whitespace characters and otherwise valid details, when registered, then the family is saved. R1-b: Given an empty or whitespace-only name, when registered, then registration fails and saves nothing.
- R2-a: Given CNIC `42101-1234567-1`, when registered, then it passes CNIC validation. R2-b: Given a CNIC with a missing digit, extra digit, misplaced dash, or whitespace, when registered, then it is refused.
- R3-a: Given phone `03001234567`, when registered, then it passes phone validation. R3-b: Given a 10-digit, 12-digit, or non-`03` phone, when registered, then it is refused.
- R4-a: Given each of the five listed areas, when registered, then the area is accepted. R4-b: Given any other area, when registered, then it is refused.
- R5-a: Given member counts 1 and 20, when registered, then both are accepted. R5-b: Given 0, 21, or a fractional member count, when registered, then it is refused.
- R6-a: Given income 0 or a positive whole number, when registered, then it passes income validation. R6-b: Given negative or fractional income, when registered, then it is refused.
- R7-a: Given a previously registered CNIC, when submitted again, then registration fails and the original family remains unchanged.
- R8-a: Given 5 members and income Rs 40,000 (Rs 8,000 per person), when registered, then status is eligible. R8-b: Given 5 members and income Rs 40,001, when registered, then status is review. R8-c: Given 5 members and income Rs 60,000, when registered, then status is review. R8-d: Given 5 members and income Rs 60,001, when registered, then status is not eligible. R8-e: Given a quotient with fractional rupees, when classified, then the exact quotient is compared to the thresholds without rounding.
- R9-a: Given CNIC `42101-1234567-1`, when shown in the family list or returned by `maskCnic`, then it appears as `42101-*******-1` and never in full.
- R10-a: Given any invalid registration, when submitted, then the result has `ok: false` and a readable error. R10-b: Given invalid details, when submitted, then the family count/data is unchanged. R10-c: Given two independently created desks, when a family is registered in one, then it is absent from the other. R10-d: Given saved desk data, when a desk is recreated from it, then registered families are restored.

## 5. Edge cases
- Whitespace-only name, malformed CNIC with spaces, and unknown area.
- Minimum and maximum member counts, plus fractional and out-of-range values.
- Zero income, negative income, fractional income, and income-per-person immediately around both thresholds.
- Duplicate CNIC after an otherwise valid registration.
- Each desk instance remains isolated; invalid attempts do not mutate data.

## 6. Not included
- Editing or deleting families.
- Stock, distribution, reports, SMS/WhatsApp, and printing.
- Authentication or supervisor approval workflow.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Should leading/trailing whitespace in names be trimmed, or should only whitespace-only names be rejected? | Pending lead review; implementation will reject whitespace-only and preserve other entered name text. |
| Should CNIC or phone inputs containing surrounding whitespace be trimmed? | Pending lead review; current format rules require exact matches. |
| Should a fractional income-per-person quotient be rounded before applying R8 thresholds? | Pending lead review; current behavior compares the exact quotient as stated by the thresholds. |

## 8. Change log
- v1 (2026-12-12): First version based on R1-R10; lead review questions recorded.
