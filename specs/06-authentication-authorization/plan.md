# Plan: Authentication and Authorization

- Spec: specs/06-authentication-authorization/spec.md
- Dependency: specs/05-database/spec.md
- Branch: `feature-6/Authorization-and-Authentication`

## 1. Approach
Use Supabase Auth with cookie-aware SSR. Keep sign-in and Volunteer signup on public routes, protect desk routes in `proxy.ts`, and verify privileges in the database. Public signup never takes a role value: a database trigger creates a Volunteer profile for each newly created Auth user. Supervisors are invited by a trusted project administrator and receive the Supervisor role only through trusted administration. RLS and RPC checks remain the authorization boundary.

## 2. Files
| File | What it does |
|---|---|
| `app/signup/page.tsx` | Creates a public Volunteer account and reports email confirmation status. |
| `app/login/page.tsx` | Authenticates volunteers and invited supervisors. |
| `app/auth/callback/route.ts`, `app/set-password/page.tsx` | Completes email verification and invited-user password setup. |
| `proxy.ts` | Leaves login/signup/callback public, refreshes sessions, and protects desk routes. |
| `supabase/migrations/20261213000100_public_volunteer_signup.sql` | Makes profile provisioning apply to new public signups, always with the Volunteer role. |
| `README.md` | Documents enabling public Volunteer signup and inviting/promoting Supervisors. |

## 3. Authorization map
| Action | Visitor | Volunteer | Supervisor |
|---|---:|---:|---:|
| Create account through public signup | Volunteer only | — | — |
| Register family, add stock, distribute ration | No | Yes | Yes |
| View desk data and reports | No | Yes | Yes |
| Resolve `review` status | No | No | Yes |
| Invite users / assign roles | No | No | Trusted project admin only |

## 4. Verification plan
Check signup confirmation, default Volunteer provisioning despite supplied metadata, sign-in/session refresh/sign-out, protected route redirects, Supervisor invitation/password setup, and volunteer denial/supervisor success for review changes. Confirm RLS and direct RPC authorization in the configured Supabase project.

## 5. Risks and dependencies
- Requires the Feature 05 schema and a configured Supabase project.
- Supabase Auth must allow public signups for Volunteers and use the deployed app callback URL.
- Supervisor invitations and role assignment are administrative operations, not public app capabilities.
- Never expose a service-role key in client code or `NEXT_PUBLIC_` environment variables.
