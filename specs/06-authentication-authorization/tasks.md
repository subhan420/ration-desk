# Tasks: Authentication and Authorization

- Plan: specs/06-authentication-authorization/plan.md
- Branch: `feature-6/Authorization-and-Authentication`

- [x] 1 (AUTH1-AUTH6): Specify public Volunteer registration and invite-only Supervisor access | Files: specs/06-authentication-authorization/spec.md | Done when: signup role boundaries and acceptance criteria are explicit.
- [x] 2 (AUTH3, AUTH5): Add Volunteer account registration and update sign-in copy | Files: app/signup/, app/login/ | Done when: signup validates credentials, sends confirmation, and exposes no role selector.
- [x] 3 (AUTH5): Provision all new Auth accounts as Volunteer | Files: supabase/migrations/20261213000100_public_volunteer_signup.sql | Done when: the database trigger ignores user metadata and creates the Volunteer role.
- [x] 4 (AUTH3, AUTH4): Keep signup public and protect desk routes | Files: proxy.ts | Done when: guests can reach signup and signed-out desk access redirects to login.
- [ ] 5 (AUTH1, AUTH2, AUTH6): Configure Supabase signup/invitation and verify roles | Files: Supabase project | Done when: public signup produces Volunteer access and invited/promoted Supervisor access works.
- [ ] 6 (AUTH2, AUTH6): Restrict Volunteer to one owned family and countdown | Files: supabase/migrations, lib/db.ts, app/page.tsx | Done when: database enforces one family per account, Volunteers only see their own family/countdown, and Supervisor-only actions are denied.
- [x] 7 (AUTH7, AUTH8): Remove role navigation flash and clarify confirmation email delivery | Files: app/layout.tsx, components/, lib/db.ts, app/stock/page.tsx, app/distribution/page.tsx, app/signup/page.tsx | Done when: role links render from server-loaded role, stock views use a single inventory read, and email provider errors/resend are explained clearly.
- [ ] Last: Review and commit Feature 6 | Done when: source, migration, and configuration instructions are reviewable on this branch.
