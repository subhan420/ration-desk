# Spec: Supabase Data and Access

- Feature: Optional levels 2 and 3 — Supabase database, authentication, and authorization
- Status: Draft

## 1. Goal
Keep the ration desk's families, stock, distributions, slips, and reports in a shared Supabase database. Require authenticated desk users and enforce the agreed volunteer/supervisor permissions at the application and database layers.

## 2. User stories
- As a desk volunteer, I want to sign in and use the shared desk data so that several authorized volunteers can work from the same current records.
- As a supervisor, I want access to the desk's protected functions according to my assigned role.

## 3. Rules
- DB1: Supabase Postgres is the durable source of truth for families, stock, distribution records, and slip numbering.
- DB2: A successful distribution updates inventory, ration history, and its slip number as one database transaction; a refused distribution changes none of them.
- DB3: Monthly reports are calculated from the saved distribution history and registered family records.
- DB4: All database tables exposed to the application use Row Level Security and explicit privileges; anonymous visitors cannot read or change desk data.
- DB5: Supabase project URL and publishable key are configured through environment variables. A service-role secret is never exposed to the browser or committed.
- AUTH1: Desk users authenticate through Supabase Auth and keep a secure server-compatible session.
- AUTH2: The agreed role model controls access to protected desk actions and pages on the server, with database policies enforcing the same restrictions.
- AUTH3: Signed-out visitors cannot use family, stock, distribution, or report features.
- AUTH4: A user can sign out and end their session.
- MIG1: Existing browser-saved data is handled according to the client's decision; never upload it automatically without an explicit, reviewed migration path.

## 4. Acceptance criteria
- DB1-a: Given a family, stock change, or successful distribution is saved, when a different authorized desk session loads the app, then it sees the same persisted data.
- DB2-a: Given a distribution lacks one required stock item, when the database operation refuses it, then stock, distribution history, and slip sequence remain unchanged.
- DB2-b: Given two requests could serve the same family concurrently, when both reach the database, then at most one succeeds within the distribution restriction.
- DB3-a: Given distributions in two months, when a report for one month is requested, then its totals include only that month's records and zero-fill all areas and items.
- DB4-a: Given an anonymous request, when it queries or mutates any desk table, then the database denies access.
- DB4-b: Given a signed-in user without the required role, when they invoke a restricted action directly, then the database denies the operation even if they bypass the UI.
- DB5-a: Given environment variables are absent, when the app starts, then it gives a clear setup error without crashing during unrelated static rendering.
- AUTH1-a: Given valid credentials, when the user signs in, then the app establishes a server-compatible session.
- AUTH2-a: Given each agreed role, when it opens allowed pages/actions, then access matches the role policy; a disallowed direct request is rejected.
- AUTH3-a: Given no valid session, when a user opens a protected route, then they are redirected to sign in.
- AUTH4-a: Given a signed-in user, when they sign out, then protected pages require signing in again.
- MIG1-a: Given an existing localStorage desk, when cloud support is first enabled, then no local record is uploaded unless the approved migration flow is explicitly run.

## 5. Edge cases
- A session may expire while a desk action is in progress; the action must not be duplicated after sign-in.
- Database errors must not leave an incomplete ration handover or consume a slip number.
- Client-side UI checks are not authorization; all permissions must also be checked server-side and enforced through RLS or trusted database functions.
- Local development without Supabase configuration must fail clearly rather than silently writing to localStorage as if the database were connected.

## 6. Not included
- Public access to family records or desk reports.
- Social sign-in providers unless requested.
- Automatic import of browser localStorage into Supabase.
- Multiple welfare organizations/tenant workspaces unless requested.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What roles and permissions are required, and should accounts be invite-only or self-service? | Pending. Proposed: invite-only Volunteers and Supervisors; Volunteers use desk workflows and Supervisors additionally handle review cases. |
| Should existing localStorage desk records be imported, or should the cloud database start empty? | Pending. Proposed: start empty, validate the connection with fictional data, and import only through an explicit migration. |

## 8. Change log
- v1 (2026-12-12): Drafted optional Supabase database and authentication scope; role and migration behavior await client confirmation.
