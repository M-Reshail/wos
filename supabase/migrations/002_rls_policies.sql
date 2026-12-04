-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Migration 002: Row Level Security (RLS) Helpers & Policies
-- ============================================================================

-- Helper functions run as SECURITY DEFINER with locked search_path
-- to avoid infinite RLS recursion when checking public.users.role.
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.role
  FROM public.users u
  WHERE u.id = auth.uid()
    AND u.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin'::public.app_role, false);
$$;

CREATE OR REPLACE FUNCTION public.is_leader_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    public.current_user_role() IN ('admin'::public.app_role, 'leader'::public.app_role),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_leader_or_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_leader_or_admin() TO authenticated;

-- ============================================================================
-- Enable RLS on ALL tables
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.furnace_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.troop_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alliance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.heroes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_heroes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_troops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_update_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_claim_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. public.users policies
-- ============================================================================
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin"
  ON public.users FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "users_update_own_safe" ON public.users;
CREATE POLICY "users_update_own_safe"
  ON public.users FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- No direct client inserts or deletes on public.users (managed by auth trigger)

-- ============================================================================
-- 2. Reference Catalogs (Read for authenticated, Write for Admin only)
-- ============================================================================
DROP POLICY IF EXISTS "furnace_levels_select_auth" ON public.furnace_levels;
CREATE POLICY "furnace_levels_select_auth"
  ON public.furnace_levels FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "furnace_levels_admin_all" ON public.furnace_levels;
CREATE POLICY "furnace_levels_admin_all"
  ON public.furnace_levels FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "troop_tiers_select_auth" ON public.troop_tiers;
CREATE POLICY "troop_tiers_select_auth"
  ON public.troop_tiers FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "troop_tiers_admin_all" ON public.troop_tiers;
CREATE POLICY "troop_tiers_admin_all"
  ON public.troop_tiers FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "alliance_settings_select_auth" ON public.alliance_settings;
CREATE POLICY "alliance_settings_select_auth"
  ON public.alliance_settings FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "alliance_settings_admin_all" ON public.alliance_settings;
CREATE POLICY "alliance_settings_admin_all"
  ON public.alliance_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "heroes_select_auth" ON public.heroes;
CREATE POLICY "heroes_select_auth"
  ON public.heroes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "heroes_admin_all" ON public.heroes;
CREATE POLICY "heroes_admin_all"
  ON public.heroes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 3. public.player_profiles policies
--    - Players can ONLY see/create/update their OWN profile
--    - Leaders can see ALL profiles (read-only for others)
--    - Admins have full CRUD
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_own_or_leadership" ON public.player_profiles;
CREATE POLICY "profiles_select_own_or_leadership"
  ON public.player_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_leader_or_admin());

DROP POLICY IF EXISTS "profiles_insert_own_or_admin" ON public.player_profiles;
CREATE POLICY "profiles_insert_own_or_admin"
  ON public.player_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      user_id = auth.uid()
      AND public.current_user_role() IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.player_profiles existing
        WHERE existing.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.player_profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.player_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.player_profiles;
CREATE POLICY "profiles_delete_admin"
  ON public.player_profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 4. public.player_heroes policies
-- ============================================================================
DROP POLICY IF EXISTS "player_heroes_select_own_or_leadership" ON public.player_heroes;
CREATE POLICY "player_heroes_select_own_or_leadership"
  ON public.player_heroes FOR SELECT
  TO authenticated
  USING (
    public.is_leader_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_heroes_insert_own_or_admin" ON public.player_heroes;
CREATE POLICY "player_heroes_insert_own_or_admin"
  ON public.player_heroes FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_heroes_update_own_or_admin" ON public.player_heroes;
CREATE POLICY "player_heroes_update_own_or_admin"
  ON public.player_heroes FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_heroes_delete_own_or_admin" ON public.player_heroes;
CREATE POLICY "player_heroes_delete_own_or_admin"
  ON public.player_heroes FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. public.player_troops policies
-- ============================================================================
DROP POLICY IF EXISTS "player_troops_select_own_or_leadership" ON public.player_troops;
CREATE POLICY "player_troops_select_own_or_leadership"
  ON public.player_troops FOR SELECT
  TO authenticated
  USING (
    public.is_leader_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_troops_insert_own_or_admin" ON public.player_troops;
CREATE POLICY "player_troops_insert_own_or_admin"
  ON public.player_troops FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_troops_update_own_or_admin" ON public.player_troops;
CREATE POLICY "player_troops_update_own_or_admin"
  ON public.player_troops FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "player_troops_delete_admin" ON public.player_troops;
CREATE POLICY "player_troops_delete_admin"
  ON public.player_troops FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 6. public.player_update_history policies (Append-only immutable log)
-- ============================================================================
DROP POLICY IF EXISTS "history_select_own_or_leadership" ON public.player_update_history;
CREATE POLICY "history_select_own_or_leadership"
  ON public.player_update_history FOR SELECT
  TO authenticated
  USING (
    public.is_leader_or_admin()
    OR EXISTS (
      SELECT 1 FROM public.player_profiles p
      WHERE p.id = player_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "history_insert_own_or_admin" ON public.player_update_history;
CREATE POLICY "history_insert_own_or_admin"
  ON public.player_update_history FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      changed_by = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.player_profiles p
        WHERE p.id = player_id AND p.user_id = auth.uid()
      )
    )
  );

-- Explicitly no UPDATE or DELETE policies: history rows can never be overwritten.

-- ============================================================================
-- 7. public.role_assignments policies (Immutable audit log)
-- ============================================================================
DROP POLICY IF EXISTS "role_assignments_select_own_or_admin" ON public.role_assignments;
CREATE POLICY "role_assignments_select_own_or_admin"
  ON public.role_assignments FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "role_assignments_insert_admin" ON public.role_assignments;
CREATE POLICY "role_assignments_insert_admin"
  ON public.role_assignments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 8. public.profile_claim_tokens policies (Admin management only)
-- ============================================================================
DROP POLICY IF EXISTS "claim_tokens_admin_all" ON public.profile_claim_tokens;
CREATE POLICY "claim_tokens_admin_all"
  ON public.profile_claim_tokens FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- Table & Schema Grants (required alongside RLS on Supabase projects)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT, UPDATE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.furnace_levels TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.troop_tiers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alliance_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.heroes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_heroes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_troops TO authenticated;
GRANT SELECT, INSERT ON public.player_update_history TO authenticated;
GRANT SELECT, INSERT ON public.role_assignments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_claim_tokens TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
