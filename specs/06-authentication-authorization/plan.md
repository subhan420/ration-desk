# Plan: Authentication and Authorization

- Spec: specs/06-authentication-authorization/spec.md
- Dependency: specs/05-database/spec.md
- Branch: `feature-6/Authorization-and-Authentication`

## 1. Approach
Use Supabase Auth with cookie-aware SSR. Keep sign-in and Volunteer signup on public routes, protect desk routes in `proxy.ts`, and verify privileges in the database. Public signup never takes a role value: a database trigger creates a Volunteer profile for each newly created Auth user. Supervisors are invited by a trusted project administrator and receive the Supervisor role only through trusted administration. RLS, ownership-filtered reads, and RPC checks remain the authorization boundary. Volunteers may create one account-owned family and see only its eligibility and rolling-30-day countdown; all other desk workflows remain Supervisor-only.

## 2. Files
| File | What it does |
|---|---|
| `app/signup/page.tsx` | Creates a public Volunteer account and reports email confirmation status. |
| `app/login/page.tsx` | Authenticates volunteers and invited supervisors. |
| `app/auth/callback/route.ts`, `app/set-password/page.tsx` | Completes email verification and invited-user password setup. |
| `proxy.ts` | Leaves login/signup/callback public, refreshes sessions, and protects desk routes. |
| `supabase/migrations/20261213000100_public_volunteer_signup.sql` | Makes profile provisioning apply to new public signups, always with the Volunteer role. |
| `README.md` | Documents enabling public Volunteer signup and inviting/promoting Supervisors. |
| `supabase/migrations/*_volunteer_family_scope.sql` | Restricts Volunteer reads and actions, enforces one owned family, and keeps Supervisor access. |
| `lib/db.ts`, `app/actions/desk.ts` | Separates Volunteer family/countdown reads from Supervisor desk operations and checks roles server-side. |
| `app/page.tsx`, `components/app-navigation.tsx`, privileged pages | Shows Volunteer-owned family/countdown and hides/blocks Supervisor-only pages. |
| `lib/ration-desk.ts` | Calculates remaining whole days using the established rolling 30-day rule. |
| `components/desk-role-provider.tsx`, `app/layout.tsx`, `components/app-navigation.tsx` | Render role-appropriate navigation from the server-loaded role without a client-side flash. |
| `lib/db.ts`, stock and distribution pages | Read inventory once per view/update instead of reloading the full desk snapshot for each stock panel. |
| `app/signup/page.tsx` | Explain Supabase email-provider rejection codes and allow confirmation resend. |

## 3. Authorization map
| Action | Visitor | Volunteer | Supervisor |
|---|---:|---:|---:|
| Create account through public signup | Volunteer only | — | — |
| Register one owned family | No | Yes, once | Yes, any number |
| View family data | No | Own family only | All families |
| View ration countdown | No | Own family | All desk data |
| Add stock, distribute ration, view reports | No | No | Yes |
| Resolve `review` status | No | No | Yes |
| Invite users / assign roles | No | No | Trusted project admin only |

## 4. Verification plan
Check signup confirmation, default Volunteer provisioning despite supplied metadata, sign-in/session refresh/sign-out, protected route redirects, one-family ownership, countdown boundaries, Volunteer denial of privileged actions, Supervisor access, and direct database authorization. Confirm RLS and RPC policies in the configured Supabase project.

## 5. Risks and dependencies
- Requires the Feature 05 schema and a configured Supabase project.
- Supabase Auth must allow public signups for Volunteers and use the deployed app callback URL.
- Supervisor invitations and role assignment are administrative operations, not public app capabilities.
- Never expose a service-role key in client code or `NEXT_PUBLIC_` environment variables.
