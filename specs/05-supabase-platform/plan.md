# Plan: Supabase Data and Access

- Spec: specs/05-supabase-platform/spec.md

## 1. Approach
Use Supabase Postgres as the shared source of truth, Supabase Auth for invite-only user identity, and the current Next.js 16 App Router with cookie-based SSR. Keep business mutations in server-only actions or route handlers and make distribution a single database transaction so concurrent volunteers cannot overspend stock or duplicate service. Apply grants and RLS policies to every exposed table, and keep authorization rules consistent with the confirmed Volunteer/Supervisor roles. New profiles default to Volunteer; project administration assigns the first Supervisor.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `supabase/migrations/*.sql` | New | Creates profiles, family, inventory, ration history, slip sequence, constraints, RPCs, grants, and RLS policies. |
| `lib/supabase/server.ts` | New | Creates a request-scoped cookie-aware Supabase server client. |
| `lib/supabase/client.ts` | New | Creates the browser client only where client-side Auth interactions require it. |
| `proxy.ts` | New | Refreshes the Supabase session and protects routes using the current Next.js 16 convention. |
| `app/login/page.tsx` | New | Signs desk users in and surfaces clear authentication errors. |
| `app/actions/*` | New | Performs authenticated server-side desk reads and mutations. |
| `lib/ration-desk.ts` | Changed | Keeps pure business rules usable for tests while persistent actions use Postgres transactions. |
| `app/page.tsx`, `app/stock/page.tsx`, `app/distribution/page.tsx`, `app/report/page.tsx` | Changed | Reads/writes the shared database instead of localStorage and exposes allowed navigation/actions. |
| `.env.example` | Changed | Documents Supabase URL and publishable key placeholders only. |
| `tests/*` and `supabase/tests/*` | New/changed | Covers business behavior, session/access checks, and database RLS policies. |

## 3. Data
Use normalized records so duplicate CNICs, inventory bounds, and ration history are enforced by PostgreSQL. Proposed tables: `profiles` keyed to `auth.users`, `families` with unique CNIC and assigned area/status, one `inventory` row per item, `rations` with date and globally unique slip sequence, and `ration_items` with the package quantities for each successful distribution. A transaction/RPC locks the family and inventory rows, validates the 30-full-day restriction and stock, deducts all items, and inserts the slip/history atomically.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `createClient` (server) | Current request cookies | Authenticated Supabase server client | AUTH1-AUTH3 |
| `refreshSession` in `proxy.ts` | Next.js request | Refreshed cookies and protected-route redirect | AUTH1, AUTH3 |
| `distribute_ration` RPC | Family CNIC and distribution date | Slip, package, or a clear refusal | DB2 |
| `get_monthly_report` query/action | Selected month | Distribution count, full area/item counts, eligible unserved families | DB3 |

## 5. Screens
- Public route: sign-in screen only (and any approved password recovery route).
- Protected routes: families, stock, distribution, and monthly report, all available only after valid sign-in.
- Role-specific controls appear only when allowed, while the same permission is enforced server-side and in RLS.
- Sign-out is available on every protected screen.
- The app reports missing Supabase configuration clearly and does not pretend that localStorage is cloud storage.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| Database constraints and atomic distribution transaction | DB1, DB2 | `supabase/tests/` plus `tests/` |
| RLS denies anonymous and wrong-role reads/writes | DB4, AUTH2 | `supabase/tests/` |
| Protected route redirects without a valid session | AUTH3 | `tests/` or auth route checks |
| Sign-in, session refresh, and sign-out | AUTH1, AUTH4 | `tests/` and manual browser check |
| Role-specific action permissions | AUTH2 | `supabase/tests/` and server action tests |
| Database-backed monthly report | DB3 | `tests/` |

## 7. Risks
- Existing pages rely on localStorage and synchronous desk methods; database-backed operations need clear async boundaries and must not appear successful before the database confirms them.
- Race-safe distribution and slip numbering must be implemented in a transaction/RPC, not as separate browser requests.
- Role metadata editable by an end user cannot be trusted for authorization; RLS must use a protected role source.
- The Supabase project's region, environment values, auth settings, and first supervisor provisioning must be configured before live testing.
- Family CNIC and phone values are sensitive personal data; only fictional data should be used during setup and testing.
