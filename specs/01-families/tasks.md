# Tasks: Families

- Plan: specs/01-families/plan.md

- [ ] 1 (R1-R10): Review the spec and record lead answers to open questions | Files: specs/01-families/spec.md | Done when: ambiguous input behavior is confirmed or explicitly left unchanged by the lead.
- [ ] 2 (R1-R10): Write rule-labeled family tests and commit them before implementation | Files: tests/01-families.test.ts | Done when: tests cover every acceptance criterion and fail only because implementation is not built yet.
- [ ] 3 (R2, R9): Implement CNIC masking and validation helpers | Files: lib/ration-desk.ts | Done when: valid format passes, malformed format fails, and masking produces the required form.
- [ ] 4 (R1-R8, R10): Implement isolated desk state, family validation, eligibility, lookup, and serialization | Files: lib/ration-desk.ts | Done when: tests cover validation, exact status thresholds, duplicate handling, and no mutation on failure.
- [ ] 5 (R1-R10): Build the registration and family list interface with browser persistence | Files: app/page.tsx, app/globals.css | Done when: successful and refused registrations display correctly, CNIC is masked, and refresh restores saved families.
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: both are green, lead questions are resolved, and the feature is ready for pull request review.
