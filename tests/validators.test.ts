import { describe, expect, it } from "vitest";
import { HERO_STAR_LEVELS, inGameIdToAuthEmail } from "@/lib/constants/game";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  adminAssignRoleSchema,
  adminResetPasswordSchema,
  claimProfileSchema,
  createPlayerProfileSchema,
  heroUpsertSchema,
  inGameIdSchema,
  loginSchema,
  registerSchema,
  starLevelSchema,
} from "@/lib/validators/schemas";

describe("Hero star level controlled enum validation", () => {
  it("accepts all 12 controlled star string values", () => {
    expect(HERO_STAR_LEVELS).toHaveLength(12);
    for (const star of HERO_STAR_LEVELS) {
      expect(starLevelSchema.safeParse(star).success).toBe(true);
    }
  });

  it("rejects raw numbers and out-of-enum strings", () => {
    expect(starLevelSchema.safeParse(4.2).success).toBe(false);
    expect(starLevelSchema.safeParse("4.0").success).toBe(false);
    expect(starLevelSchema.safeParse("5.0").success).toBe(false);
    expect(starLevelSchema.safeParse("6 Stars").success).toBe(false);
  });
});

describe("Player profile and In-game ID schemas", () => {
  it("validates numerical and alphanumeric player tags", () => {
    expect(inGameIdSchema.safeParse("433454545").success).toBe(true);
    expect(inGameIdSchema.safeParse("FGV_4334").success).toBe(true);
    expect(inGameIdSchema.safeParse("43").success).toBe(false);
    expect(inGameIdSchema.safeParse("433 454").success).toBe(false);
  });

  it("validates complete createPlayerProfileSchema payload", () => {
    const valid = createPlayerProfileSchema.safeParse({
      playerName: "FrostValkyrie",
      inGameId: "433454545",
      allianceName: "Frostguard Vanguard",
      furnaceLevel: "FC7",
      heliosStatus: "Not Unlocked",
      infantryTier: "T10",
      lancerTier: "T10",
      marksmanTier: "T10",
      avatarUrl: "",
    });
    expect(valid.success).toBe(true);

    const emptyAlliance = createPlayerProfileSchema.safeParse({
      playerName: "FrostValkyrie",
      inGameId: "433454545",
      allianceName: "",
      furnaceLevel: "FC7",
      heliosStatus: "Not Unlocked",
      infantryTier: "T10",
      lancerTier: "T10",
      marksmanTier: "T10",
      avatarUrl: "",
    });
    expect(emptyAlliance.success).toBe(true);

    const shortAlliance = createPlayerProfileSchema.safeParse({
      playerName: "FrostValkyrie",
      inGameId: "433454545",
      allianceName: "A",
      furnaceLevel: "FC7",
      heliosStatus: "Not Unlocked",
      infantryTier: "T10",
      lancerTier: "T10",
      marksmanTier: "T10",
      avatarUrl: "",
    });
    expect(shortAlliance.success).toBe(false);
  });

  it("validates hero upsert payload", () => {
    const res = heroUpsertSchema.safeParse({
      playerId: "11111111-1111-4111-8111-111111111111",
      heroId: "22222222-2222-4222-8222-222222222222",
      starLevel: "4.5",
    });
    expect(res.success).toBe(true);
  });

  it("validates claim profile payload", () => {
    expect(
      claimProfileSchema.safeParse({
        inGameId: "433454545",
        claimCode: "WOS-A1B2-C3D4",
      }).success
    ).toBe(true);
  });
});

describe("Auth and role assignment security schemas", () => {
  it("blocks assigning admin role via adminAssignRoleSchema", () => {
    const adminAssign = adminAssignRoleSchema.safeParse({
      userId: "11111111-1111-4111-8111-111111111111",
      newRole: "admin",
    });
    expect(adminAssign.success).toBe(false);

    const leaderAssign = adminAssignRoleSchema.safeParse({
      userId: "11111111-1111-4111-8111-111111111111",
      newRole: "leader",
      reason: "R4 officer promotion",
    });
    expect(leaderAssign.success).toBe(true);
  });

  it("requires matching password confirmation and valid In-game ID on register", () => {
    const mismatch = registerSchema.safeParse({
      fullName: "Commander",
      inGameId: "433454545",
      password: "Password123!",
      confirmPassword: "DifferentPassword!",
    });
    expect(mismatch.success).toBe(false);

    const validReg = registerSchema.safeParse({
      fullName: "Commander",
      inGameId: "433454545",
      password: "Password123!",
      confirmPassword: "Password123!",
    });
    expect(validReg.success).toBe(true);
  });

  it("validates login with In-game User ID and password without email", () => {
    expect(
      loginSchema.safeParse({
        inGameId: "433454545",
        password: "Password123!",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        inGameId: "ab",
        password: "Password123!",
      }).success
    ).toBe(false);

    expect(inGameIdToAuthEmail(" 433454545 ")).toBe(
      "id_433454545@players.woscommand.app"
    );
  });

  it("validates admin temporary password reset schema", () => {
    expect(
      adminResetPasswordSchema.safeParse({
        userId: "11111111-1111-4111-8111-111111111111",
        newPassword: "TempPassword123",
      }).success
    ).toBe(true);
  });

  it("rejects placeholder Supabase env values in isSupabaseConfigured", () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abcdefghij.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_example_key";
    expect(isSupabaseConfigured()).toBe(true);

    process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  });
});
