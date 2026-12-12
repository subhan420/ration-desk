# Tasks: Stock

- Plan: specs/02-stock/plan.md

- [x] 1 (R14): Get the low-stock baseline and equality behavior from the client/lead; update the spec before tests or code for this rule | Files: specs/02-stock/spec.md | Done when: R14 says the baseline is item-specific cumulative receipts and equality is not low.
- [x] 2 (R11-R15): Commit the stock spec, plan, and task list before stock tests or code | Files: specs/02-stock/ | Done when: all client rules are documented and committed.
- [ ] 3 (R11, R12, R14, R15): Write and commit rule-labeled stock initialization, addition, and exact-threshold tests before implementation | Files: tests/02-stock.test.ts | Done when: valid additions pass after implementation, invalid additions leave state unchanged, and the tests first fail against the starter implementation.
- [ ] 4 (R13): Build the package guide for Small and Large family sizes | Files: app/stock/page.tsx | Done when: all five item amounts and units match the client brief and sizes 4/5 are shown correctly.
- [ ] 5 (R11-R15): Implement private stock state, add/get stock, and the confirmed low-stock rule | Files: lib/ration-desk.ts | Done when: tests cover every resolved criterion and stock data survives desk serialization/restoration.
- [ ] 6 (R11-R15): Build the stock screen and navigation with browser persistence | Files: app/stock/page.tsx, app/page.tsx, app/globals.css | Done when: additions, errors, all inventory rows, warnings, and navigation work by hand.
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: all criteria including R14 are confirmed and tested, both commands pass, and the feature is ready for pull request review.
