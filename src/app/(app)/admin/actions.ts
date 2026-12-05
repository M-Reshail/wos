"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { requireActionRoleContext as requireRoleContext } from "@/lib/auth/session";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  adminAllianceSettingsSchema,
  adminAssignRoleSchema,
  adminCatalogHeroSchema,
  adminFurnaceLevelSchema,
  adminResetPasswordSchema,
  adminTroopTierSchema,
  createPlayerProfileSchema,
  updatePlayerProfileSchema,
} from "@/lib/validators/schemas";

export interface AdminActionResult {
  ok: boolean;
  message: string;
  claimCode?: string;
  expiresAt?: string;
  profileId?: string;
}

function revalidateAllViews(playerId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/members");
  revalidatePath("/dashboard/history");
  revalidatePath("/dashboard/statistics");
  revalidatePath("/dashboard/compare");
  revalidatePath("/admin/users");
  revalidatePath("/admin/permissions");
  revalidatePath("/admin/settings");
  revalidatePath("/player");
  revalidatePath("/player/heroes");
  revalidatePath("/player/troops");
  revalidatePath("/player/history");
  if (playerId) {
    revalidatePath(`/dashboard/members/${playerId}`);
  }
}

export async function adminAssignRoleAction(input: {
  userId: string;
  newRole: "player" | "leader";
  reason?: string;
}): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = adminAssignRoleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid role assignment request.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_assign_user_role", {
    p_target_user_id: parsed.data.userId,
    p_new_role: parsed.data.newRole,
    p_reason: parsed.data.reason ?? null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return {
    ok: true,
    message:
      parsed.data.newRole === "leader"
        ? "Leader permissions granted."
        : "Leader permissions revoked; user set to Player.",
  };
}

export async function adminToggleUserActiveAction(input: {
  userId: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_set_user_active", {
    p_target_user_id: input.userId,
    p_is_active: input.isActive,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return {
    ok: true,
    message: input.isActive ? "User account reactivated." : "User account suspended.",
  };
}

export async function adminCreateMemberAction(input: {
  playerName: string;
  inGameId: string;
  allianceName: string;
  furnaceLevel: string;
  heliosStatus?: "Not Unlocked" | "Unlocked";
  infantryTier: string;
  lancerTier: string;
  marksmanTier: string;
  avatarUrl?: string | null;
  forUserId?: string | null;
}): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = createPlayerProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid member payload.",
    };
  }

  const supabase = await createClient();
  const isUnlinked = !input.forUserId;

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
    p_for_user_id: input.forUserId ?? null,
    p_unlinked: isUnlinked,
  });

  if (error) {
    const msg = error.message.includes("idx_player_profiles_in_game_id_unique")
      ? "That In-game ID already exists in the alliance directory."
      : error.message;
    return { ok: false, message: msg };
  }

  const profileId = String(data);
  revalidateAllViews(profileId);
  return {
    ok: true,
    message: isUnlinked
      ? "Member record created (unlinked — you can assign a user or issue a claim code)."
      : "Member record created and linked.",
    profileId,
  };
}

export async function adminUpdateMemberAction(
  input: unknown
): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = updatePlayerProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid member update.",
    };
  }

  const supabase = await createClient();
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
    const msg = error.message.includes("idx_player_profiles_in_game_id_unique")
      ? "That In-game ID is already in use by another member."
      : error.message;
    return { ok: false, message: msg };
  }

  const result = data as { changes_count?: number } | null;
  revalidateAllViews(parsed.data.playerId);

  return {
    ok: true,
    message:
      (result?.changes_count ?? 0) > 0
        ? "Member record updated and recorded in progression history."
        : "No changes detected.",
  };
}

export async function adminDeleteMemberAction(
  playerId: string
): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("player_profiles")
    .delete()
    .eq("id", playerId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return {
    ok: true,
    message: "Member record and associated history deleted.",
  };
}

export async function adminLinkUserToProfileAction(input: {
  profileId: string;
  targetUserId: string | null;
}): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_link_user_to_profile", {
    p_profile_id: input.profileId,
    p_target_user_id: input.targetUserId,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews(input.profileId);
  return {
    ok: true,
    message: input.targetUserId
      ? "User account linked to player profile."
      : "User account unlinked from player profile.",
  };
}

