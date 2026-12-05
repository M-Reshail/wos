import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  computeAverageFurnace,
  getHighestTroopTier,
  HERO_STAR_SCORE,
  parseTroopTierNumber,
} from "@/lib/constants/game";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getMemberDetailById } from "@/lib/services/player";
import type {
  AllianceOverviewStats,
  EnrichedMemberRecord,
  HeroStarLevel,
  HeliosStatus,
  MemberFullDetail,
  PlayerUpdateHistoryItem,
  TroopCategory,
} from "@/types/database";

interface RawDirectoryRow {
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
    star_level: HeroStarLevel;
  }>;
}

export interface DirectoryQueryInput {
  search: string;
  furnace: string;
  troopTier: string;
  helios: "all" | "Unlocked" | "Not Unlocked";
  sortBy: "updated_at" | "furnace" | "player_name";
  sortDir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface DirectoryResult {
  members: EnrichedMemberRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function mapDirectoryRow(
  row: RawDirectoryRow,
  furnaceOrderMap: Map<string, number>,
  troopTiers: Awaited<ReturnType<typeof getGameCatalogs>>["troopTiers"]
): EnrichedMemberRecord {
  const troopMap: Partial<Record<TroopCategory, string>> = {};
  for (const t of row.player_troops ?? []) {
    troopMap[t.troop_type] = t.tier_code;
  }
  const highest = getHighestTroopTier(troopMap, troopTiers);
  const heroes = row.player_heroes ?? [];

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
  };
}

export async function listAllianceMembers(
  filters: DirectoryQueryInput
): Promise<DirectoryResult> {
  const supabase = await createClient();
  const { furnaceLevels, troopTiers } = await getGameCatalogs(true);
  const furnaceOrderMap = new Map(furnaceLevels.map((f) => [f.code, f.sort_order]));

  const sanitizedSearch = filters.search.trim().replace(/[,%()]/g, "");

  let query = supabase
    .from("player_profiles")
    .select(
      `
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
        star_level
      )
    `
    )
    .order("updated_at", { ascending: false });

  if (sanitizedSearch.length > 0) {
    query = query.or(
      `player_name.ilike.%${sanitizedSearch}%,in_game_id.ilike.%${sanitizedSearch}%`
    );
  }

  if (filters.furnace !== "all") {
    if (filters.furnace === "FC_ANY") {
      query = query.ilike("furnace_level", "FC%");
    } else {
      query = query.eq("furnace_level", filters.furnace);
    }
  }

  if (filters.helios !== "all") {
    query = query.eq("helios_status", filters.helios);
  }

  const { data, error } = await query;
  if (error || !data) {
    return {
      members: [],
      totalCount: 0,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: 1,
    };
  }

  let mapped = (data as unknown as RawDirectoryRow[]).map((row) =>
    mapDirectoryRow(row, furnaceOrderMap, troopTiers)
  );

  if (filters.troopTier !== "all") {
    mapped = mapped.filter(
      (m) =>
        m.infantry_tier === filters.troopTier ||
        m.lancer_tier === filters.troopTier ||
        m.marksman_tier === filters.troopTier
    );
  }

  mapped.sort((a, b) => {
    const dir = filters.sortDir === "asc" ? 1 : -1;
    if (filters.sortBy === "furnace") {
      return (
        (a.furnace_sort_order - b.furnace_sort_order) * dir ||
        a.player_name.localeCompare(b.player_name)
      );
    }
    if (filters.sortBy === "player_name") {
      return a.player_name.localeCompare(b.player_name) * dir;
    }
    return (
      (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()) * dir
    );
  });

  const totalCount = mapped.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / filters.pageSize));
  const safePage = Math.min(Math.max(1, filters.page), totalPages);
  const start = (safePage - 1) * filters.pageSize;
  const pagedMembers = mapped.slice(start, start + filters.pageSize);

  return {
    members: pagedMembers,
    totalCount,
    page: safePage,
    pageSize: filters.pageSize,
    totalPages,
  };
}

const fetchAllianceRosterRowsCached = cache(async () => {
  const supabase = await createClient();
  const [{ furnaceLevels, troopTiers }, { data }] = await Promise.all([
    getGameCatalogs(true),
    supabase
      .from("player_profiles")
      .select(
        `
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
          star_level
        )
      `
      )
      .order("updated_at", { ascending: false }),
  ]);

  return {
    furnaceLevels,
    troopTiers,
    rows: (data ?? []) as unknown as RawDirectoryRow[],
  };
});

