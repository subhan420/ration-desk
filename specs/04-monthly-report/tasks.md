# Tasks: Monthly Report

- Plan: specs/04-monthly-report/plan.md

- [x] 1 (R22-R26): Specify report totals, area/item breakdowns, not-served rule, and CSV behavior | Files: specs/04-monthly-report/spec.md | Done when: all client rules and the client's clarification are recorded.
- [x] 2 (R22-R26): Commit the specification, plan, and tasks before tests or implementation | Files: specs/04-monthly-report/ | Done when: the contract is committed.
- [x] 3 (R22-R26): Write rule-labeled monthly report tests | Files: tests/04-monthly-report.test.ts | Done when: tests cover date filtering, zero-filled breakdowns, eligible unserved families, and CSV data.
- [x] 4 (R22-R25): Implement monthly report aggregation | Files: lib/ration-desk.ts | Done when: returned counts and arrays match the selected month.
- [ ] 5 (R22-R26): Build report screen, CSV download, and navigation | Files: app/report/page.tsx, app/page.tsx, app/stock/page.tsx, app/distribution/page.tsx, app/globals.css | Done when: the selected month is summarized accurately and downloadable CSV contains the same data.
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: all criteria are confirmed, both commands pass, and the feature is ready for pull request review.
