# Tasks: Distribution

- Plan: specs/03-distribution/plan.md

- [ ] 1 (R18, R21): Get client answers for month semantics, slip format/sequence, refusal sequence behavior, and refusal priority | Files: specs/03-distribution/spec.md | Done when: each pending question has an explicit answer.
- [ ] 2 (R16-R21): Update and commit the complete specification, plan, and tasks before tests or code | Files: specs/03-distribution/ | Done when: all acceptance criteria reflect the client answers.
- [ ] 3 (R16-R21): Write and commit rule-labeled distribution tests before implementation | Files: tests/03-distribution.test.ts | Done when: at least 8 tests cover normal cases, limits, atomic refusals, and exact stock.
- [ ] 4 (R16-R21): Implement persisted ration history, monthly guard, package selection, atomic stock change, and slip sequence | Files: lib/ration-desk.ts | Done when: every resolved rule passes tests and refusals leave all state unchanged.
- [ ] 5 (R16-R21): Build the distribution screen and navigation with browser persistence | Files: app/distribution/page.tsx, app/page.tsx, app/stock/page.tsx, app/globals.css | Done when: success slip and each refusal reason display correctly and stock/warnings update.
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: all criteria are confirmed and tested, both commands pass, and the feature is ready for pull request review.