export async function getAllianceOverviewStats(): Promise<AllianceOverviewStats> {
  const { furnaceLevels, troopTiers, rows } =
    await fetchAllianceRosterRowsCached();

  const furnaceOrderMap = new Map(furnaceLevels.map((f) => [f.code, f.sort_order]));
  const members = rows.map((row) =>
    mapDirectoryRow(row, furnaceOrderMap, troopTiers)
  );

  const avgFurnace = computeAverageFurnace(
    members.map((m) => m.furnace_level),
    furnaceLevels
  );

  const heliosUnlockedCount = members.filter(
    (m) => m.helios_status === "Unlocked"
  ).length;
  const heliosNotUnlockedCount = members.length - heliosUnlockedCount;

  const heliosInfantryCount = members.filter(
    (m) => parseTroopTierNumber(m.infantry_tier) >= 11
  ).length;
  const heliosLancerCount = members.filter(
    (m) => parseTroopTierNumber(m.lancer_tier) >= 11
  ).length;
  const heliosMarksmanCount = members.filter(
    (m) => parseTroopTierNumber(m.marksman_tier) >= 11
  ).length;

  // Count members by peak unlocked troop tier across active catalog tiers
  const tierCounts = troopTiers.map((tier) => ({
    code: tier.code,
    label: tier.label,
    count: members.filter((m) => m.highest_troop_tier === tier.code).length,
  }));

  // Per-troop-category tier breakdown
  const troopBreakdown: AllianceOverviewStats["troopBreakdown"] = (
    ["Infantry", "Lancer", "Marksman"] as TroopCategory[]
  ).map((troopType) => {
    const tiers: Record<string, number> = {};
    for (const tier of troopTiers) {
      tiers[tier.code] = 0;
    }
    for (const member of members) {
      const tierCode =
        troopType === "Infantry"
          ? member.infantry_tier
          : troopType === "Lancer"
          ? member.lancer_tier
          : member.marksman_tier;
      tiers[tierCode] = (tiers[tierCode] ?? 0) + 1;
    }
    return { troopType, tiers };
  });

  // Furnace distribution grouped cleanly
  const furnaceCountMap = new Map<string, number>();
  for (const m of members) {
    furnaceCountMap.set(
      m.furnace_level,
      (furnaceCountMap.get(m.furnace_level) ?? 0) + 1
    );
  }
  const furnaceDistribution = Array.from(furnaceCountMap.entries())
    .map(([code, count]) => ({
      code,
      count,
      order: furnaceOrderMap.get(code) ?? 0,
    }))
    .sort((a, b) => b.order - a.order)
    .map(({ code, count }) => ({ code, count }));

  return {
    totalMembers: members.length,
    averageFurnaceLabel: avgFurnace.label,
    averageFurnaceRank: avgFurnace.averageRank,
    heliosUnlockedCount,
    heliosNotUnlockedCount,
    heliosInfantryCount,
    heliosLancerCount,
    heliosMarksmanCount,
    tierCounts,
    troopBreakdown,
    furnaceDistribution,
    recentlyUpdated: members.slice(0, 8),
  };
}

export async function getAllianceHistoryFeed(
  limit = 120
): Promise<PlayerUpdateHistoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_update_history")
    .select(
      `
      id,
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
      new_snapshot,
      created_at,
      player_profiles (
        player_name,
        in_game_id
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const profile = Array.isArray(row.player_profiles)
      ? row.player_profiles[0]
      : row.player_profiles;
    return {
      id: row.id,
      player_id: row.player_id,
      batch_id: row.batch_id,
      changed_by: row.changed_by,
      changed_by_name: row.changed_by_name,
      field_category: row.field_category,
      field_name: row.field_name,
      entity_id: row.entity_id,
      previous_value: row.previous_value,
      new_value: row.new_value,
      previous_snapshot: row.previous_snapshot,
      new_snapshot: row.new_snapshot,
      created_at: row.created_at,
      player_name: profile?.player_name,
      in_game_id: profile?.in_game_id,
    } as PlayerUpdateHistoryItem;
  });
}

export interface AllianceRankingMember {
  id: string;
  player_name: string;
  in_game_id: string;
  furnace_level: string;
  furnace_sort_order: number;
  helios_status: HeliosStatus;
  infantry_tier: string;
  lancer_tier: string;
  marksman_tier: string;
  hero_count: number;
  max_star_heroes: number;
  hero_power_score: number;
}

export async function getAllianceRankings(): Promise<AllianceRankingMember[]> {
  const { furnaceLevels, rows } = await fetchAllianceRosterRowsCached();

  const furnaceOrderMap = new Map(furnaceLevels.map((f) => [f.code, f.sort_order]));

  return rows
    .map((row) => {
      const troopMap: Partial<Record<TroopCategory, string>> = {};
      for (const t of row.player_troops ?? []) {
        troopMap[t.troop_type] = t.tier_code;
      }
      const heroes = row.player_heroes ?? [];
      const heroPowerScore = heroes.reduce(
        (acc, h) => acc + (HERO_STAR_SCORE[h.star_level] ?? 0),
        0
      );

      return {
        id: row.id,
        player_name: row.player_name,
        in_game_id: row.in_game_id,
        furnace_level: row.furnace_level,
        furnace_sort_order: furnaceOrderMap.get(row.furnace_level) ?? 0,
        helios_status: row.helios_status,
        infantry_tier: troopMap.Infantry ?? "T9",
        lancer_tier: troopMap.Lancer ?? "T9",
        marksman_tier: troopMap.Marksman ?? "T9",
        hero_count: heroes.length,
        max_star_heroes: heroes.filter((h) => h.star_level === "5 Stars").length,
        hero_power_score: heroPowerScore,
      };
    })
    .sort(
      (a, b) =>
        b.furnace_sort_order - a.furnace_sort_order ||
        (b.helios_status === "Unlocked" ? 1 : 0) -
          (a.helios_status === "Unlocked" ? 1 : 0) ||
        b.hero_power_score - a.hero_power_score ||
        a.player_name.localeCompare(b.player_name)
    );
}

export async function getMembersForComparison(
  playerIds: string[]
): Promise<MemberFullDetail[]> {
  const uniqueIds = Array.from(new Set(playerIds.filter(Boolean))).slice(0, 4);
  if (uniqueIds.length === 0) return [];

  const details = await Promise.all(
    uniqueIds.map((id) => getMemberDetailById(id))
  );
  return details.filter((item): item is MemberFullDetail => item !== null);
}
