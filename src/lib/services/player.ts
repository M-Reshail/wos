import { createClient } from "@/lib/supabase/server";
import { getHighestTroopTier } from "@/lib/constants/game";
import { getGameCatalogs } from "@/lib/services/catalog";
import type {
  HeroStarLevel,
  HeliosStatus,
  MemberFullDetail,
  PlayerUpdateHistoryItem,
  TroopCategory,
} from "@/types/database";

interface RawPlayerProfileRow {
  id: string;
  user_id: string | null;
  player_name: string;
  in_game_id: string;
  alliance_name: string;
  furnace_level: string;
  helios_status: HeliosStatus;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  player_troops?: Array<{
    troop_type: TroopCategory;
    tier_code: string;
  }>;
  player_heroes?: Array<{
    id: string;
    hero_id: string;
    star_level: HeroStarLevel;
    updated_at: string;
    heroes: {
      id: string;
      name: string;
      generation: number;
      hero_class: TroopCategory;
      rarity: "SSR" | "SR" | "R";
    } | null;
  }>;
}

const PROFILE_FULL_SELECT = `
  id,
  user_id,
  player_name,
  in_game_id,
  alliance_name,
  furnace_level,
  helios_status,
  avatar_url,
  created_at,
  updated_at,
  player_troops (
    troop_type,
    tier_code
  ),
  player_heroes (
    id,
    hero_id,
    star_level,
    updated_at,
    heroes (
      id,
      name,
      generation,
      hero_class,
      rarity
    )
  )
`;

async function hydrateMemberDetail(
  row: RawPlayerProfileRow
): Promise<MemberFullDetail> {
  const supabase = await createClient();
  const [{ furnaceLevels, troopTiers }, { data: historyRows }] = await Promise.all([
    getGameCatalogs(true),
    supabase
      .from("player_update_history")
      .select(
        "id, player_id, batch_id, changed_by, changed_by_name, field_category, field_name, entity_id, previous_value, new_value, previous_snapshot, new_snapshot, created_at"
      )
      .eq("player_id", row.id)
      .order("created_at", { ascending: false })
      .limit(250),
  ]);

  const furnaceOrderMap = new Map(furnaceLevels.map((f) => [f.code, f.sort_order]));
  const troopMap: Partial<Record<TroopCategory, string>> = {};

  for (const t of row.player_troops ?? []) {
    troopMap[t.troop_type] = t.tier_code;
  }

  const highest = getHighestTroopTier(troopMap, troopTiers);
  const heroes = (row.player_heroes ?? [])
    .filter((item) => item.heroes !== null)
    .map((item) => ({
      id: item.id,
      hero_id: item.hero_id,
      hero_name: item.heroes!.name,
      generation: item.heroes!.generation,
      hero_class: item.heroes!.hero_class,
      rarity: item.heroes!.rarity,
      star_level: item.star_level,
      updated_at: item.updated_at,
    }))
    .sort((a, b) => a.generation - b.generation || a.hero_name.localeCompare(b.hero_name));

  return {
    id: row.id,
    user_id: row.user_id,
    player_name: row.player_name,
    in_game_id: row.in_game_id,
    alliance_name: row.alliance_name,
    furnace_level: row.furnace_level,
    furnace_sort_order: furnaceOrderMap.get(row.furnace_level) ?? 0,
    helios_status: row.helios_status,
    avatar_url: row.avatar_url,
    infantry_tier: troopMap.Infantry ?? "T9",
    lancer_tier: troopMap.Lancer ?? "T9",
    marksman_tier: troopMap.Marksman ?? "T9",
    highest_troop_tier: highest.code,
    highest_troop_sort: highest.sortOrder,
    hero_count: heroes.length,
    max_star_heroes: heroes.filter((h) => h.star_level === "5 Stars").length,
    created_at: row.created_at,
    updated_at: row.updated_at,
    heroes,
    history: (historyRows ?? []) as PlayerUpdateHistoryItem[],
  };
}

export async function getOwnPlayerFullDetail(
  userId: string
): Promise<MemberFullDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_profiles")
    .select(PROFILE_FULL_SELECT)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return hydrateMemberDetail(data as unknown as RawPlayerProfileRow);
}

/**
 * Fetches a single player's full profile & history via user-scoped RLS client.
 * Returns null if the caller is a Player requesting someone else's record.
 */
export async function getMemberDetailById(
  playerId: string
): Promise<MemberFullDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_profiles")
    .select(PROFILE_FULL_SELECT)
    .eq("id", playerId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return hydrateMemberDetail(data as unknown as RawPlayerProfileRow);
}

/**
 * Player-scoped search: ONLY ever queries the logged-in user's own profile.
 * Even at the SQL level, RLS enforces user_id = auth.uid() for players.
 */
export async function searchOwnProfileOnly(
  userId: string,
  query: string
): Promise<MemberFullDetail | null> {
  const trimmed = query.trim().replace(/[,%()]/g, "");
  const supabase = await createClient();

  let builder = supabase
    .from("player_profiles")
    .select(PROFILE_FULL_SELECT)
    .eq("user_id", userId);

  if (trimmed.length > 0) {
    builder = builder.or(
      `player_name.ilike.%${trimmed}%,in_game_id.ilike.%${trimmed}%`
    );
  }

  const { data, error } = await builder.maybeSingle();
  if (error || !data) {
    return null;
  }

  return hydrateMemberDetail(data as unknown as RawPlayerProfileRow);
}
