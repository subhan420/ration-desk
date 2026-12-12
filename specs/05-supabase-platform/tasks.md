# Tasks: Supabase Data and Access

- Plan: specs/05-supabase-platform/plan.md

- [x] 1 (AUTH2, DB4): Confirm invite-only accounts and volunteer/supervisor permissions | Files: specs/05-supabase-platform/spec.md | Done when: the client confirms which users can sign in and which actions each role can perform.
- [x] 2 (MIG1): Confirm how existing browser data should be handled | Files: specs/05-supabase-platform/spec.md | Done when: import versus empty database is explicitly decided.
- [ ] 3 (DB1-DB5, AUTH1-AUTH4): Finalize and commit database/auth specifications | Files: specs/05-supabase-platform/ | Done when: no business or security questions remain open.
- [ ] 4 (DB1, DB2, DB4): Add and test the normalized Supabase schema, transaction, grants, and RLS policies | Files: supabase/migrations/, supabase/tests/ | Done when: constraints, atomic distribution, and allow/deny policies pass database tests.
- [ ] 5 (AUTH1, AUTH3, AUTH4): Add cookie-based Supabase Auth and protected routes | Files: lib/supabase/, proxy.ts, app/login/ | Done when: login, refresh, redirect, and logout work with a configured project.
- [ ] 6 (DB1-DB3, AUTH2): Connect desk screens/actions to the database and enforce role permissions | Files: app/actions/, app/*/page.tsx | Done when: all four workflows share database data and denied direct calls are rejected.
- [ ] 7 (MIG1): Add the agreed explicit data migration path if requested | Files: migration utility and tests | Done when: imported records are reviewed, deduplicated, and persisted only after user confirmation.
- [ ] Last: run business tests, database/RLS tests, and production build | Done when: all checks pass against a configured Supabase project and no secret is committed.
