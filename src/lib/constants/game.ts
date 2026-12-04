import type {
  AppRole,
  FurnaceLevelItem,
  HeroStarLevel,
  HeliosStatus,
  TroopCategory,
  TroopTierItem,
} from "@/types/database";

export const APP_ROLES: readonly AppRole[] = ["admin", "leader", "player"] as const;

export const HELIOS_STATUSES: readonly HeliosStatus[] = [
  "Not Unlocked",
  "Unlocked",
] as const;

export const TROOP_CATEGORIES: readonly TroopCategory[] = [
  "Infantry",
  "Lancer",
  "Marksman",
] as const;

/**
 * Controlled ordered list of Hero Star Levels.
 * Never treated as ordinary floating-point numbers.
 */
export const HERO_STAR_LEVELS: readonly HeroStarLevel[] = [
  "3 Stars",
  "4 Stars",
  "4.1",
  "4.2",
  "4.3",
  "4.4",
  "4.5",
  "4.6",
  "4.7",
  "4.8",
  "4.9",
  "5 Stars",
] as const;

export const HERO_STAR_RANK: Record<HeroStarLevel, number> = {
  "3 Stars": 1,
  "4 Stars": 2,
  "4.1": 3,
  "4.2": 4,
  "4.3": 5,
  "4.4": 6,
  "4.5": 7,
  "4.6": 8,
  "4.7": 9,
  "4.8": 10,
  "4.9": 11,
  "5 Stars": 12,
};

export const HERO_STAR_SCORE: Record<HeroStarLevel, number> = {
  "3 Stars": 30,
  "4 Stars": 40,
  "4.1": 41,
  "4.2": 42,
  "4.3": 43,
  "4.4": 44,
  "4.5": 45,
  "4.6": 46,
  "4.7": 47,
  "4.8": 48,
  "4.9": 49,
  "5 Stars": 50,
};

export function compareHeroStars(a: HeroStarLevel, b: HeroStarLevel): number {
  return HERO_STAR_RANK[a] - HERO_STAR_RANK[b];
}

export function getHeroStarBadgeStyle(star: HeroStarLevel): string {
  if (star === "5 Stars") {
    return "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-300";
  }
  if (star === "4.6" || star === "4.7" || star === "4.8" || star === "4.9") {
    return "border-amber-200 bg-amber-50/70 text-amber-700 dark:border-yellow-500/40 dark:bg-yellow-500/10 dark:text-yellow-200";
  }
  if (star === "4 Stars" || star.startsWith("4.")) {
    return "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/10 dark:text-sky-200";
  }
  return "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500/40 dark:bg-slate-500/15 dark:text-slate-300";
}

export function getHighestTroopTier(
  troopTiersByType: Partial<Record<TroopCategory, string>>,
  tierCatalog: TroopTierItem[]
): { code: string; sortOrder: number } {
  const orderMap = new Map(tierCatalog.map((item) => [item.code, item.sort_order]));
  let bestCode = "T9";
  let bestOrder = -1;

  for (const category of TROOP_CATEGORIES) {
    const code = troopTiersByType[category];
    if (!code) continue;
    const order = orderMap.get(code) ?? parseTroopTierNumber(code);
    if (order > bestOrder) {
      bestOrder = order;
      bestCode = code;
    }
  }

  return {
    code: bestCode,
    sortOrder: bestOrder >= 0 ? bestOrder : 9,
  };
}

export function parseTroopTierNumber(code: string): number {
  const match = /^T(\d+)$/i.exec(code.trim());
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function computeAverageFurnace(
  memberFurnaceCodes: string[],
  furnaceCatalog: FurnaceLevelItem[]
): { label: string; averageRank: number } {
  if (memberFurnaceCodes.length === 0) {
    return { label: "—", averageRank: 0 };
  }

  const orderByCode = new Map(furnaceCatalog.map((f) => [f.code, f.sort_order]));
  const codeByOrder = new Map(furnaceCatalog.map((f) => [f.sort_order, f.code]));

  let sum = 0;
  let validCount = 0;

  for (const code of memberFurnaceCodes) {
    const rank = orderByCode.get(code);
    if (typeof rank === "number") {
      sum += rank;
      validCount += 1;
    }
  }

  if (validCount === 0) {
    return { label: "—", averageRank: 0 };
  }

  const averageRank = sum / validCount;
  const roundedOrder = Math.round(averageRank);
  const nearestCode = codeByOrder.get(roundedOrder) ?? (roundedOrder > 30 ? `FC${roundedOrder - 30}` : `Lv.${roundedOrder}`);

  return {
    label: nearestCode,
    averageRank: Number(averageRank.toFixed(1)),
  };
}

export function getRoleLabel(role: AppRole): string {
  switch (role) {
    case "admin":
      return "Admin (Owner)";
    case "leader":
      return "Leader";
    case "player":
      return "Player";
  }
}

export function inGameIdToAuthEmail(inGameId: string): string {
  const normalized = inGameId.trim().toLowerCase();
  return `id_${normalized}@players.woscommand.app`;
}

export function getRoleHomePath(role: AppRole): string {
  switch (role) {
    case "admin":
      return "/dashboard";
    case "leader":
      return "/dashboard";
    case "player":
      return "/player";
  }
}
