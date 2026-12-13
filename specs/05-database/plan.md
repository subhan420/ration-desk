# Plan: Supabase Database Setup

- Spec: specs/05-database/spec.md

## 1. Approach
Use Supabase Postgres as the shared source of truth. Normalize desk records, enforce constraints in the database, and use narrowly scoped RPCs for writes. Distribution runs in one transaction with row locks so stock deductions, history, and sequential slips succeed or fail together. Enable RLS and explicit privileges on every exposed table. Start with empty inventory and clear the old browser key without importing it. Authentication and role policies are specified in Feature 06.

## 2. Files
| File | What it does |
|---|---|
| `supabase/migrations/*.sql` | Defines desk tables, constraints, zero-stock rows, transaction RPCs, grants, and RLS. |
| `lib/db.ts` | Server-only Supabase database access; called by Server Actions, never imported by client pages. |
| `app/actions/desk.ts` | Server Action boundary for client-side screens. |
| `app/page.tsx`, `app/stock/page.tsx`, `app/distribution/page.tsx`, `app/report/page.tsx` | Use shared database records instead of browser storage. |
| `components/clear-local-data.tsx` | Removes the agreed legacy localStorage key. |
| `.env.example`, `.env.local` | Public template and ignored local project settings. |
| `README.md` | Documents project and migration setup. |

## 3. Data model
Use profiles, families, inventory, stock receipts, distribution records, ration item lines, and a desk-wide sequential slip counter. Constraints enforce unique CNICs, valid fields, nonnegative stock, and valid item/unit values. The migration seeds only five zero-quantity inventory rows and a zeroed slip counter.

## 4. Database operations
`register_family` validates and stores a family; `add_stock` updates inventory and receipt history; `resolve_family_review` saves a supervisor decision; `distribute_ration` either returns a refusal or atomically records the slip/package and deducts stock. Monthly report queries aggregate persisted distributions and eligible unserved families.

## 5. Test plan
Verify schema constraints and zero-data migration (DB1, DB5, MIG1); atomic distribution and slip sequence under failure/concurrency (DB2); report month scoping and current eligible status (DB3); RLS for anonymous and authorized sessions (DB4, coordinated with Feature 06); and localStorage removal without upload (MIG1).

## 6. Risks and dependencies
- Feature 06 configures identities and roles before authorized workflows can be exercised.
- A Supabase project URL/key and applied migration are required for live verification.
- Use fictional records during setup; family CNIC and phone values are sensitive.
