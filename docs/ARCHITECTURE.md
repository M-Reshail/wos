# Architecture & Database Plan — Whiteout Survival Alliance Command

## Overview

Whiteout Survival Alliance Command is a full-stack Next.js (App Router) + TypeScript application backed by Supabase (Auth + PostgreSQL + Row Level Security) and deployed on Vercel.

## Technology Stack
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui
- **Backend**: Next.js Server Actions & Route Handlers (`src/app/api/*`, `src/app/*/actions.ts`)
- **Validation**: Zod (`src/lib/validators/`)
- **Database & Auth**: Supabase PostgreSQL + Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- **Authorization**: PostgreSQL Row Level Security (RLS) + server-side role verification

## Role Model & Access Boundaries

| Capability | Player | Leader | Admin (Owner) |
|---|---|---|---|
| Register / Login / Password Reset | Yes | Yes | Yes |
| Create / Claim Own Profile | Yes | Optional | Yes |
| Update Own Profile, Furnace, Troops, Helios, Heroes | Yes | Optional (own only) | Yes |
| View Own History & State Reconstruction | Yes | Optional (own only) | Yes |
| Search Own Profile | Yes (own only via RLS) | Yes (all members) | Yes (all members) |
| View Complete Member Directory & Stats | No | Yes (read-only) | Yes |
| Compare Members & View Rankings | No | Yes | Yes |
| Create / Edit / Delete Any Member Record | No | No | Yes |
| Assign / Revoke Leader Permissions | No | No | Yes |
| Manage User Accounts, Hero Catalog, Troop Tiers | No | No | Yes |

## Database Design (`supabase/migrations/`)

1. **`001_initial_schema.sql`**:
   - Controlled enums: `app_role`, `helios_state`, `troop_category`, `hero_star_level` (`'3 Stars'`, `'4 Stars'`, `'4.1'`..`'4.9'`, `'5 Stars'` — never floats).
   - Reference catalogs: `furnace_levels` (`Lv.1`..`Lv.30`, `FC1`..`FC10`), `troop_tiers` (`T9`, `T10`, `T11`), `alliance_settings`, `heroes`.
   - Member tables: `users`, `player_profiles`, `player_heroes`, `player_troops`.
   - Audit & Security tables: `player_update_history` (immutable diff rows + `previous_snapshot` / `new_snapshot` JSONB), `role_assignments`, `profile_claim_tokens` (SHA-256 single-use claim codes).
2. **`002_rls_policies.sql`**:
   - Enables RLS on all 11 tables with `SECURITY DEFINER` role helpers (`current_user_role()`, `is_admin()`, `is_leader_or_admin()`).
   - Enforces strict Player isolation (`user_id = auth.uid()`) and append-only `player_update_history` / `role_assignments`.
3. **`003_functions_triggers.sql`**:
   - `handle_new_auth_user()` forces `role = 'player'` on all signups.
   - `guard_users_sensitive_columns()` prevents direct role/status escalation.
   - `submit_player_progress_update()` executes updates inside a single transaction, computes diffs, and appends immutable history + snapshots.
   - `claim_player_profile()` securely binds unlinked profiles via Admin-issued single-use codes.
   - `bootstrap_initial_admin()` safely promotes the initial system owner once.
