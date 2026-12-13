# Spec: Authentication and Authorization

- Feature: Optional level 3 — Supabase Auth and role-based access
- Branch: `feature-6/Authorization-and-Authentication`
- Status: Updated for restricted Volunteer access and full Supervisor access

## 1. Goal
Let people create Volunteer accounts that can register exactly one family per account and see that family's next-ration countdown, while Supervisors retain full desk access through accounts invited and promoted by a trusted administrator.

## 2. User stories
- As a Volunteer, I want to register one family under my account and see when that family may next receive ration.
- As a Supervisor, I want full access to family, stock, distribution, review, and report features.
- As a Supervisor, I want to resolve family review cases while Volunteers cannot change those decisions.
- As an administrator, I want to invite Supervisors and assign that role so public registration cannot grant elevated access.

## 3. Rules
- AUTH1: Supabase Auth manages credentials and a secure server-compatible session.
- AUTH2: A Volunteer can register at most one family, can view only that family and its ration history needed for the countdown, and cannot use stock, distribution, review, or report features. A Supervisor can use all desk features, including registering multiple families and changing a family's `review` status to `eligible` or `not_eligible`.
- AUTH2a: The one-family limit is enforced per authenticated Volunteer account in the database. A family created by a Volunteer is associated with that account; a second registration is denied even if it uses a different CNIC.
- AUTH2b: A Volunteer sees only their own family's status and the number of days until the next ration is allowed. The rolling rule permits a new ration after 30 full days have passed (on the 31st day); before then, show remaining whole days. If no distribution exists, show that no prior ration is recorded. Supervisors control actual distributions.
- AUTH2c: Direct navigation and server/database calls do not grant Volunteers access to Supervisor-only features or other families' records.
- AUTH3: Signed-out visitors cannot use family, stock, distribution, or report features. `/login`, `/signup`, and the auth callback are public routes.
- AUTH4: Users can sign out and end their session.
- AUTH5: Public sign-up is allowed only as a Volunteer. The signup form has no role selector, and the database creates every self-registered profile with the `volunteer` role regardless of client-supplied metadata.
- AUTH5a: A Supervisor account must be invited through trusted Supabase project administration. Only trusted administration can change a profile to `supervisor`; no public signup, client field, or user-editable profile can grant that role.
- AUTH6: UI role checks are presentation only; database calls enforce the same permissions.
- AUTH7: Signed-in users see navigation matching their role on the initial rendered page; Supervisor links must not appear late after navigation.
- AUTH8: Signup reports email-provider rejections in clear terms. If Supabase accepts a confirmation request, the page offers a resend action and explains that delivery depends on the project's configured email provider.

## 4. Acceptance criteria
- AUTH1-a: Given valid credentials, when sign-in succeeds, then a session is established and survives navigation and refresh.
- AUTH1-b: Given a valid administrator invitation, when its callback is completed, then the invited user can set a password and enter the desk.
- AUTH2-a: Given a Volunteer session with no family, when they submit a valid family, then one family is registered and associated with their account.
- AUTH2-b: Given a Volunteer who already owns a family, when they attempt another registration, then it is rejected and no second record is saved.
- AUTH2-c: Given a Volunteer session, when listing families, then only their own family is returned; another account's family is not disclosed.
- AUTH2-d: Given a Volunteer with a prior ration, when viewing their family, then the page shows whole days remaining until another ration is allowed, and shows ready when 30 full days have passed.
- AUTH2-e: Given a Volunteer, when opening stock, distribution, or report pages or invoking their server/database actions, then access is denied or redirected.
- AUTH2-f: Given a Supervisor, when using the desk, then all families, stock, distributions, reviews, and reports remain accessible.
- AUTH2-b: Given a Volunteer, when attempting a review decision through the UI or direct RPC, then the decision is denied.
- AUTH2-c: Given a Supervisor and a family in review, when the Supervisor chooses Eligible or Not eligible, then the decision is saved and persists after refresh.
- AUTH3-a: Given no valid session, when a protected route is opened, then the visitor is redirected to sign-in.
- AUTH3-b: Given a visitor, when `/signup` is opened, then the Volunteer account registration form is available.
- AUTH4-a: Given a signed-in user, when they sign out, then protected routes require sign-in again.
- AUTH5-a: Given a visitor who submits valid email and password details, when public registration succeeds, then the account receives only the Volunteer role and can enter the desk after required email confirmation.
- AUTH5-b: Given public registration data containing a requested role or role metadata, when the account is created, then the database still assigns Volunteer.
- AUTH5-c: Given a Volunteer, when they attempt to change their own role or publicly register as a Supervisor, then the request is unavailable or denied.
- AUTH5-d: Given an administrator-invited account, when trusted administration assigns Supervisor, then the account can use Supervisor-only review decisions.
- AUTH6-a: Given a user without the required desk role or family ownership, when bypassing the UI and calling a protected database function or querying a protected table, then the database rejects or filters the request.
- AUTH7-a: Given a signed-in Supervisor, when a desk page renders or changes, then all Supervisor links are present in the initial navigation render.
- AUTH7-b: Given a Volunteer, when a desk page renders or changes, then Supervisor links are absent from the initial navigation render.
- AUTH8-a: Given signup email is rejected because the default provider's recipient allow-list or rate limit blocks it, when the form reports the error, then it explains the cause and the custom SMTP setup needed.
- AUTH8-b: Given signup returns no provider error but no session, when the page reports confirmation status, then the user can request another confirmation and is told to check spam and contact the project administrator if no message arrives.

## 5. Edge cases
- Duplicate emails, weak passwords rejected by Supabase, and email delivery/confirmation errors show a clear message without creating a Supervisor role.
- Expired or invalid invitation links show a clear recovery message.
- Expired sessions must not silently duplicate a desk mutation.
- An authenticated user with no desk profile is denied desk access.
- A family can leave review status only once; subsequent decisions are rejected.
- A self-registered account remains Volunteer even if the client submits arbitrary `role` metadata.
- A Volunteer with no family has no countdown yet; a review or ineligible family is not presented as eligible to claim.
- Supabase's built-in mailer may accept only organization member addresses and has a low project-wide rate limit; arbitrary-recipient delivery requires a configured custom SMTP provider or email hook.

## 6. Not included
- Public Supervisor registration or self-service role changes.
- Multiple organizations/tenants or roles beyond Volunteer and Supervisor.
- Social login, passwordless login, or custom password reset workflows.

## 7. Confirmed client decisions
- Volunteers may create accounts through public signup and then register families.
- Supervisor access remains invite-only; a trusted administrator invites the account and assigns the Supervisor role.
- All newly provisioned profiles default to Volunteer; the client cannot choose or modify a role.
- The family cap is per authenticated account. Countdown uses the existing rolling 30-day policy and becomes ready after 30 full days (on day 31).
