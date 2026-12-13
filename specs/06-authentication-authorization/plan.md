# Plan: Authentication and Authorization

- Spec: specs/06-authentication-authorization/spec.md
- Dependency: specs/05-database/spec.md

## 1. Approach
Use Supabase Auth with Next.js cookie-aware SSR. Protect app routes with `proxy.ts`, provide invite callback and password setup, and keep sign-in/sign-out in the UI. Profiles carry trusted role values. The database is the authority: RLS allows only profiled desk users to read data, while database functions check Supervisor role before review decisions. Public sign-up stays disabled in Supabase settings.

## 2. Files
| File | What it does |
|---|---|
| `lib/supabase/client.ts`, `server.ts`, `config.ts` | Create configured browser/server clients. |
| `proxy.ts` | Refreshes sessions and redirects signed-out visitors. |
| `app/login/page.tsx` | Authenticates invited staff. |
| `app/auth/callback/route.ts`, `app/set-password/page.tsx` | Verifies invitation and sets initial password. |
| `components/app-navigation.tsx`, `sign-out-button.tsx` | Provides protected navigation and sign-out. |
| `app/page.tsx` | Displays review decision controls only to Supervisors. |
| `supabase/migrations/*.sql` | Coordinated with Feature 05; profile, role checks, RLS, and Supervisor-only review enforcement. |
| `README.md` | Explains invite-only setup and trusted Supervisor assignment. |

## 3. Authorization map
| Action | Volunteer | Supervisor |
|---|---:|---:|
| Register family, add stock, distribute ration | Yes | Yes |
| View desk data and reports | Yes | Yes |
| Resolve `review` to `eligible` or `not_eligible` | No | Yes |
| Invite users / assign roles | No | Trusted project admin only |

## 4. Test plan
Verify invite acceptance, sign-in, session refresh, and sign-out (AUTH1, AUTH4); protected route access without a session (AUTH3); Volunteer and Supervisor actions through UI and direct RPC (AUTH2, AUTH6); and disabled public sign-up plus first-role provisioning (AUTH5).

## 5. Risks and dependencies
- Requires Feature 05 schema and a configured Supabase project.
- Set localhost and deployed callback URLs in Supabase Auth settings.
- Never expose a service-role key in client code or `NEXT_PUBLIC_` environment variables.

