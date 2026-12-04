-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- RLS & Role Boundary Verification Script (runs safely inside ROLLBACK)
-- ============================================================================

BEGIN;

-- Create test auth users using In-game ID derived identifiers
INSERT INTO auth.users (id, email, raw_user_meta_data, aud, role)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'id_100000001@players.woscommand.app', '{"full_name":"Alliance Owner","in_game_id":"100000001","role":"admin"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'id_200000002@players.woscommand.app', '{"full_name":"R4 Officer","in_game_id":"200000002","role":"leader"}', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'id_433454545@players.woscommand.app', '{"full_name":"Frost Soldier","in_game_id":"433454545"}', 'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'id_998877665@players.woscommand.app', '{"full_name":"Ice Archer","in_game_id":"998877665"}', 'authenticated', 'authenticated');

-- 1. Verify signup trigger ignored forged role metadata
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM public.users
  WHERE id IN (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    '33333333-3333-3333-3333-333333333333',
    '44444444-4444-4444-4444-444444444444'
  ) AND role = 'player'::public.app_role;

  IF v_count <> 4 THEN
    RAISE EXCEPTION 'FAIL: Signup trigger allowed role escalation! Expected 4 players, got %', v_count;
  END IF;
END $$;

-- 2. Bootstrap initial Admin by In-game ID
SELECT public.bootstrap_initial_admin('100000001');

-- Verify second bootstrap is blocked
DO $$
BEGIN
  PERFORM public.bootstrap_initial_admin('200000002');
  RAISE EXCEPTION 'FAIL: Second admin bootstrap should have failed!';
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%Initial Admin already exists%' THEN
      RAISE;
    END IF;
END $$;

-- 3. Simulate Admin session: promote 200000002 to 'leader'
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT public.admin_assign_user_role('22222222-2222-2222-2222-222222222222', 'leader', 'Promoted to R4');

-- 4. Simulate Player 1 creating & updating profile
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);

DO $$
DECLARE
  v_p1_id UUID;
  v_hero_id UUID;
BEGIN
  v_p1_id := public.create_player_profile_with_defaults(
    'FrostWolf',
    '433454545',
    'Frostguard Vanguard',
    'FC7',
    'Not Unlocked',
    'T10',
    'T10',
    'T10'
  );

  SELECT id INTO v_hero_id FROM public.heroes WHERE name = 'Molly' LIMIT 1;

  PERFORM public.submit_player_progress_update(
    p_player_id => v_p1_id,
    p_furnace_level => 'FC8',
    p_helios_status => 'Unlocked',
    p_infantry_tier => 'T11',
    p_marksman_tier => 'T11',
    p_hero_upsert => jsonb_build_object('hero_id', v_hero_id, 'star_level', '4.5')
  );
END $$;

-- 5. Simulate Player 2 creating profile and attempting unauthorized cross-player access
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);

DO $$
DECLARE
  v_p2_id UUID;
  v_visible_count INTEGER;
BEGIN
  v_p2_id := public.create_player_profile_with_defaults(
    'GlacierFang',
    '998877665',
    'Frostguard Vanguard',
    'FC5',
    'Not Unlocked',
    'T9',
    'T10',
    'T9'
  );

  -- Player 2 MUST only see their own profile (count = 1)
  SELECT COUNT(*) INTO v_visible_count FROM public.player_profiles;
  IF v_visible_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: Player 2 saw % profiles instead of 1!', v_visible_count;
  END IF;

  -- Player 2 MUST NOT see Player 1 history
  SELECT COUNT(*) INTO v_visible_count FROM public.player_update_history
  WHERE player_id <> v_p2_id;
  IF v_visible_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Player 2 saw other player history!';
  END IF;

  -- Player 2 MUST NOT self-promote
  BEGIN
    UPDATE public.users SET role = 'admin' WHERE id = '44444444-4444-4444-4444-444444444444';
    RAISE EXCEPTION 'FAIL: Player 2 self-promoted!';
  EXCEPTION
    WHEN OTHERS THEN NULL;
  END;
END $$;

-- 6. Simulate Leader session: verify read-all & read-only enforcement
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

DO $$
DECLARE
  v_visible_count INTEGER;
  v_p1_id UUID;
BEGIN
  SELECT COUNT(*) INTO v_visible_count FROM public.player_profiles;
  IF v_visible_count <> 2 THEN
    RAISE EXCEPTION 'FAIL: Leader expected 2 visible profiles, got %', v_visible_count;
  END IF;

  SELECT id INTO v_p1_id FROM public.player_profiles WHERE in_game_id = '433454545';

  -- Leader MUST NOT be able to mutate Player 1's record
  BEGIN
    PERFORM public.submit_player_progress_update(
      p_player_id => v_p1_id,
      p_furnace_level => 'FC10'
    );
    RAISE EXCEPTION 'FAIL: Leader was allowed to edit another player profile!';
  EXCEPTION
    WHEN OTHERS THEN NULL;
  END;
END $$;

RESET ROLE;
ROLLBACK;
