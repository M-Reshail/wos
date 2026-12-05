"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuthContext as requireAuthContext } from "@/lib/auth/session";
import { canModifyPlayerProfile } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  claimProfileSchema,
  createPlayerProfileSchema,
  heroRemoveSchema,
  heroUpsertSchema,
  updatePlayerProfileSchema,
} from "@/lib/validators/schemas";

export interface PlayerActionResult {
  ok: boolean;
  message: string;
  profileId?: string;
  changesCount?: number;
}

function revalidateMemberViews(playerId?: string) {
  revalidatePath("/player");
  revalidatePath("/player/onboarding");
  revalidatePath("/player/heroes");
  revalidatePath("/player/troops");
  revalidatePath("/player/history");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/members");
  revalidatePath("/dashboard/history");
  revalidatePath("/dashboard/statistics");
  revalidatePath("/dashboard/compare");
  revalidatePath("/admin/users");
  if (playerId) {
    revalidatePath(`/dashboard/members/${playerId}`);
  }
}

function formatDatabaseError(message: string): string {
  if (
    message.includes("idx_player_profiles_in_game_id_unique") ||
    message.includes("duplicate key")
  ) {
    return "That In-game ID is already registered to another alliance member.";
  }
  return message;
}

export async function createPlayerProfileAction(input: {
  playerName: string;
  inGameId: string;
  allianceName: string;
  furnaceLevel: string;
  heliosStatus?: "Not Unlocked" | "Unlocked";
  infantryTier: string;
  lancerTier: string;
  marksmanTier: string;
  avatarUrl?: string | null;
}): Promise<PlayerActionResult> {
  await requireAuthContext();
  const parsed = createPlayerProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please review your profile details.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_player_profile_with_defaults", {
    p_player_name: parsed.data.playerName,
    p_in_game_id: parsed.data.inGameId,
    p_alliance_name: parsed.data.allianceName,
    p_furnace_level: parsed.data.furnaceLevel,
    p_helios_status: parsed.data.heliosStatus,
    p_infantry_tier: parsed.data.infantryTier,
    p_lancer_tier: parsed.data.lancerTier,
    p_marksman_tier: parsed.data.marksmanTier,
    p_avatar_url: parsed.data.avatarUrl ?? null,
    p_for_user_id: null,
    p_unlinked: false,
  });

  if (error) {
    return { ok: false, message: formatDatabaseError(error.message) };
  }

  const profileId = String(data);
  revalidateMemberViews(profileId);
  revalidatePath("/(app)", "layout");
  return {
    ok: true,
    message: "Player profile created and synced with Alliance Command.",
    profileId,
  };
}

export async function claimPlayerProfileAction(input: {
  inGameId: string;
  claimCode: string;
}): Promise<PlayerActionResult> {
  await requireAuthContext();
  const parsed = claimProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid In-game ID or claim code.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("claim_player_profile", {
    p_in_game_id: parsed.data.inGameId,
    p_claim_code: parsed.data.claimCode,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const profileId = String(data);
  revalidateMemberViews(profileId);
  revalidatePath("/(app)", "layout");
  return {
    ok: true,
    message: "Existing player profile verified and linked to your account.",
    profileId,
  };
}

export async function updatePlayerProgressAction(
  input: unknown
): Promise<PlayerActionResult> {
  const ctx = await requireAuthContext();
  const parsed = updatePlayerProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid update input.",
    };
  }

  const supabase = await createClient();
  const { data: targetProfile } = await supabase
    .from("player_profiles")
    .select("id, user_id")
    .eq("id", parsed.data.playerId)
    .maybeSingle();

  if (!targetProfile) {
    return { ok: false, message: "Player profile not found." };
  }

  if (
    !canModifyPlayerProfile({
      actorRole: ctx.user.role,
      actorUserId: ctx.user.id,
      profileOwnerUserId: targetProfile.user_id,
    })
  ) {
    return { ok: false, message: "You are not authorized to modify this profile." };
  }

  const { data, error } = await supabase.rpc("submit_player_progress_update", {
    p_player_id: parsed.data.playerId,
    p_player_name: parsed.data.playerName ?? null,
    p_in_game_id: parsed.data.inGameId ?? null,
    p_alliance_name: parsed.data.allianceName ?? null,
    p_furnace_level: parsed.data.furnaceLevel ?? null,
    p_helios_status: parsed.data.heliosStatus ?? null,
    p_avatar_url: parsed.data.avatarUrl ?? null,
    p_clear_avatar: parsed.data.clearAvatar ?? false,
    p_infantry_tier: parsed.data.infantryTier ?? null,
    p_lancer_tier: parsed.data.lancerTier ?? null,
    p_marksman_tier: parsed.data.marksmanTier ?? null,
  });

  if (error) {
    return { ok: false, message: formatDatabaseError(error.message) };
  }

  const result = data as { updated?: boolean; changes_count?: number } | null;
  const changesCount = result?.changes_count ?? 0;

  revalidateMemberViews(parsed.data.playerId);
  if (parsed.data.avatarUrl !== undefined || parsed.data.clearAvatar) {
    revalidatePath("/(app)", "layout");
  }

  return {
    ok: true,
    changesCount,
    message:
      changesCount > 0
        ? `Saved ${changesCount} update${changesCount === 1 ? "" : "s"} and logged to history.`
        : "No changes detected.",
  };
}

export async function upsertPlayerHeroAction(
  input: unknown
): Promise<PlayerActionResult> {
  const ctx = await requireAuthContext();
  const parsed = heroUpsertSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid hero selection.",
    };
  }

  const supabase = await createClient();
  const { data: targetProfile } = await supabase
    .from("player_profiles")
    .select("id, user_id")
    .eq("id", parsed.data.playerId)
    .maybeSingle();

  if (
    !targetProfile ||
    !canModifyPlayerProfile({
      actorRole: ctx.user.role,
      actorUserId: ctx.user.id,
      profileOwnerUserId: targetProfile.user_id,
    })
  ) {
    return { ok: false, message: "You are not authorized to update these heroes." };
  }

  const { data, error } = await supabase.rpc("submit_player_progress_update", {
    p_player_id: parsed.data.playerId,
    p_hero_upsert: {
      hero_id: parsed.data.heroId,
      star_level: parsed.data.starLevel,
    },
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const result = data as { changes_count?: number } | null;
  revalidateMemberViews(parsed.data.playerId);

  return {
    ok: true,
    changesCount: result?.changes_count ?? 0,
    message:
      (result?.changes_count ?? 0) > 0
        ? "Hero roster updated and recorded in progression history."
        : "Hero star level unchanged.",
  };
}

export async function removePlayerHeroAction(
  input: unknown
): Promise<PlayerActionResult> {
  const ctx = await requireAuthContext();
  const parsed = heroRemoveSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid hero removal request.",
    };
  }

  const supabase = await createClient();
  const { data: targetProfile } = await supabase
    .from("player_profiles")
    .select("id, user_id")
    .eq("id", parsed.data.playerId)
    .maybeSingle();

  if (
    !targetProfile ||
    !canModifyPlayerProfile({
      actorRole: ctx.user.role,
      actorUserId: ctx.user.id,
      profileOwnerUserId: targetProfile.user_id,
    })
  ) {
    return { ok: false, message: "You are not authorized to remove this hero." };
  }

  const { error } = await supabase.rpc("submit_player_progress_update", {
    p_player_id: parsed.data.playerId,
    p_hero_remove_id: parsed.data.heroId,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMemberViews(parsed.data.playerId);
  return {
    ok: true,
    message: "Hero removed from roster and logged to history.",
  };
}
