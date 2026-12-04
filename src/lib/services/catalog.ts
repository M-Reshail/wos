import { createClient } from "@/lib/supabase/server";
import type {
  AllianceSettings,
  FurnaceLevelItem,
  HeroCatalogItem,
  TroopTierItem,
} from "@/types/database";

export async function getGameCatalogs(includeInactive = false): Promise<{
  furnaceLevels: FurnaceLevelItem[];
  troopTiers: TroopTierItem[];
  heroes: HeroCatalogItem[];
  allianceSettings: AllianceSettings;
}> {
  const supabase = await createClient();

  let furnaceQuery = supabase
    .from("furnace_levels")
    .select("code, label, sort_order, is_active")
    .order("sort_order", { ascending: true });

  let tierQuery = supabase
    .from("troop_tiers")
    .select("code, label, sort_order, is_active")
    .order("sort_order", { ascending: true });

  let heroQuery = supabase
    .from("heroes")
    .select("id, name, generation, hero_class, rarity, is_active, sort_order, created_at, updated_at")
    .order("generation", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (!includeInactive) {
    furnaceQuery = furnaceQuery.eq("is_active", true);
    tierQuery = tierQuery.eq("is_active", true);
    heroQuery = heroQuery.eq("is_active", true);
  }

  const [{ data: furnaceLevels }, { data: troopTiers }, { data: heroes }, { data: settings }] =
    await Promise.all([
      furnaceQuery,
      tierQuery,
      heroQuery,
      supabase
        .from("alliance_settings")
        .select("id, alliance_name, alliance_tag, server_state, updated_by, updated_at")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  return {
    furnaceLevels: (furnaceLevels ?? []) as FurnaceLevelItem[],
    troopTiers: (troopTiers ?? []) as TroopTierItem[],
    heroes: (heroes ?? []) as HeroCatalogItem[],
    allianceSettings: (settings as AllianceSettings | null) ?? {
      id: 1,
      alliance_name: "Frostguard Vanguard",
      alliance_tag: "FGV",
      server_state: "State #1024",
      updated_by: null,
      updated_at: new Date(0).toISOString(),
    },
  };
}
