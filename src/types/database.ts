export type AppRole = "admin" | "leader" | "player";

export type HeliosStatus = "Not Unlocked" | "Unlocked";

export type TroopCategory = "Infantry" | "Lancer" | "Marksman";

export type HeroStarLevel =
  | "3 Stars"
  | "4 Stars"
  | "4.1"
  | "4.2"
  | "4.3"
  | "4.4"
  | "4.5"
  | "4.6"
  | "4.7"
  | "4.8"
  | "4.9"
  | "5 Stars";

export type HistoryFieldCategory =
  | "profile"
  | "furnace"
  | "troop"
  | "helios"
  | "hero";

export interface AppUser {
  id: string;
  in_game_id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FurnaceLevelItem {
  code: string;
  label: string;
  sort_order: number;
  is_active: boolean;
}

export interface TroopTierItem {
  code: string;
  label: string;
  sort_order: number;
  is_active: boolean;
}

export interface AllianceSettings {
  id: number;
  alliance_name: string;
  alliance_tag: string;
  server_state: string;
  updated_by: string | null;
  updated_at: string;
}

export interface HeroCatalogItem {
  id: string;
  name: string;
  generation: number;
  hero_class: TroopCategory;
  rarity: "SSR" | "SR" | "R";
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerProfile {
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
}

export interface PlayerHeroEntry {
  id: string;
  player_id: string;
  hero_id: string;
  star_level: HeroStarLevel;
  created_at: string;
  updated_at: string;
  hero?: HeroCatalogItem;
}

export interface PlayerTroopEntry {
  id: string;
  player_id: string;
  troop_type: TroopCategory;
  tier_code: string;
  updated_at: string;
}

export interface PlayerStateSnapshot {
  player_name: string;
  in_game_id: string;
  alliance_name: string;
  furnace_level: string;
  helios_status: HeliosStatus;
  avatar_url: string | null;
  troops: Partial<Record<TroopCategory, string>>;
  heroes: Array<{
    hero_id: string;
    hero_name: string;
    hero_class: TroopCategory;
    star_level: HeroStarLevel;
  }>;
}

export interface PlayerUpdateHistoryItem {
  id: string;
  player_id: string;
  batch_id: string;
  changed_by: string | null;
  changed_by_name: string;
  field_category: HistoryFieldCategory;
  field_name: string;
  entity_id: string | null;
  previous_value: string | null;
  new_value: string | null;
  previous_snapshot: PlayerStateSnapshot | null;
  new_snapshot: PlayerStateSnapshot | null;
  created_at: string;
  player_name?: string;
  in_game_id?: string;
}

export interface RoleAssignmentItem {
  id: string;
  user_id: string;
  previous_role: AppRole | null;
  new_role: AppRole;
  assigned_by: string | null;
  reason: string | null;
  created_at: string;
}

export interface EnrichedMemberRecord {
  id: string;
  user_id: string | null;
  player_name: string;
  in_game_id: string;
  alliance_name: string;
  furnace_level: string;
  furnace_sort_order: number;
  helios_status: HeliosStatus;
  avatar_url: string | null;
  infantry_tier: string;
  lancer_tier: string;
  marksman_tier: string;
  highest_troop_tier: string;
  highest_troop_sort: number;
  hero_count: number;
  max_star_heroes: number;
  created_at: string;
  updated_at: string;
}

export interface MemberFullDetail extends EnrichedMemberRecord {
  heroes: Array<{
    id: string;
    hero_id: string;
    hero_name: string;
    generation: number;
    hero_class: TroopCategory;
    rarity: "SSR" | "SR" | "R";
    star_level: HeroStarLevel;
    updated_at: string;
  }>;
  history: PlayerUpdateHistoryItem[];
}

export interface AllianceOverviewStats {
  totalMembers: number;
  averageFurnaceLabel: string;
  averageFurnaceRank: number;
  heliosUnlockedCount: number;
  heliosNotUnlockedCount: number;
  heliosInfantryCount: number;
  heliosLancerCount: number;
  heliosMarksmanCount: number;
  tierCounts: Array<{ code: string; label: string; count: number }>;
  troopBreakdown: Array<{
    troopType: TroopCategory;
    tiers: Record<string, number>;
  }>;
  furnaceDistribution: Array<{ code: string; count: number }>;
  recentlyUpdated: EnrichedMemberRecord[];
}
