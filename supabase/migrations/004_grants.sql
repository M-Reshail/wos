-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Migration 004: Explicit Schema & Table Grants + Safe User Sync Backfill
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

-- Ensure any auth.users created before triggers/grants were completed exist in public.users
INSERT INTO public.users (id, in_game_id, email, full_name, role, is_active)
SELECT
  au.id,
  COALESCE(
    NULLIF(trim(COALESCE(au.raw_user_meta_data ->> 'in_game_id', '')), ''),
    NULLIF(regexp_replace(split_part(COALESCE(au.email, ''), '@', 1), '^id_', ''), ''),
    replace(au.id::TEXT, '-', '')
  ),
  COALESCE(au.email, ''),
  NULLIF(trim(COALESCE(au.raw_user_meta_data ->> 'full_name', '')), ''),
  'player'::public.app_role,
  true
FROM auth.users au
ON CONFLICT (id) DO NOTHING;
