-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Migration 003: Triggers, Atomic History Engine, and Secure RPC Functions
-- ============================================================================

-- 1. Generic updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_player_profiles_updated_at ON public.player_profiles;
CREATE TRIGGER trg_player_profiles_updated_at
  BEFORE UPDATE ON public.player_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_heroes_updated_at ON public.heroes;
CREATE TRIGGER trg_heroes_updated_at
  BEFORE UPDATE ON public.heroes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_player_heroes_updated_at ON public.player_heroes;
CREATE TRIGGER trg_player_heroes_updated_at
  BEFORE UPDATE ON public.player_heroes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_player_troops_updated_at ON public.player_troops;
CREATE TRIGGER trg_player_troops_updated_at
  BEFORE UPDATE ON public.player_troops
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_alliance_settings_updated_at ON public.alliance_settings;
CREATE TRIGGER trg_alliance_settings_updated_at
  BEFORE UPDATE ON public.alliance_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Auth signup sync trigger (ALWAYS forces role = 'player')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_in_game_id TEXT;
  v_raw_local TEXT;
BEGIN
  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
  v_raw_local := split_part(COALESCE(NEW.email, ''), '@', 1);
  IF v_raw_local LIKE 'id\_%' ESCAPE '\' THEN
    v_raw_local := substring(v_raw_local FROM 4);
  END IF;

  v_in_game_id := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'in_game_id', '')), ''),
    NULLIF(v_raw_local, ''),
    replace(NEW.id::TEXT, '-', '')
  );

  INSERT INTO public.users (id, in_game_id, email, full_name, role, is_active)
  VALUES (
    NEW.id,
    v_in_game_id,
    COALESCE(NEW.email, ''),
    v_full_name,
    'player'::public.app_role,
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET in_game_id = COALESCE(NULLIF(public.users.in_game_id, ''), EXCLUDED.in_game_id),
      email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, public.users.full_name),
      updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 3. Prevent unauthorized role / status self-escalation
CREATE OR REPLACE FUNCTION public.guard_users_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    IF current_setting('app.allow_role_mutation', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Unauthorized modification of user role or active status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_users_sensitive_columns ON public.users;
CREATE TRIGGER trg_guard_users_sensitive_columns
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_users_sensitive_columns();

-- 4. Prevent regular players from reassigning profile user_id ownership
CREATE OR REPLACE FUNCTION public.guard_player_profile_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    IF NOT public.is_admin()
       AND current_setting('app.allow_profile_claim', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Only an Admin or a verified claim token can change profile ownership.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_player_profile_ownership ON public.player_profiles;
CREATE TRIGGER trg_guard_player_profile_ownership
  BEFORE UPDATE ON public.player_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_player_profile_ownership();

-- 5. Snapshot helper to reconstruct player state at any historical update
CREATE OR REPLACE FUNCTION public.get_player_snapshot(p_player_id UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'player_name', p.player_name,
    'in_game_id', p.in_game_id,
    'alliance_name', p.alliance_name,
    'furnace_level', p.furnace_level,
    'helios_status', p.helios_status::TEXT,
    'avatar_url', p.avatar_url,
    'troops', COALESCE(
      (
        SELECT jsonb_object_agg(pt.troop_type::TEXT, pt.tier_code ORDER BY pt.troop_type)
        FROM public.player_troops pt
        WHERE pt.player_id = p.id
      ),
      '{}'::jsonb
    ),
    'heroes', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'hero_id', ph.hero_id,
            'hero_name', h.name,
            'hero_class', h.hero_class::TEXT,
            'star_level', ph.star_level::TEXT
          )
          ORDER BY h.generation, h.sort_order, h.name
        )
        FROM public.player_heroes ph
        JOIN public.heroes h ON h.id = ph.hero_id
        WHERE ph.player_id = p.id
      ),
      '[]'::jsonb
    )
  )
  FROM public.player_profiles p
  WHERE p.id = p_player_id;
$$;