export async function adminGenerateClaimCodeAction(
  playerId: string
): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("admin_create_profile_claim_token", {
    p_player_id: playerId,
    p_expires_hours: 72,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const result = data as { claim_code: string; expires_at: string };
  return {
    ok: true,
    message: "One-time claim code generated (valid for 72 hours).",
    claimCode: result.claim_code,
    expiresAt: result.expires_at,
  };
}

export async function adminCreateHeroAction(input: unknown): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = adminCatalogHeroSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid hero details.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("heroes").insert({
    name: parsed.data.name,
    generation: parsed.data.generation,
    hero_class: parsed.data.heroClass,
    rarity: parsed.data.rarity,
    sort_order: parsed.data.sortOrder,
    is_active: true,
  });

  if (error) {
    const msg = error.message.includes("idx_heroes_name_unique")
      ? "A hero with that name already exists."
      : error.message;
    return { ok: false, message: msg };
  }

  revalidateAllViews();
  return { ok: true, message: `Added ${parsed.data.name} to the Hero Catalog.` };
}

export async function adminToggleHeroActiveAction(input: {
  heroId: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("heroes")
    .update({ is_active: input.isActive })
    .eq("id", input.heroId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return {
    ok: true,
    message: input.isActive ? "Hero activated in catalog." : "Hero archived from catalog.",
  };
}

export async function adminCreateTroopTierAction(
  input: unknown
): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = adminTroopTierSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid troop tier.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("troop_tiers").insert({
    code: parsed.data.code.toUpperCase(),
    label: parsed.data.label,
    sort_order: parsed.data.sortOrder,
    is_active: true,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return { ok: true, message: `Added troop tier ${parsed.data.code.toUpperCase()}.` };
}

export async function adminCreateFurnaceLevelAction(
  input: unknown
): Promise<AdminActionResult> {
  await requireRoleContext(["admin"]);
  const parsed = adminFurnaceLevelSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid furnace level.",
    };
  }

  const normalizedCode = parsed.data.code.toUpperCase().startsWith("LV.")
    ? `Lv.${parsed.data.code.slice(3)}`
    : parsed.data.code.toUpperCase();

  const supabase = await createClient();
  const { error } = await supabase.from("furnace_levels").insert({
    code: normalizedCode,
    label: parsed.data.label,
    sort_order: parsed.data.sortOrder,
    is_active: true,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  return { ok: true, message: `Added furnace level ${normalizedCode}.` };
}

export async function adminUpdateAllianceSettingsAction(
  input: unknown
): Promise<AdminActionResult> {
  const ctx = await requireRoleContext(["admin"]);
  const parsed = adminAllianceSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid alliance settings.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("alliance_settings")
    .update({
      alliance_name: parsed.data.allianceName,
      alliance_tag: parsed.data.allianceTag.toUpperCase(),
      server_state: parsed.data.serverState,
      updated_by: ctx.user.id,
    })
    .eq("id", 1);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateAllViews();
  revalidatePath("/(app)", "layout");
  return { ok: true, message: "Alliance settings saved." };
}

export async function adminResetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<AdminActionResult> {
  const ctx = await requireRoleContext(["admin"]);
  const parsed = adminResetPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid temporary password.",
    };
  }

  if (parsed.data.userId === ctx.user.id) {
    return {
      ok: false,
      message: "Use Account Settings to change your own Admin password.",
    };
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return {
      ok: false,
      message:
        "Server SUPABASE_SERVICE_ROLE_KEY is not configured. Configure it in server environment variables or reset the user's password in Supabase Auth Dashboard.",
    };
  }

  const { url } = getSupabaseEnv();
  const adminClient = createSupabaseAdminClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await adminClient.auth.admin.updateUserById(
    parsed.data.userId,
    { password: parsed.data.newPassword }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  return {
    ok: true,
    message: "Temporary password saved. Share it privately with the player.",
  };
}
