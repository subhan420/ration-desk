# AGENTS.md: rules for AI in this project

<!-- HOW TO FILL THIS FILE
Write short, clear rules. AI reads this file before every task.
Replace every "Write here" line. Look at the assignment, Part 6, for examples.
Write rules about HOW to work. Do not write features here: features go in specs. -->

## 1. About the project
<!-- 2 or 3 lines: what is this app, and who uses it? -->
This is a web app for a Karachi welfare desk that registers families and manages monthly ration.
Volunteers use it at the desk; supervisors review difficult cases.

## 2. Tech and folders
<!-- Which tools? Which folder holds what? -->
- Next.js (App Router) with TypeScript. Tests with Vitest.
- `app/` contains pages and UI; `lib/` contains business rules; `tests/` contains automated tests; `specs/` contains feature specs, plans and tasks.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
<!-- The order AI must follow. Example: read the spec first, one task at a time, stop after each task. -->
- Read this file, the client brief, the relevant spec, plan and task before making changes.
- Commit the spec, plan and tasks before writing feature tests; commit tests before feature code.
- Work on one task at a time and update its checkbox only after its check passes.
- Do not invent client rules. Record unclear requirements as questions for the lead.

## 5. Code rules
<!-- Example: keep business rules in lib/ only. Small functions. Simple names. -->
- Keep business rules in `lib/ration-desk.ts`; keep browser storage and screen behavior in the UI layer.
- Use small, readable TypeScript functions and clear messages for invalid input.
- Mask CNICs anywhere they are displayed; use made-up information in examples.

## 6. Testing rules
<!-- Example: every rule in the spec has a test. Never delete or skip a test to make it pass. -->
- Give every acceptance criterion a test whose name includes its rule ID.
- Test normal behavior and boundaries, including exact threshold values.
- Never delete, skip or weaken a test just to make the suite pass.
- Run `npm test` after a task and `npm run build` before a feature pull request.

## 7. Git rules
<!-- Example: one branch per feature. Never push straight to main. Commit message style. -->
- Use the assignment branch for setup and one branch per feature; never commit directly to `main`.
- Keep spec/plan/tasks, tests and implementation in that order in the commit history.
- Send changes to `main` through a reviewed pull request; do not merge with failing checks.

## 8. Safety and data
<!-- Example: made-up data only. Never show a full CNIC. Ask before installing a package or deleting a file. -->
- Use fictional names, CNICs and phone numbers only.
- Never expose secrets or commit `.env.local` or other local environment files.
- Do not install packages or run commands with unclear effects without checking first.

## 9. A task is done when
<!-- Your checklist. Example: tests pass, build passes, tasks.md ticked. -->
- Its acceptance criteria are implemented and covered by passing tests.
- Relevant tests pass, the production build succeeds, and the task checkbox is updated.
- The changes are reviewed and can be explained by the student.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
