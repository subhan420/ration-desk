# Spec: Supabase Data and Access

- Feature: Optional levels 2 and 3 — Supabase database, authentication, and authorization
- Status: Checked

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
- AUTH2: Accounts are invite-only and have one of two roles. Volunteers can register families, add stock, distribute ration, and view reports. Supervisors can do those actions and change a family's `review` status to either `eligible` or `not_eligible`.
- AUTH3: Signed-out visitors cannot use family, stock, distribution, or report features.
- AUTH4: A user can sign out and end their session.
- AUTH5: New users are invited by a desk administrator; public self-registration is disabled. New profiles default to Volunteer and Supervisor role assignment is restricted to trusted project administration.
- MIG1: Start with an empty cloud database. Clear the existing `ration-desk-data` browser localStorage entry and do not import it into Supabase.

## 4. Acceptance criteria
- DB1-a: Given a family, stock change, or successful distribution is saved, when a different authorized desk session loads the app, then it sees the same persisted data.
- DB2-a: Given a distribution lacks one required stock item, when the database operation refuses it, then stock, distribution history, and slip sequence remain unchanged.
- DB2-b: Given two requests could serve the same family concurrently, when both reach the database, then at most one succeeds within the distribution restriction.
- DB3-a: Given distributions in two months, when a report for one month is requested, then its totals include only that month's records and zero-fill all areas and items.
- DB4-a: Given an anonymous request, when it queries or mutates any desk table, then the database denies access.
- DB4-b: Given a signed-in Volunteer, when they attempt a Supervisor-only review decision directly, then the database denies the operation even if they bypass the UI.
- DB5-a: Given environment variables are absent, when the app starts, then it gives a clear setup error without crashing during unrelated static rendering.
- AUTH1-a: Given valid credentials, when the user signs in, then the app establishes a server-compatible session.
- AUTH2-a: Given a Volunteer, when they use family registration, stock, distribution, or reports, then those workflows are allowed. Given the same Volunteer, when they try to resolve a review case, then the action is denied.
- AUTH2-b: Given a Supervisor, when they change a family from `review` to `eligible` or `not_eligible`, then the status is saved and the family can receive ration only if its new status is `eligible`.
- AUTH5-a: Given an unauthenticated visitor, when they try to create an account through the app, then no public sign-up path is available.
- AUTH3-a: Given no valid session, when a user opens a protected route, then they are redirected to sign in.
- AUTH4-a: Given a signed-in user, when they sign out, then protected pages require signing in again.
- MIG1-a: Given an existing `ration-desk-data` localStorage entry, when the database-backed app starts, then the key is removed and no record is uploaded.

## 5. Edge cases
- A session may expire while a desk action is in progress; the action must not be duplicated after sign-in.
- A newly invited user has Volunteer permissions until a trusted administrator assigns Supervisor.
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
| What roles and permissions are required, and should accounts be invite-only or self-service? | Invite-only Volunteer and Supervisor accounts. Volunteers can register families, add stock, distribute ration, and view reports. Supervisors can also change a `review` status to `eligible` or `not_eligible`. |
| Should existing localStorage desk records be imported, or should the cloud database start empty? | Remove the existing localStorage data and start a new empty cloud database. Do not import localStorage. |

## 8. Change log
- v1 (2026-12-12): Specified invite-only Volunteer/Supervisor access, supervisor review decisions, empty cloud data, and removal of browser-persisted desk records.
