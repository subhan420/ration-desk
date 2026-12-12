# Spec: Monthly Report

- Feature: 04 Monthly Report
- Status: Checked

## 1. Goal
Desk volunteers need a clear monthly summary of ration distributions, area coverage, and stock usage. They also need to identify eligible households that did not receive ration and download the report for records.

## 2. User stories
- As a volunteer, I want to review a selected month's service totals so that I can report the desk's work accurately.
- As a supervisor, I want a list of eligible families not served and a CSV download so that I can follow up and keep records.

## 3. Rules
- R22: Report how many successful ration distributions happened in the selected month.
- R23: Report successful distributions by area and include every area, showing 0 when none occurred.
- R24: Report how much of each ration item was distributed in the selected month.
- R25: List families currently marked eligible who had no successful distribution in the selected month.
- R26: Allow the report to be downloaded as a CSV file.

## 4. Acceptance criteria
- R22-a: Given 3 successful distributions dated in 2026-12 and 1 in 2027-01, when the 2026-12 report is requested, then its families-served total is 3.
- R23-a: Given 2 December distributions in Orangi and none in Malir, when the 2026-12 report is requested, then Orangi is 2, Malir is 0, and all other areas are present with their counts.
- R24-a: Given December distributions using 10 kg flour and 5 litres oil in total, when the 2026-12 report is requested, then flour usage is 10 and oil usage is 5; all other items are included with their totals, including 0.
- R25-a: Given a currently eligible registered family with no distribution dated in 2026-12 and another eligible family with a December distribution, when the 2026-12 report is requested, then only the unserved family's CNIC is listed.
- R25-b: Given a registered family currently marked review or not eligible with no December distribution, when the report is requested, then that family's CNIC is not listed as eligible and unserved.
- R26-a: Given a report for 2026-12, when the volunteer downloads it, then a CSV file for that month contains the service total, every area count, every item usage total, and the eligible not-served families.
- R26-b: Given a successful distribution during the selected month, when that family's area is counted, then the area assigned to that family is used.

## 5. Edge cases
- A month with no distributions reports zero served, zero for every area and item, and all currently eligible families as not served.
- Distribution records from months other than the selected month do not affect its totals.
- The screen and downloaded report must mask CNICs; they must never expose a full CNIC.

## 6. Not included
- Editing or deleting report records.
- Comparing multiple months in one report.
- Sending or printing reports.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Should the service total count distribution records or unique families, and which eligibility status determines the not-served list? | Count each successful distribution; use current eligible status. |

## 8. Change log
- v1 (2026-12-12): Initial R22-R26 specification; clarified distribution counting and current eligibility with the client.
