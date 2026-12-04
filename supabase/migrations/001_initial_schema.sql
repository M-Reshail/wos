-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Migration 001: Core Schema, Enums, Constraints, and Performance Indexes
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Controlled Enum Types (never use floating-point numbers for hero star levels)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'leader', 'player');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.helios_state AS ENUM ('Not Unlocked', 'Unlocked');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.troop_category AS ENUM ('Infantry', 'Lancer', 'Marksman');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.hero_star_level AS ENUM (
    '3 Stars',
    '4 Stars',
    '4.1',
    '4.2',
    '4.3',
    '4.4',
    '4.5',
    '4.6',
    '4.7',
    '4.8',
    '4.9',
    '5 Stars'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 1. Users (Application accounts linked 1:1 to auth.users, keyed by In-game ID)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  in_game_id TEXT NOT NULL CHECK (in_game_id ~ '^[A-Za-z0-9_-]{3,32}$'),
  email TEXT NOT NULL,
  full_name TEXT,
  role public.app_role NOT NULL DEFAULT 'player',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_in_game_id_unique
  ON public.users (lower(trim(in_game_id)));

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
  ON public.users (lower(trim(email)));

CREATE INDEX IF NOT EXISTS idx_users_role
  ON public.users (role);

-- ============================================================================
-- 2. Reference Catalogs (Extensible without schema changes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.furnace_levels (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.troop_tiers (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.alliance_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  alliance_name TEXT NOT NULL DEFAULT 'Frostguard Vanguard',
  alliance_tag TEXT NOT NULL DEFAULT 'FGV',
  server_state TEXT NOT NULL DEFAULT 'State 2977',
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. Player Profiles (1 current record per member, optional 1:1 user link)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE SET NULL,
  player_name TEXT NOT NULL CHECK (char_length(trim(player_name)) BETWEEN 2 AND 50),
  in_game_id TEXT NOT NULL CHECK (in_game_id ~ '^[A-Za-z0-9_-]{3,32}$'),
  alliance_name TEXT NOT NULL DEFAULT '' CHECK (char_length(trim(alliance_name)) = 0 OR char_length(trim(alliance_name)) BETWEEN 2 AND 60),
  furnace_level TEXT NOT NULL REFERENCES public.furnace_levels(code) ON UPDATE CASCADE,
  helios_status public.helios_state NOT NULL DEFAULT 'Not Unlocked',
  avatar_url TEXT CHECK (
    avatar_url IS NULL
    OR avatar_url = ''
    OR avatar_url ~ '^https?://'
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent duplicate in-game IDs regardless of whitespace/casing
CREATE UNIQUE INDEX IF NOT EXISTS idx_player_profiles_in_game_id_unique
  ON public.player_profiles (lower(trim(in_game_id)));

-- Fast search & directory sorting indexes for hundreds/thousands of members
CREATE INDEX IF NOT EXISTS idx_player_profiles_name_trgm
  ON public.player_profiles USING gin (player_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_player_profiles_in_game_id_trgm
  ON public.player_profiles USING gin (in_game_id gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_player_profiles_furnace
  ON public.player_profiles (furnace_level);

CREATE INDEX IF NOT EXISTS idx_player_profiles_helios
  ON public.player_profiles (helios_status);

CREATE INDEX IF NOT EXISTS idx_player_profiles_updated_at
  ON public.player_profiles (updated_at DESC);

-- ============================================================================
-- 4. Heroes Catalog (Maintained dynamically as game adds new heroes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.heroes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  generation INTEGER NOT NULL DEFAULT 1 CHECK (generation BETWEEN 1 AND 50),
  hero_class public.troop_category NOT NULL,
  rarity TEXT NOT NULL DEFAULT 'SSR' CHECK (rarity IN ('SSR', 'SR', 'R')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_heroes_name_unique
  ON public.heroes (lower(trim(name)));

CREATE INDEX IF NOT EXISTS idx_heroes_active_order
  ON public.heroes (is_active, generation, sort_order, name);

-- ============================================================================
-- 5. Player Heroes (Many-to-Many with controlled star enum)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_heroes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  hero_id UUID NOT NULL REFERENCES public.heroes(id) ON DELETE RESTRICT,
  star_level public.hero_star_level NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (player_id, hero_id)
);

CREATE INDEX IF NOT EXISTS idx_player_heroes_player
  ON public.player_heroes (player_id);

CREATE INDEX IF NOT EXISTS idx_player_heroes_hero_star
  ON public.player_heroes (hero_id, star_level);

-- ============================================================================
-- 6. Player Troops (Infantry, Lancer, Marksman per player)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_troops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  troop_type public.troop_category NOT NULL,
  tier_code TEXT NOT NULL REFERENCES public.troop_tiers(code) ON UPDATE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (player_id, troop_type)
);

CREATE INDEX IF NOT EXISTS idx_player_troops_type_tier
  ON public.player_troops (troop_type, tier_code);

-- ============================================================================
-- 7. Player Update History (Append-only immutable diff + state snapshots)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_update_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL,
  changed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  changed_by_name TEXT NOT NULL DEFAULT 'System',
  field_category TEXT NOT NULL CHECK (
    field_category IN ('profile', 'furnace', 'troop', 'helios', 'hero')
  ),
  field_name TEXT NOT NULL,
  entity_id UUID,
  previous_value TEXT,
  new_value TEXT,
  previous_snapshot JSONB,
  new_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_history_player_created
  ON public.player_update_history (player_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_history_created_at
  ON public.player_update_history (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_history_batch_id
  ON public.player_update_history (batch_id);

-- ============================================================================
-- 8. Role Assignments (Immutable Admin audit log)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.role_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  previous_role public.app_role,
  new_role public.app_role NOT NULL,
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_role_assignments_user_created
  ON public.role_assignments (user_id, created_at DESC);

-- ============================================================================
-- 9. Profile Claim Tokens (Secure anti-hijack profile linking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profile_claim_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_claim_tokens_player
  ON public.profile_claim_tokens (player_id);
