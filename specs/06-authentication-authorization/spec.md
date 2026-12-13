# Spec: Authentication and Authorization

- Feature: Optional level 3 — Supabase Auth and role-based access
- Status: Specified; implementation drafted, project connection pending

## 1. Goal
Restrict Ration Desk to invited staff and enforce Volunteer and Supervisor permissions in both the app and database.

## 2. User stories
- As invited staff, I want to sign in securely so I can use the shared desk.
- As a Supervisor, I want to resolve family review cases while Volunteers cannot change those decisions.
- As an administrator, I want new accounts to be invited and default to Volunteer access.

## 3. Rules
- AUTH1: Supabase Auth manages credentials and a secure server-compatible session.
- AUTH2: Accounts are invite-only. Volunteers can register families, add stock, distribute ration, and view reports. Supervisors can do the same and can change a family's `review` status to `eligible` or `not_eligible`.
- AUTH3: Signed-out visitors cannot use family, stock, distribution, or report features.
- AUTH4: Users can sign out and end their session.
- AUTH5: Public self-registration is disabled. Invited profiles default to Volunteer; only trusted project administration can assign Supervisor.
- AUTH6: UI role checks are presentation only; database calls enforce the same permissions.

## 4. Acceptance criteria
- AUTH1-a: Given valid invited-user credentials, when sign-in succeeds, then a session is established and survives navigation/refresh.
- AUTH1-b: Given a valid invitation, when its callback is completed, then the user can set a password and enter the desk.
- AUTH2-a: Given a Volunteer session, when registering families, adding stock, distributing ration, or viewing reports, then those actions are allowed.
- AUTH2-b: Given a Volunteer, when attempting a review decision through UI or direct RPC, then the decision is denied.
- AUTH2-c: Given a Supervisor and a family in review, when the Supervisor chooses Eligible or Not eligible, then the decision is saved and persists after refresh.
- AUTH3-a: Given no valid session, when a protected route is opened, then the visitor is redirected to sign-in.
- AUTH4-a: Given a signed-in user, when they sign out, then protected routes require sign-in again.
- AUTH5-a: Given a visitor, when they try to create an account through the app, then no public sign-up path exists.
- AUTH5-b: Given a newly invited user, when their profile is created, then it has Volunteer privileges unless trusted administration assigns Supervisor.
- AUTH6-a: Given a user without the required desk role, when bypassing the UI and calling a protected database function, then the database rejects the action.

## 5. Edge cases
- Expired or invalid invitation links show a clear recovery message.
- Expired sessions must not silently duplicate a desk mutation.
- An authenticated user with no desk profile is denied desk access.
- A family can leave review status only once; subsequent decisions are rejected.

## 6. Not included
- Public sign-up, social login, passwordless login, or self-service role changes.
- Multiple organizations/tenants or roles beyond Volunteer and Supervisor.
- Database schema and shared-record workflows (Feature 05).

## 7. Confirmed client decisions
- Invite-only Volunteer and Supervisor accounts. Volunteers perform routine workflows; Supervisors can additionally resolve review statuses to Eligible or Not eligible.
- New profiles default to Volunteer. Trusted project administration assigns Supervisor.
