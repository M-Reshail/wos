import { describe, expect, it } from "vitest";
import {
  compareHeroStars,
  computeAverageFurnace,
  getHighestTroopTier,
} from "@/lib/constants/game";
import { computeSnapshotDiffs, groupHistoryByBatch } from "@/lib/domain/history";
import type {
  FurnaceLevelItem,
  PlayerStateSnapshot,
  PlayerUpdateHistoryItem,
  TroopTierItem,
} from "@/types/database";

const SAMPLE_FURNACE_CATALOG: FurnaceLevelItem[] = [
  { code: "Lv.30", label: "Furnace Lv.30", sort_order: 30, is_active: true },
  { code: "FC5", label: "Fire Crystal 5", sort_order: 35, is_active: true },
  { code: "FC6", label: "Fire Crystal 6", sort_order: 36, is_active: true },
  { code: "FC7", label: "Fire Crystal 7", sort_order: 37, is_active: true },
  { code: "FC8", label: "Fire Crystal 8", sort_order: 38, is_active: true },
];

const SAMPLE_TROOP_TIERS: TroopTierItem[] = [
  { code: "T9", label: "Tier 9", sort_order: 9, is_active: true },
  { code: "T10", label: "Tier 10", sort_order: 10, is_active: true },
  { code: "T11", label: "Tier 11", sort_order: 11, is_active: true },
  { code: "T12", label: "Tier 12", sort_order: 12, is_active: true },
];

describe("Progression diffing and history preservation", () => {
  it("computes exact field diffs matching the player progression update scenario", () => {
    const prev: PlayerStateSnapshot = {
      player_name: "FrostWolf",
      in_game_id: "433454545",
      alliance_name: "Frostguard Vanguard",
      furnace_level: "FC7",
      helios_status: "Not Unlocked",
      avatar_url: null,
      troops: { Infantry: "T10", Lancer: "T10", Marksman: "T10" },
      heroes: [
        {
          hero_id: "hero-x",
          hero_name: "Molly",
          hero_class: "Lancer",
          star_level: "4.2",
        },
      ],
    };

    const next: PlayerStateSnapshot = {
      player_name: "FrostWolf",
      in_game_id: "433454545",
      alliance_name: "Frostguard Vanguard",
      furnace_level: "FC8",
      helios_status: "Unlocked",
      avatar_url: null,
      troops: { Infantry: "T11", Lancer: "T10", Marksman: "T11" },
      heroes: [
        {
          hero_id: "hero-x",
          hero_name: "Molly",
          hero_class: "Lancer",
          star_level: "4.5",
        },
        {
          hero_id: "hero-y",
          hero_name: "Hector",
          hero_class: "Infantry",
          star_level: "4 Stars",
        },
      ],
    };

    const diffs = computeSnapshotDiffs(prev, next);

    expect(diffs).toEqual([
      {
        field_category: "furnace",
        field_name: "Furnace",
        previous_value: "FC7",
        new_value: "FC8",
      },
      {
        field_category: "helios",
        field_name: "Helios",
        previous_value: "Not Unlocked",
        new_value: "Unlocked",
      },
      {
        field_category: "troop",
        field_name: "Infantry",
        previous_value: "T10",
        new_value: "T11",
      },
      {
        field_category: "troop",
        field_name: "Marksman",
        previous_value: "T10",
        new_value: "T11",
      },
      {
        field_category: "hero",
        field_name: "Molly",
        previous_value: "4.2",
        new_value: "4.5",
      },
      {
        field_category: "hero",
        field_name: "Hector",
        previous_value: "Not Owned",
        new_value: "4 Stars",
      },
    ]);
  });

  it("groups history batches chronologically without overwriting previous entries", () => {
    const entries: PlayerUpdateHistoryItem[] = [
      {
        id: "1",
        player_id: "p1",
        batch_id: "b1",
        changed_by: "u1",
        changed_by_name: "FrostWolf",
        field_category: "furnace",
        field_name: "Furnace",
        entity_id: null,
        previous_value: "FC6",
        new_value: "FC7",
        previous_snapshot: null,
        new_snapshot: null,
        created_at: "2026-12-01T10:00:00Z",
      },
      {
        id: "2",
        player_id: "p1",
        batch_id: "b2",
        changed_by: "u1",
        changed_by_name: "FrostWolf",
        field_category: "furnace",
        field_name: "Furnace",
        entity_id: null,
        previous_value: "FC7",
        new_value: "FC8",
        previous_snapshot: null,
        new_snapshot: null,
        created_at: "2026-12-04T12:00:00Z",
      },
    ];

    const grouped = groupHistoryByBatch(entries);
    expect(grouped).toHaveLength(2);
    expect(grouped[0].batch_id).toBe("b2");
    expect(grouped[1].batch_id).toBe("b1");
  });
});

describe("Game scales and averages", () => {
  it("computes average furnace level accurately across FC scale", () => {
    const avg = computeAverageFurnace(["FC5", "FC7", "FC6"], SAMPLE_FURNACE_CATALOG);
    expect(avg.label).toBe("FC6");
    expect(avg.averageRank).toBe(36);
  });

  it("orders hero stars monotonically without floating point pitfalls", () => {
    expect(compareHeroStars("3 Stars", "4 Stars")).toBeLessThan(0);
    expect(compareHeroStars("4 Stars", "4.1")).toBeLessThan(0);
    expect(compareHeroStars("4.9", "5 Stars")).toBeLessThan(0);
  });

  it("resolves highest unlocked troop tier including future tiers", () => {
    expect(
      getHighestTroopTier(
        { Infantry: "T10", Lancer: "T12", Marksman: "T11" },
        SAMPLE_TROOP_TIERS
      ).code
    ).toBe("T12");
  });
});
