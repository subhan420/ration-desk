# Tasks: Supabase Database Setup

- Plan: specs/05-database/plan.md
- Branch: feature/05-database

- [x] 1 (DB1-DB5, MIG1): Specify shared database scope, atomicity, empty start, and privacy boundaries | Files: specs/05-database/spec.md | Done when: database rules and acceptance criteria are recorded.
- [ ] 2 (DB1-DB5, MIG1): Add server-only database access and connect screens | Files: supabase/migrations/, lib/db.ts, app/actions/desk.ts, app/*/page.tsx | Done when: database code runs only on the server and pure rules remain in lib/ration-desk.ts.
- [ ] 3 (DB1-DB4): Configure a Supabase project and apply migration | Files: Supabase project | Done when: project URL/key are configured and schema is applied.
- [ ] 4 (DB1-DB4): Verify persistence, atomic distribution, report queries, and RLS | Files: supabase/tests/, tests/ | Done when: database checks pass against the configured project.
- [ ] Last: Review and commit the database feature separately | Done when: Feature 05 is independently reviewable.
