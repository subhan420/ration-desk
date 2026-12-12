# Tasks: Stock

- Plan: specs/02-stock/plan.md

- [ ] 1 (R14): Get the numeric low-stock threshold(s) and equality behavior from the client/lead; update the spec before tests or code for this rule | Files: specs/02-stock/spec.md | Done when: R14 has an explicit number for every item and says whether equality triggers a warning.
- [x] 2 (R11-R15): Commit the stock spec, plan, and task list before stock tests or code; keep R14 visibly pending | Files: specs/02-stock/ | Done when: the known requirements are documented and committed without inventing the missing low-stock rule.
- [ ] 3 (R11, R12, R15): Write and commit rule-labeled stock initialization and addition tests before implementation | Files: tests/02-stock.test.ts | Done when: valid additions pass after implementation, invalid additions leave state unchanged, and the tests first fail against the starter implementation.
- [ ] 4 (R13): Build the package guide for Small and Large family sizes | Files: app/stock/page.tsx | Done when: all five item amounts and units match the client brief and sizes 4/5 are shown correctly.
- [ ] 5 (R11-R15): Implement private stock state, add/get stock, and the confirmed low-stock rule | Files: lib/ration-desk.ts | Done when: tests cover every resolved criterion and stock data survives desk serialization/restoration.
- [ ] 6 (R11-R15): Build the stock screen and navigation with browser persistence | Files: app/stock/page.tsx, app/page.tsx, app/globals.css | Done when: additions, errors, all inventory rows, warnings, and navigation work by hand.
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: all criteria including R14 are confirmed and tested, both commands pass, and the feature is ready for pull request review.
