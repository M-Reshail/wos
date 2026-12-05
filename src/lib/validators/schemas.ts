import { z } from "zod";
import {
  HERO_STAR_LEVELS,
  HELIOS_STATUSES,
  TROOP_CATEGORIES,
} from "@/lib/constants/game";

export const starLevelSchema = z.enum(HERO_STAR_LEVELS);
export const heliosStatusSchema = z.enum(HELIOS_STATUSES);
export const troopCategorySchema = z.enum(TROOP_CATEGORIES);

export const inGameIdSchema = z
  .string()
  .trim()
  .min(3, "In-game ID must be at least 3 characters.")
  .max(32, "In-game ID cannot exceed 32 characters.")
  .regex(
    /^[A-Za-z0-9_-]+$/,
    "In-game ID may only contain letters, numbers, underscores, and hyphens."
  );

export const playerNameSchema = z
  .string()
  .trim()
  .min(2, "Player name must be at least 2 characters.")
  .max(50, "Player name cannot exceed 50 characters.");

export const allianceNameSchema = z
  .string()
  .trim()
  .max(60, "Alliance name cannot exceed 60 characters.")
  .refine(
    (val) => val.length === 0 || val.length >= 2,
    "Alliance name must be at least 2 characters when provided."
  );

export const optionalAvatarUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val))
  .refine(
    (val) => val === null || /^https?:\/\/.+/.test(val),
    "Profile picture must be a valid http:// or https:// image URL."
  );

export const loginSchema = z.object({
  inGameId: inGameIdSchema,
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters.")
      .max(60, "Display name cannot exceed 60 characters."),
    inGameId: inGameIdSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password cannot exceed 72 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const adminResetPasswordSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
  newPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters."),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const accountSettingsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(60, "Display name cannot exceed 60 characters."),
});

export const createPlayerProfileSchema = z.object({
  playerName: playerNameSchema,
  inGameId: inGameIdSchema,
  allianceName: allianceNameSchema,
  furnaceLevel: z.string().trim().min(1, "Select a furnace level."),
  heliosStatus: heliosStatusSchema.optional().default("Not Unlocked"),
  infantryTier: z.string().trim().min(1, "Select an Infantry tier."),
  lancerTier: z.string().trim().min(1, "Select a Lancer tier."),
  marksmanTier: z.string().trim().min(1, "Select a Marksman tier."),
  avatarUrl: optionalAvatarUrlSchema,
});

export const claimProfileSchema = z.object({
  inGameId: inGameIdSchema,
  claimCode: z
    .string()
    .trim()
    .min(6, "Enter the claim code provided by your Admin.")
    .max(32, "Claim code is invalid."),
});

export const updatePlayerProfileSchema = z.object({
  playerId: z.string().uuid("Invalid player profile ID."),
  playerName: playerNameSchema.optional(),
  inGameId: inGameIdSchema.optional(),
  allianceName: allianceNameSchema.optional(),
  furnaceLevel: z.string().trim().min(1).optional(),
  heliosStatus: heliosStatusSchema.optional(),
  avatarUrl: optionalAvatarUrlSchema,
  clearAvatar: z.boolean().optional(),
  infantryTier: z.string().trim().min(1).optional(),
  lancerTier: z.string().trim().min(1).optional(),
  marksmanTier: z.string().trim().min(1).optional(),
});

export const heroUpsertSchema = z.object({
  playerId: z.string().uuid("Invalid player profile ID."),
  heroId: z.string().uuid("Select a valid hero."),
  starLevel: starLevelSchema,
});

export const heroRemoveSchema = z.object({
  playerId: z.string().uuid("Invalid player profile ID."),
  heroId: z.string().uuid("Invalid hero ID."),
});

export const adminAssignRoleSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
  newRole: z.enum(["player", "leader"]),
  reason: z.string().trim().max(240).optional(),
});

export const adminCatalogHeroSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Hero name must be at least 2 characters.")
    .max(60, "Hero name cannot exceed 60 characters."),
  generation: z.coerce.number().int().min(1).max(50),
  heroClass: troopCategorySchema,
  rarity: z.enum(["SSR", "SR", "R"]),
  sortOrder: z.coerce.number().int().min(1).max(9999).default(500),
});

export const adminTroopTierSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Tier code must be at least 2 characters.")
    .max(12, "Tier code cannot exceed 12 characters.")
    .regex(/^T\d+[A-Za-z0-9-]*$/i, "Tier code should look like T12 or T12-Apex."),
  label: z.string().trim().min(2).max(40),
  sortOrder: z.coerce.number().int().min(1).max(999),
});

export const adminFurnaceLevelSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(12)
    .regex(/^(Lv\.\d+|FC\d+)$/i, "Use format Lv.30 or FC11."),
  label: z.string().trim().min(2).max(40),
  sortOrder: z.coerce.number().int().min(1).max(999),
});

export const adminAllianceSettingsSchema = z.object({
  allianceName: allianceNameSchema,
  allianceTag: z.string().trim().min(2).max(8),
  serverState: z.string().trim().min(2).max(40),
});

export const directoryFilterSchema = z.object({
  search: z.string().trim().max(80).default(""),
  furnace: z.string().trim().max(20).default("all"),
  troopTier: z.string().trim().max(20).default("all"),
  helios: z.enum(["all", "Unlocked", "Not Unlocked"]).default("all"),
  sortBy: z.enum(["updated_at", "furnace", "player_name"]).default("updated_at"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
});