REVOKE ALL ON FUNCTION public.get_player_snapshot(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_player_snapshot(UUID) TO authenticated;

-- 6. Atomic Profile Creation with Default Troops & Initial History Record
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

REVOKE ALL ON FUNCTION public.create_player_profile_with_defaults(TEXT, TEXT, TEXT, TEXT, public.helios_state, TEXT, TEXT, TEXT, TEXT, UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_player_profile_with_defaults(TEXT, TEXT, TEXT, TEXT, public.helios_state, TEXT, TEXT, TEXT, TEXT, UUID, BOOLEAN) TO authenticated;

-- 7. Atomic Player Progress Update & Immutable Diff History Engine
CREATE OR REPLACE FUNCTION public.submit_player_progress_update(
  p_player_id UUID,
  p_player_name TEXT DEFAULT NULL,
  p_in_game_id TEXT DEFAULT NULL,
  p_alliance_name TEXT DEFAULT NULL,
  p_furnace_level TEXT DEFAULT NULL,
  p_helios_status public.helios_state DEFAULT NULL,
  p_avatar_url TEXT DEFAULT NULL,
  p_clear_avatar BOOLEAN DEFAULT false,
  p_infantry_tier TEXT DEFAULT NULL,
  p_lancer_tier TEXT DEFAULT NULL,
  p_marksman_tier TEXT DEFAULT NULL,
  p_hero_upsert JSONB DEFAULT NULL,
  p_hero_remove_id UUID DEFAULT NULL,
  p_heroes JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role public.app_role;
  v_actor_name TEXT;
  v_profile public.player_profiles%ROWTYPE;
  v_prev_snapshot JSONB;
  v_new_snapshot JSONB;
  v_batch_id UUID := gen_random_uuid();
  v_changes_count INTEGER := 0;

  v_old_tier TEXT;
  v_hero_id UUID;
  v_new_star public.hero_star_level;
  v_old_star public.hero_star_level;
  v_hero_name TEXT;
  v_hero_item JSONB;
  v_kept_hero_ids UUID[] := ARRAY[]::UUID[];
  v_rec RECORD;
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

  SELECT *
  INTO v_profile
  FROM public.player_profiles
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player profile not found.';
  END IF;

  IF v_actor_role <> 'admin'::public.app_role AND v_profile.user_id IS DISTINCT FROM v_actor_id THEN
    RAISE EXCEPTION 'You are not authorized to update this player profile.';
  END IF;

  v_prev_snapshot := public.get_player_snapshot(p_player_id);

  -- Create temporary staging table for diffs within this transaction
  CREATE TEMP TABLE IF NOT EXISTS _pending_history_diffs (
    field_category TEXT NOT NULL,
    field_name TEXT NOT NULL,
    entity_id UUID,
    previous_value TEXT,
    new_value TEXT
  ) ON COMMIT DROP;
  TRUNCATE _pending_history_diffs;

  -- Profile basic info
  IF p_player_name IS NOT NULL AND trim(p_player_name) IS DISTINCT FROM v_profile.player_name THEN
    UPDATE public.player_profiles SET player_name = trim(p_player_name) WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('profile', 'Player Name', NULL, v_profile.player_name, trim(p_player_name));
  END IF;

  IF p_in_game_id IS NOT NULL AND trim(p_in_game_id) IS DISTINCT FROM v_profile.in_game_id THEN
    UPDATE public.player_profiles SET in_game_id = trim(p_in_game_id) WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('profile', 'In-game ID', NULL, v_profile.in_game_id, trim(p_in_game_id));
  END IF;

  IF p_alliance_name IS NOT NULL AND trim(p_alliance_name) IS DISTINCT FROM v_profile.alliance_name THEN
    UPDATE public.player_profiles SET alliance_name = trim(p_alliance_name) WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('profile', 'Alliance', NULL, v_profile.alliance_name, trim(p_alliance_name));
  END IF;

  IF p_clear_avatar AND v_profile.avatar_url IS NOT NULL THEN
    UPDATE public.player_profiles SET avatar_url = NULL WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('profile', 'Profile Picture', NULL, 'Set', 'Removed');
  ELSIF p_avatar_url IS NOT NULL AND NULLIF(trim(p_avatar_url), '') IS DISTINCT FROM v_profile.avatar_url THEN
    UPDATE public.player_profiles SET avatar_url = NULLIF(trim(p_avatar_url), '') WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES (
      'profile',
      'Profile Picture',
      NULL,
      COALESCE(v_profile.avatar_url, 'None'),
      COALESCE(NULLIF(trim(p_avatar_url), ''), 'None')
    );
  END IF;

  -- Furnace level
  IF p_furnace_level IS NOT NULL AND p_furnace_level IS DISTINCT FROM v_profile.furnace_level THEN
    UPDATE public.player_profiles SET furnace_level = p_furnace_level WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('furnace', 'Furnace', NULL, v_profile.furnace_level, p_furnace_level);
  END IF;

  -- Helios status
  IF p_helios_status IS NOT NULL AND p_helios_status IS DISTINCT FROM v_profile.helios_status THEN
    UPDATE public.player_profiles SET helios_status = p_helios_status WHERE id = p_player_id;
    INSERT INTO _pending_history_diffs VALUES ('helios', 'Helios', NULL, v_profile.helios_status::TEXT, p_helios_status::TEXT);
  END IF;

  -- Troops (Infantry, Lancer, Marksman)
  IF p_infantry_tier IS NOT NULL THEN
    SELECT tier_code INTO v_old_tier FROM public.player_troops WHERE player_id = p_player_id AND troop_type = 'Infantry'::public.troop_category;
    IF v_old_tier IS DISTINCT FROM p_infantry_tier THEN
      INSERT INTO public.player_troops (player_id, troop_type, tier_code)
      VALUES (p_player_id, 'Infantry'::public.troop_category, p_infantry_tier)
      ON CONFLICT (player_id, troop_type) DO UPDATE SET tier_code = EXCLUDED.tier_code, updated_at = now();
      INSERT INTO _pending_history_diffs VALUES ('troop', 'Infantry', NULL, COALESCE(v_old_tier, 'Unset'), p_infantry_tier);
    END IF;
  END IF;

  IF p_lancer_tier IS NOT NULL THEN
    SELECT tier_code INTO v_old_tier FROM public.player_troops WHERE player_id = p_player_id AND troop_type = 'Lancer'::public.troop_category;
    IF v_old_tier IS DISTINCT FROM p_lancer_tier THEN
      INSERT INTO public.player_troops (player_id, troop_type, tier_code)
      VALUES (p_player_id, 'Lancer'::public.troop_category, p_lancer_tier)
      ON CONFLICT (player_id, troop_type) DO UPDATE SET tier_code = EXCLUDED.tier_code, updated_at = now();
      INSERT INTO _pending_history_diffs VALUES ('troop', 'Lancer', NULL, COALESCE(v_old_tier, 'Unset'), p_lancer_tier);
    END IF;
  END IF;

  IF p_marksman_tier IS NOT NULL THEN
    SELECT tier_code INTO v_old_tier FROM public.player_troops WHERE player_id = p_player_id AND troop_type = 'Marksman'::public.troop_category;
    IF v_old_tier IS DISTINCT FROM p_marksman_tier THEN
      INSERT INTO public.player_troops (player_id, troop_type, tier_code)
      VALUES (p_player_id, 'Marksman'::public.troop_category, p_marksman_tier)
      ON CONFLICT (player_id, troop_type) DO UPDATE SET tier_code = EXCLUDED.tier_code, updated_at = now();
      INSERT INTO _pending_history_diffs VALUES ('troop', 'Marksman', NULL, COALESCE(v_old_tier, 'Unset'), p_marksman_tier);
    END IF;
  END IF;

  -- Single Hero Upsert
  IF p_hero_upsert IS NOT NULL THEN
    v_hero_id := (p_hero_upsert ->> 'hero_id')::UUID;
    v_new_star := (p_hero_upsert ->> 'star_level')::public.hero_star_level;

    SELECT name INTO v_hero_name FROM public.heroes WHERE id = v_hero_id;
    IF v_hero_name IS NULL THEN
      RAISE EXCEPTION 'Hero not found in catalog.';
    END IF;

    SELECT star_level INTO v_old_star FROM public.player_heroes WHERE player_id = p_player_id AND hero_id = v_hero_id;

    IF v_old_star IS DISTINCT FROM v_new_star THEN
      INSERT INTO public.player_heroes (player_id, hero_id, star_level)
      VALUES (p_player_id, v_hero_id, v_new_star)
      ON CONFLICT (player_id, hero_id) DO UPDATE SET star_level = EXCLUDED.star_level, updated_at = now();

      INSERT INTO _pending_history_diffs VALUES (
        'hero',
        v_hero_name,
        v_hero_id,
        COALESCE(v_old_star::TEXT, 'Not Owned'),
        v_new_star::TEXT
      );
    END IF;
  END IF;

  -- Single Hero Removal
  IF p_hero_remove_id IS NOT NULL THEN
    SELECT ph.star_level, h.name
    INTO v_old_star, v_hero_name
    FROM public.player_heroes ph
    JOIN public.heroes h ON h.id = ph.hero_id
    WHERE ph.player_id = p_player_id AND ph.hero_id = p_hero_remove_id;

    IF FOUND THEN
      DELETE FROM public.player_heroes WHERE player_id = p_player_id AND hero_id = p_hero_remove_id;
      INSERT INTO _pending_history_diffs VALUES ('hero', v_hero_name, p_hero_remove_id, v_old_star::TEXT, 'Removed');
    END IF;
  END IF;

  -- Full Heroes Array Sync (if provided)
  IF p_heroes IS NOT NULL THEN
    FOR v_hero_item IN SELECT * FROM jsonb_array_elements(p_heroes)
    LOOP
      v_hero_id := (v_hero_item ->> 'hero_id')::UUID;
      v_new_star := (v_hero_item ->> 'star_level')::public.hero_star_level;
      v_kept_hero_ids := array_append(v_kept_hero_ids, v_hero_id);

      SELECT name INTO v_hero_name FROM public.heroes WHERE id = v_hero_id;
      IF v_hero_name IS NULL THEN
        RAISE EXCEPTION 'Hero % not found in catalog.', v_hero_id;
      END IF;

      SELECT star_level INTO v_old_star FROM public.player_heroes WHERE player_id = p_player_id AND hero_id = v_hero_id;

      IF v_old_star IS DISTINCT FROM v_new_star THEN
        INSERT INTO public.player_heroes (player_id, hero_id, star_level)
        VALUES (p_player_id, v_hero_id, v_new_star)
        ON CONFLICT (player_id, hero_id) DO UPDATE SET star_level = EXCLUDED.star_level, updated_at = now();

        INSERT INTO _pending_history_diffs VALUES (
          'hero',
          v_hero_name,
          v_hero_id,
          COALESCE(v_old_star::TEXT, 'Not Owned'),
          v_new_star::TEXT
        );
      END IF;
    END LOOP;

    FOR v_rec IN
      SELECT ph.hero_id, ph.star_level, h.name
      FROM public.player_heroes ph
      JOIN public.heroes h ON h.id = ph.hero_id
      WHERE ph.player_id = p_player_id
        AND NOT (ph.hero_id = ANY (v_kept_hero_ids))
    LOOP
      DELETE FROM public.player_heroes WHERE player_id = p_player_id AND hero_id = v_rec.hero_id;
      INSERT INTO _pending_history_diffs VALUES ('hero', v_rec.name, v_rec.hero_id, v_rec.star_level::TEXT, 'Removed');
    END LOOP;
  END IF;

  SELECT COUNT(*) INTO v_changes_count FROM _pending_history_diffs;

  IF v_changes_count > 0 THEN
    UPDATE public.player_profiles SET updated_at = now() WHERE id = p_player_id;
    v_new_snapshot := public.get_player_snapshot(p_player_id);

    INSERT INTO public.player_update_history (
      player_id,
      batch_id,
      changed_by,
      changed_by_name,
      field_category,
      field_name,
      entity_id,
      previous_value,
      new_value,
      previous_snapshot,
      new_snapshot
    )
    SELECT
      p_player_id,
      v_batch_id,
      v_actor_id,
      v_actor_name,
      d.field_category,
      d.field_name,
      d.entity_id,
      d.previous_value,
      d.new_value,
      v_prev_snapshot,
      v_new_snapshot
    FROM _pending_history_diffs d;
  END IF;

  RETURN jsonb_build_object(
    'updated', v_changes_count > 0,
    'batch_id', v_batch_id,
    'changes_count', v_changes_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_player_progress_update(UUID, TEXT, TEXT, TEXT, TEXT, public.helios_state, TEXT, BOOLEAN, TEXT, TEXT, TEXT, JSONB, UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_player_progress_update(UUID, TEXT, TEXT, TEXT, TEXT, public.helios_state, TEXT, BOOLEAN, TEXT, TEXT, TEXT, JSONB, UUID, JSONB) TO authenticated;

-- 8. Admin Role Assignment (Player <-> Leader only; Admin stays exclusive to owner)
CREATE OR REPLACE FUNCTION public.admin_assign_user_role(
  p_target_user_id UUID,
  p_new_role public.app_role,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_old_role public.app_role;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the Admin can assign or revoke Leader permissions.';
  END IF;

  IF p_target_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Admin cannot modify their own role.';
  END IF;

  IF p_new_role = 'admin'::public.app_role THEN
    RAISE EXCEPTION 'Only the initial system owner can hold the Admin role.';
  END IF;

  SELECT role INTO v_old_role
  FROM public.users
  WHERE id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user not found.';
  END IF;

  IF v_old_role = 'admin'::public.app_role THEN
    RAISE EXCEPTION 'Cannot demote an Admin account through standard role assignment.';
  END IF;

  IF v_old_role = p_new_role THEN
    RETURN;
  END IF;

  PERFORM set_config('app.allow_role_mutation', 'true', true);

  UPDATE public.users
  SET role = p_new_role,
      updated_at = now()
  WHERE id = p_target_user_id;

  INSERT INTO public.role_assignments (user_id, previous_role, new_role, assigned_by, reason)
  VALUES (p_target_user_id, v_old_role, p_new_role, v_actor_id, NULLIF(trim(COALESCE(p_reason, '')), ''));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_assign_user_role(UUID, public.app_role, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_assign_user_role(UUID, public.app_role, TEXT) TO authenticated;

-- 9. Admin User Active/Suspended Toggle
CREATE OR REPLACE FUNCTION public.admin_set_user_active(
  p_target_user_id UUID,
  p_is_active BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_target_role public.app_role;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the Admin can update account status.';
  END IF;

  IF p_target_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Admin cannot deactivate their own account.';
  END IF;

  SELECT role INTO v_target_role FROM public.users WHERE id = p_target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user not found.';
  END IF;

  IF v_target_role = 'admin'::public.app_role THEN
    RAISE EXCEPTION 'Cannot deactivate an Admin account.';
  END IF;

  PERFORM set_config('app.allow_role_mutation', 'true', true);

  UPDATE public.users
  SET is_active = p_is_active,
      updated_at = now()
  WHERE id = p_target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_active(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_user_active(UUID, BOOLEAN) TO authenticated;

-- 10. Admin Direct Profile-to-User Association (or Unlink)
CREATE OR REPLACE FUNCTION public.admin_link_user_to_profile(
  p_profile_id UUID,
  p_target_user_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the Admin can associate or unlink user accounts.';
  END IF;

  IF p_target_user_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_target_user_id) THEN
      RAISE EXCEPTION 'Target user account does not exist.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.player_profiles WHERE user_id = p_target_user_id AND id <> p_profile_id) THEN
      RAISE EXCEPTION 'Target user already owns a different player profile.';
    END IF;
  END IF;

  PERFORM set_config('app.allow_profile_claim', 'true', true);

  UPDATE public.player_profiles
  SET user_id = p_target_user_id,
      updated_at = now()
  WHERE id = p_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player profile not found.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_link_user_to_profile(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_link_user_to_profile(UUID, UUID) TO authenticated;

-- 11. Admin Generates Single-Use Profile Claim Token (anti-hijack)
CREATE OR REPLACE FUNCTION public.admin_create_profile_claim_token(
  p_player_id UUID,
  p_expires_hours INTEGER DEFAULT 72
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_raw_hex TEXT;
  v_claim_code TEXT;
  v_token_hash TEXT;
  v_expires_at TIMESTAMPTZ;
  v_profile_user_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the Admin can issue profile claim codes.';
  END IF;

  SELECT user_id INTO v_profile_user_id
  FROM public.player_profiles
  WHERE id = p_player_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player profile not found.';
  END IF;

  IF v_profile_user_id IS NOT NULL THEN
    RAISE EXCEPTION 'This profile is already linked to a registered account.';
  END IF;

  -- Revoke previous unused tokens for this profile
  DELETE FROM public.profile_claim_tokens
  WHERE player_id = p_player_id AND used_at IS NULL;

  v_raw_hex := upper(encode(gen_random_bytes(4), 'hex'));
  v_claim_code := format('WOS-%s-%s', substring(v_raw_hex FROM 1 FOR 4), substring(v_raw_hex FROM 5 FOR 4));
  v_token_hash := encode(digest(v_claim_code, 'sha256'), 'hex');
  v_expires_at := now() + make_interval(hours => GREATEST(1, LEAST(p_expires_hours, 720)));

  INSERT INTO public.profile_claim_tokens (player_id, token_hash, created_by, expires_at)
  VALUES (p_player_id, v_token_hash, auth.uid(), v_expires_at);

  RETURN jsonb_build_object(
    'claim_code', v_claim_code,
    'expires_at', v_expires_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_profile_claim_token(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_profile_claim_token(UUID, INTEGER) TO authenticated;

-- 12. Registered Player Claims Unlinked Profile Using In-Game ID + Claim Code
CREATE OR REPLACE FUNCTION public.claim_player_profile(
  p_in_game_id TEXT,
  p_claim_code TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_profile_id UUID;
  v_token_id UUID;
  v_normalized_code TEXT := upper(trim(COALESCE(p_claim_code, '')));
  v_token_hash TEXT;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_actor_id AND is_active = true) THEN
    RAISE EXCEPTION 'Account is inactive or missing.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.player_profiles WHERE user_id = v_actor_id) THEN
    RAISE EXCEPTION 'Your account already has a linked player profile.';
  END IF;

  SELECT id INTO v_profile_id
  FROM public.player_profiles
  WHERE lower(trim(in_game_id)) = lower(trim(COALESCE(p_in_game_id, '')))
    AND user_id IS NULL
  FOR UPDATE;

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'No unclaimed profile matched that In-game ID.';
  END IF;

  v_token_hash := encode(digest(v_normalized_code, 'sha256'), 'hex');

  SELECT id INTO v_token_id
  FROM public.profile_claim_tokens
  WHERE player_id = v_profile_id
    AND token_hash = v_token_hash
    AND used_at IS NULL
    AND expires_at > now()
  FOR UPDATE;

  IF v_token_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired claim code. Ask your Alliance Admin for a valid claim code.';
  END IF;

  PERFORM set_config('app.allow_profile_claim', 'true', true);

  UPDATE public.player_profiles
  SET user_id = v_actor_id,
      updated_at = now()
  WHERE id = v_profile_id;

  UPDATE public.profile_claim_tokens
  SET used_at = now(),
      used_by = v_actor_id
  WHERE id = v_token_id;

  RETURN v_profile_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_player_profile(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_player_profile(TEXT, TEXT) TO authenticated;

-- 13. Initial System Owner Bootstrap (Service Role / SQL Editor ONLY)
--     Will refuse to run if an Admin already exists.
CREATE OR REPLACE FUNCTION public.bootstrap_initial_admin(p_in_game_id TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_old_role public.app_role;
BEGIN
  IF EXISTS (SELECT 1 FROM public.users WHERE role = 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Initial Admin already exists. Only one initial system owner can be bootstrapped.';
  END IF;

  SELECT id, role INTO v_user_id, v_old_role
  FROM public.users
  WHERE lower(trim(in_game_id)) = lower(trim(p_in_game_id))
  FOR UPDATE;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No registered user found with In-game ID %. Register the account first.', p_in_game_id;
  END IF;

  PERFORM set_config('app.allow_role_mutation', 'true', true);

  UPDATE public.users
  SET role = 'admin'::public.app_role,
      is_active = true,
      updated_at = now()
  WHERE id = v_user_id;

  INSERT INTO public.role_assignments (user_id, previous_role, new_role, assigned_by, reason)
  VALUES (v_user_id, v_old_role, 'admin'::public.app_role, v_user_id, 'Initial system owner bootstrap');

  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_initial_admin(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_initial_admin(TEXT) TO service_role;
