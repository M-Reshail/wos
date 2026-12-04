# Deployment & Operations Guide

## 1. Prerequisites
- A [Supabase](https://supabase.com) project (PostgreSQL 15+)
- A [Vercel](https://vercel.com) account linked to your repository
- Node.js 20+ (tested on Node 24)

---

## 2. Supabase Database Setup

1. Create a new Supabase project and wait for provisioning to complete.
2. Open **SQL Editor** in the Supabase Dashboard (or use the Supabase CLI `supabase db push`).
3. Run the migration files in exact order:
   - [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_rls_policies.sql`](../supabase/migrations/002_rls_policies.sql)
   - [`supabase/migrations/003_functions_triggers.sql`](../supabase/migrations/003_functions_triggers.sql)
   - [`supabase/migrations/004_grants.sql`](../supabase/migrations/004_grants.sql) *(safe idempotent grants if tables were created before `002` included grants)*
   - [`supabase/migrations/005_optional_alliance_name.sql`](../supabase/migrations/005_optional_alliance_name.sql) *(allows leaving Alliance Name empty until the player enters it)*
4. Seed the reference data (Furnace levels `Lv.1`–`Lv.30` and `FC1`–`FC10`, Troop tiers `T9`–`T11`, default alliance settings, and the Whiteout Survival Hero catalog):
   - [`supabase/seed.sql`](../supabase/seed.sql)
5. *(Recommended)* Verify RLS and role isolation by running [`supabase/tests/rls_verification.sql`](../supabase/tests/rls_verification.sql) in the SQL Editor. It executes inside a transaction and rolls back all test rows automatically.

### Supabase Auth Configuration (In-game User ID Login)
Because members authenticate with their **In-game User ID + Password** (no email address required):
1. Open **Authentication -> Providers -> Email** in the Supabase Dashboard.
2. Ensure **Enable Email provider** is ON, and turn **Confirm email** **OFF** so newly registered In-game ID accounts sign in immediately without email verification.
3. Optional: In **Authentication -> URL Configuration**, set **Site URL** to `https://your-vercel-domain.vercel.app` (or `http://localhost:3000`).

---

## 3. Environment Variables

Copy `.env.example` to `.env.local` for local development and add the same variables in **Vercel Project Settings -> Environment Variables**:

| Variable | Exposure | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client + Server) | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client + Server) | Supabase anonymous/publishable key (enforced by RLS) |
| `NEXT_PUBLIC_SITE_URL` | Public (Client + Server) | Canonical URL for password reset & email links |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret (Server / CLI only)** | Used strictly by `scripts/bootstrap-admin.mjs` for initial owner setup; never exposed in browser bundles |

---

## 4. Initial Admin Account Setup

Self-registration ALWAYS creates a `player` account. Only the initial system owner can be promoted to `admin`, and promotion refuses to run if an Admin already exists.

1. Start the app (locally or on Vercel) and register the owner's **In-game User ID** and password at `/register`.
2. Promote that account using either method:
   - **Option A — CLI Script (from local terminal with `.env.local` containing `SUPABASE_SERVICE_ROLE_KEY`)**:
     ```bash
     npm run bootstrap:admin -- --in-game-id 433454545
     ```
   - **Option B — Supabase SQL Editor**:
     ```sql
     SELECT public.bootstrap_initial_admin('433454545');
     ```
3. Log out and log back in as the owner. You will be redirected into the Admin & Leader Command Center (`/dashboard` and `/admin/*`).
4. From `/admin/permissions`, you can authorize or revoke `Leader` access for trusted R4/R5 officers.

---

## 5. Vercel Deployment

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Confirm **Framework Preset** is `Next.js`.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (your production `https://...vercel.app` or custom domain), and `SUPABASE_SERVICE_ROLE_KEY` (server-only, never `NEXT_PUBLIC_`) to Vercel Environment Variables.
   - `SUPABASE_SERVICE_ROLE_KEY` stays strictly on the server and enables immediate In-game User ID signup without email confirmation as well as Admin temporary password resets in `/admin/users`. All standard queries and role checks run on user-scoped Supabase Auth + PostgreSQL RLS.
4. Trigger a production deploy (`vercel --prod` or git push).
5. Perform end-to-end verification across all three roles (`Player`, `Leader`, `Admin`).
