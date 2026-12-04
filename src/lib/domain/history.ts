import type {
  HistoryFieldCategory,
  PlayerStateSnapshot,
  PlayerUpdateHistoryItem,
  TroopCategory,
} from "@/types/database";

export interface ComputedFieldDiff {
  field_category: HistoryFieldCategory;
  field_name: string;
  previous_value: string | null;
  new_value: string | null;
}

export interface HistoryBatchGroup {
  batch_id: string;
  player_id: string;
  player_name?: string;
  in_game_id?: string;
  changed_by_name: string;
  created_at: string;
  items: PlayerUpdateHistoryItem[];
  previous_snapshot: PlayerStateSnapshot | null;
  new_snapshot: PlayerStateSnapshot | null;
}

/**
 * Pure diff calculator comparing two PlayerStateSnapshots.
 * Mirrors the PostgreSQL submit_player_progress_update diff engine
 * for previewing changes and deterministic unit verification.
 */
export function computeSnapshotDiffs(
  previous: PlayerStateSnapshot,
  next: PlayerStateSnapshot
): ComputedFieldDiff[] {
  const diffs: ComputedFieldDiff[] = [];

  if (previous.player_name !== next.player_name) {
    diffs.push({
      field_category: "profile",
      field_name: "Player Name",
      previous_value: previous.player_name,
      new_value: next.player_name,
    });
  }

  if (previous.in_game_id !== next.in_game_id) {
    diffs.push({
      field_category: "profile",
      field_name: "In-game ID",
      previous_value: previous.in_game_id,
      new_value: next.in_game_id,
    });
  }

  if (previous.alliance_name !== next.alliance_name) {
    diffs.push({
      field_category: "profile",
      field_name: "Alliance",
      previous_value: previous.alliance_name,
      new_value: next.alliance_name,
    });
  }

  if (previous.furnace_level !== next.furnace_level) {
    diffs.push({
      field_category: "furnace",
      field_name: "Furnace",
      previous_value: previous.furnace_level,
      new_value: next.furnace_level,
    });
  }

  if (previous.helios_status !== next.helios_status) {
    diffs.push({
      field_category: "helios",
      field_name: "Helios",
      previous_value: previous.helios_status,
      new_value: next.helios_status,
    });
  }

  const troopCategories: TroopCategory[] = ["Infantry", "Lancer", "Marksman"];
  for (const category of troopCategories) {
    const prevTier = previous.troops[category] ?? "Unset";
    const nextTier = next.troops[category] ?? "Unset";
    if (prevTier !== nextTier) {
      diffs.push({
        field_category: "troop",
        field_name: category,
        previous_value: prevTier,
        new_value: nextTier,
      });
    }
  }

  const prevHeroes = new Map(previous.heroes.map((h) => [h.hero_id, h]));
  const nextHeroes = new Map(next.heroes.map((h) => [h.hero_id, h]));

  for (const [heroId, nextHero] of nextHeroes.entries()) {
    const prevHero = prevHeroes.get(heroId);
    if (!prevHero) {
      diffs.push({
        field_category: "hero",
        field_name: nextHero.hero_name,
        previous_value: "Not Owned",
        new_value: nextHero.star_level,
      });
    } else if (prevHero.star_level !== nextHero.star_level) {
      diffs.push({
        field_category: "hero",
        field_name: nextHero.hero_name,
        previous_value: prevHero.star_level,
        new_value: nextHero.star_level,
      });
    }
  }

  for (const [heroId, prevHero] of prevHeroes.entries()) {
    if (!nextHeroes.has(heroId)) {
      diffs.push({
        field_category: "hero",
        field_name: prevHero.hero_name,
        previous_value: prevHero.star_level,
        new_value: "Removed",
      });
    }
  }

  return diffs;
}

export function groupHistoryByBatch(
  entries: PlayerUpdateHistoryItem[]
): HistoryBatchGroup[] {
  const groups = new Map<string, HistoryBatchGroup>();

  for (const entry of entries) {
    const existing = groups.get(entry.batch_id);
    if (existing) {
      existing.items.push(entry);
    } else {
      groups.set(entry.batch_id, {
        batch_id: entry.batch_id,
        player_id: entry.player_id,
        player_name: entry.player_name,
        in_game_id: entry.in_game_id,
        changed_by_name: entry.changed_by_name,
        created_at: entry.created_at,
        items: [entry],
        previous_snapshot: entry.previous_snapshot,
        new_snapshot: entry.new_snapshot,
      });
    }
  }

  return Array.from(groups.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}
