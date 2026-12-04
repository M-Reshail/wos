-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Migration 005: Allow empty Alliance Name until player sets it
-- ============================================================================

ALTER TABLE public.player_profiles
  ALTER COLUMN alliance_name SET DEFAULT '';

DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  SELECT conname INTO v_constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.player_profiles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%alliance_name%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.player_profiles DROP CONSTRAINT %I', v_constraint_name);
  END IF;
END $$;

ALTER TABLE public.player_profiles
  ADD CONSTRAINT player_profiles_alliance_name_check
  CHECK (char_length(trim(alliance_name)) = 0 OR char_length(trim(alliance_name)) BETWEEN 2 AND 60);

CREATE OR REPLACE FUNCTION public.create_player_profile_with_defaults(
  p_player_name TEXT,
  p_in_game_id TEXT,
  p_alliance_name TEXT DEFAULT '',
  p_furnace_level TEXT DEFAULT 'FC1',
  p_helios_status public.helios_state DEFAULT 'Not Unlocked',
  p_infantry_tier TEXT DEFAULT 'T9',
  p_lancer_tier TEXT DEFAULT 'T9',
  p_marksman_tier TEXT DEFAULT 'T9',
  p_avatar_url TEXT DEFAULT NULL,
  p_for_user_id UUID DEFAULT NULL,
  p_unlinked BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role public.app_role;
  v_actor_name TEXT;
  v_target_user_id UUID;
  v_profile_id UUID;
  v_batch_id UUID := gen_random_uuid();
  v_snapshot JSONB;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT role, COALESCE(NULLIF(trim(full_name), ''), in_game_id)
  INTO v_actor_role, v_actor_name
  FROM public.users
  WHERE id = v_actor_id AND is_active = true;

  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Account is inactive or missing.';
  END IF;

  IF p_unlinked THEN
    IF v_actor_role <> 'admin'::public.app_role THEN
      RAISE EXCEPTION 'Only an Admin can create an unlinked player record.';
    END IF;
    v_target_user_id := NULL;
  ELSIF p_for_user_id IS NOT NULL AND p_for_user_id <> v_actor_id THEN
    IF v_actor_role <> 'admin'::public.app_role THEN
      RAISE EXCEPTION 'Only an Admin can create a profile for another user.';
    END IF;
    v_target_user_id := p_for_user_id;
  ELSE
    v_target_user_id := v_actor_id;
  END IF;

  IF v_target_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.player_profiles WHERE user_id = v_target_user_id
  ) THEN
    RAISE EXCEPTION 'This account already has an associated player profile.';
  END IF;

  INSERT INTO public.player_profiles (
    user_id,
    player_name,
    in_game_id,
    alliance_name,
    furnace_level,
    helios_status,
    avatar_url
  )
  VALUES (
    v_target_user_id,
    trim(p_player_name),
    trim(p_in_game_id),
    trim(COALESCE(p_alliance_name, '')),
    p_furnace_level,
    p_helios_status,
    NULLIF(trim(COALESCE(p_avatar_url, '')), '')
  )
  RETURNING id INTO v_profile_id;

  INSERT INTO public.player_troops (player_id, troop_type, tier_code)
  VALUES
    (v_profile_id, 'Infantry'::public.troop_category, p_infantry_tier),
    (v_profile_id, 'Lancer'::public.troop_category, p_lancer_tier),
    (v_profile_id, 'Marksman'::public.troop_category, p_marksman_tier);

  v_snapshot := public.get_player_snapshot(v_profile_id);

  INSERT INTO public.player_update_history (
    player_id,
    batch_id,
    changed_by,
    changed_by_name,
    field_category,
    field_name,
    previous_value,
    new_value,
    previous_snapshot,
    new_snapshot
  )
  VALUES (
    v_profile_id,
    v_batch_id,
    v_actor_id,
    v_actor_name,
    'profile',
    'Profile Created',
    NULL,
    format('Furnace %s | %s / %s / %s | Helios: %s', p_furnace_level, p_infantry_tier, p_lancer_tier, p_marksman_tier, p_helios_status::TEXT),
    NULL,
    v_snapshot
  );

  RETURN v_profile_id;
END;
$$;
