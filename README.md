# Whiteout Survival — Alliance Member Management System

A production-ready **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Supabase (Auth & PostgreSQL RLS)** web application for tracking Whiteout Survival alliance members, heroes, star levels, troop tiers, Helios unlock status, furnace progression, and immutable update histories.

## Key Features

- **Strict 3-Tier Role-Based Access Control (RLS + Server Enforcement)**
  - **Admin (Owner)**: Full member CRUD, user account management, Leader role authorization/revocation, extensible Hero/Troop/Furnace catalogs, and alliance settings. Only the initial owner receives Admin privileges.
  - **Leader**: Read-only access to the complete member directory, multi-filter search by player name or in-game ID, individual progression histories, alliance statistics/rankings, and side-by-side member comparison.
  - **Player**: Self-service profile creation or secure token-based claiming, self-update of furnace level, heroes, troop tiers, and Helios status, self-only profile search, and personal progression timeline.
- **Controlled Hero Star Enum & Extensible Catalog**
  - Exact star levels (`3 Stars`, `4 Stars`, `4.1`–`4.9`, `5 Stars`) stored as PostgreSQL enums—never floating-point numbers.
  - Admins can add new heroes, troop tiers (`T12+`), and furnace levels (`FC11+`) from System Settings without modifying the database schema.
- **Atomic Update & Immutable Progression History**
  - Every player update executes transactionally via `submit_player_progress_update`, updating the single current profile while appending field-level diffs (`previous_value` → `new_value`) and full JSONB state snapshots (`previous_snapshot` / `new_snapshot`) to `player_update_history`.
  - Updates reflect immediately in the Leader Dashboard.
- **Anti-Hijack Profile Claiming**
  - Unlinked profiles pre-created by an Admin can only be claimed using both the exact `in_game_id` and a single-use SHA-256 hashed Claim Code (`WOS-XXXX-XXXX`) or via direct Admin linking.

## Project Structure

- `src/app/(auth)/` — Login, Registration, Forgot Password, Reset Password, and Auth Server Actions
- `src/app/(app)/player/` — Player Profile, Onboarding/Claiming, Heroes Roster, Troops & Helios, and History
- `src/app/(app)/dashboard/` — Leader Overview, Searchable Member Directory, Member Detail, History Feed, Statistics & Rankings, and Player Comparison
- `src/app/(app)/admin/` — User Management, Leader Permissions & Audit Trail, System Settings
- `src/lib/` — Supabase SSR clients, server-side role/session guards, Zod validators, domain helpers, and service queries
- `supabase/migrations/` — Ordered SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions_triggers.sql`)
- `supabase/seed.sql` — Furnace levels (`Lv.1`–`Lv.30`, `FC1`–`FC10`), Troop tiers (`T9`–`T11`), and Whiteout Survival Hero catalog
- `supabase/tests/rls_verification.sql` — Transactional SQL verification suite for Admin, Leader, and Player RLS boundaries
- `docs/` — [`ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`DEPLOYMENT.md`](docs/DEPLOYMENT.md)

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template and add your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
3. Run SQL migrations (`001` → `002` → `003`) and `supabase/seed.sql` in your Supabase SQL Editor (detailed in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Register the initial owner account using their **In-game User ID** and password at `/register` (make sure **Confirm email** is disabled in Supabase Auth -> Providers -> Email), then bootstrap Admin privileges:
   ```bash
   npm run bootstrap:admin -- --in-game-id 433454545
   ```

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build production bundle
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check (`tsc --noEmit`)
- `npm run test` — Run Vitest unit & RBAC validation test suite
- `npm run bootstrap:admin -- --in-game-id <id>` — Promote the initial system owner once
