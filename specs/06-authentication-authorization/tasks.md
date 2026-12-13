# Tasks: Authentication and Authorization

- Plan: specs/06-authentication-authorization/plan.md

- [x] 1 (AUTH1-AUTH6): Confirm invite-only roles and permissions | Files: specs/06-authentication-authorization/spec.md | Done when: Volunteer, Supervisor, and administrator rights are explicit.
- [x] 2 (AUTH1-AUTH6): Draft Supabase Auth flow, protected routes, and role enforcement | Files: lib/supabase/, proxy.ts, app/login/, app/auth/, supabase/migrations/ | Done when: implementation files exist and the review RPC enforces Supervisor access.
- [ ] 3 (AUTH1, AUTH3-AUTH5): Configure Supabase Auth and verify invitation, session, redirect, and sign-out | Files: Supabase project | Done when: configured-project checks pass.
- [ ] 4 (AUTH2, AUTH6): Verify role-specific UI and direct database permissions | Files: tests/, supabase/tests/ | Done when: Volunteer denial and Supervisor success are verified.
- [ ] Last: Review and commit the authentication feature separately | Done when: Feature 06 is independently reviewable.
