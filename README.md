# Ration Desk

<!-- Fill this in at the end. Keep it short. -->

**Live app:** (your Vercel link)

## What it does
Ration Desk registers families, tracks ration stock, records distributions, and produces monthly reports.
Desk records are shared through Supabase. Staff sign in with invited Volunteer or Supervisor accounts.

## Features
- [ ] Feature 1: Families
- [ ] Feature 2: Stock
- [ ] Feature 3: Distribution day
- [ ] Feature 4: Monthly report
- [ ] Change 1
- [ ] Change 2
- [ ] Feature 5: Supabase database setup
- [ ] Feature 6: Authentication and authorization

## How to run it
```
npm install
npm run dev
```
Then open http://localhost:3000

## Supabase setup
1. Create a Supabase project and copy its Project URL and publishable key into a local `.env.local` file using `.env.example` as the template.
2. Run `supabase/migrations/20261212000100_ration_desk.sql` in the Supabase SQL Editor. It creates an empty inventory and does not import old browser data.
3. In Supabase Auth settings, disable public sign-ups and set the app's Site URL and redirect URLs to include `http://localhost:3000/auth/callback` and the deployed app callback.
4. Invite desk users from Supabase Auth. Invited users start as Volunteers. To assign a Supervisor, run this in the SQL Editor after replacing the email:

   ```sql
   update public.profiles as p
   set role = 'supervisor'
   from auth.users as u
   where p.user_id = u.id and u.email = 'supervisor@example.com';
   ```

5. Copy the same two Supabase public settings into the deployment environment before deploying.

The app removes its previous `ration-desk-data` localStorage entry and never uploads it. Use fictional records while setting up the new cloud database.

## How to run the tests
```
npm test
```

## Made by
Your name, roll no. SMIT BootCamp 8.0
