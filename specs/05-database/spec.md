# Spec: Supabase Database Setup

- Feature: Optional level 2 — Supabase database
- Branch: feature/05-database
- Status: Specified; implementation drafted, project connection pending

## 1. Goal
Persist Ration Desk families, stock, distributions, slip numbers, and reports in a new empty Supabase Postgres database.

## 2. User stories
- As a desk worker, I want desk records shared and saved in the cloud so the team sees consistent data across sessions.
- As a desk worker, I want a failed ration handover to leave stock, history, and slip numbering unchanged.

## 3. Rules
- DB1: Supabase Postgres is the durable source of truth for families, stock, distribution records, and slip numbering.
- DB2: A successful distribution updates inventory, ration history, and its slip number atomically; a refusal changes none of them.
- DB3: Monthly reports use saved distribution history and family records, count each distribution, use current eligible status for unserved families, and zero-fill areas/items.
- DB4: Every exposed table has RLS and explicit privileges. Anonymous access is denied; authorized desk access is scoped by the authorization feature.
- DB5: Project URL and publishable key are configured by environment variables. A service-role secret is never exposed to the browser or committed.
- MIG1: Start with an empty cloud database, remove the existing `ration-desk-data` localStorage key, and do not import its records.

## 4. Acceptance criteria
- DB1-a: Given a saved family or stock change, when another authorized session loads the desk, then it sees the same record/quantity.
- DB1-b: Given a successful distribution, when another authorized session loads history and stock, then it sees the saved slip and deducted inventory.
- DB2-a: Given insufficient stock, when distribution is refused, then stock, history, and slip sequence remain unchanged.
- DB2-b: Given two concurrent requests for the same family, when both reach the database, then no more than one succeeds within the service restriction.
- DB3-a: Given records in multiple months, when a month is selected, then the report includes only that month, counts each distribution, and zero-fills every area and item.
- DB3-b: Given a family currently marked eligible with no distribution in the selected month, when the report loads, then the family appears as not served.
- DB4-a: Given an anonymous request, when it accesses an exposed desk table, then RLS denies the request.
- DB5-a: Given missing Supabase environment values, when the app opens, then it explains setup without crashing or claiming records are saved.
- MIG1-a: Given an existing `ration-desk-data` browser entry, when the app loads, then it removes the key and uploads no records.
- MIG1-b: Given the migration is applied, when the database is inspected, then it contains no family data and starts with zero quantity for each stock item.

## 5. Edge cases
- Concurrent distribution requests must lock relevant rows and commit or roll back as a single transaction.
- Slip numbers continue across the desk; the displayed date segment is based on distribution date.
- Local development without credentials must not fall back to localStorage.
- Database errors must not leave partial inventory or history updates.

## 6. Not included
- Sign-in UI, invitation management, or role-specific user experience (Feature 06).
- Importing existing localStorage data.
- Multiple organizations/tenants or public access to desk data.

## 7. Dependencies
Feature 06 supplies authenticated identities and the Volunteer/Supervisor access rules. Database RLS remains the enforcement boundary for access to these tables.
