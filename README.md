# Ration Desk

<!-- Fill this in at the end. Keep it short. -->

**Live app:** (your Vercel link)

## What it does
Ration Desk registers families, tracks ration stock, records distributions, and produces monthly reports.
Desk records are shared through Supabase. Volunteers can create accounts; Supervisors are invited and assigned that role by a trusted administrator.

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
3. In Supabase Auth settings, allow new user sign-ups and set the app's Site URL and redirect URLs to include `http://localhost:3000/auth/callback` and `https://ration-desk-coral.vercel.app/auth/callback`.
4. Run `supabase/migrations/20261213000100_public_volunteer_signup.sql` in the SQL Editor. New public sign-ups will receive Volunteer access automatically; the signup page has no role selector.
5. Run `supabase/migrations/20261213000200_volunteer_family_scope.sql` in the SQL Editor. This gives Volunteers one account-owned family and a ration countdown, and limits stock, distribution, review, and reports to Supervisors.
6. To create a Supervisor, invite their email from Supabase Auth. Then assign their role in the SQL Editor after replacing the email:

   ```sql
   update public.profiles as p
   set role = 'supervisor'
   from auth.users as u
   where p.user_id = u.id and u.email = 'supervisor@example.com';
   ```

7. Copy the same two Supabase public settings into the Vercel Production environment and redeploy.

The app removes its previous `ration-desk-data` localStorage entry and never uploads it. Use fictional records while setting up the new cloud database.

## How to run the tests
```
npm test
```

## Made by
Your name, roll no. SMIT BootCamp 8.0
