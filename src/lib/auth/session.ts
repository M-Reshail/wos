import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getRoleHomePath } from "@/lib/constants/game";
import type { AllianceSettings, AppRole, AppUser } from "@/types/database";

export interface AuthContext {
  user: AppUser;
  ownProfile: {
    id: string;
    player_name: string;
    in_game_id: string;
    furnace_level: string;
    helios_status: "Not Unlocked" | "Unlocked";
    avatar_url: string | null;
  } | null;
  allianceSettings: AllianceSettings;
}

const DEFAULT_ALLIANCE_SETTINGS: AllianceSettings = {
  id: 1,
  alliance_name: "Frostguard Vanguard",
  alliance_tag: "FGV",
  server_state: "State 2977",
  updated_by: null,
  updated_at: new Date(0).toISOString(),
};

export async function getOptionalAuthContext(): Promise<AuthContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return null;
  }

  const [{ data: userRow }, { data: ownProfile }, { data: settingsRow }] =
    await Promise.all([
      supabase
        .from("users")
        .select("id, in_game_id, email, full_name, role, is_active, created_at, updated_at")
        .eq("id", authUser.id)
        .maybeSingle(),
      supabase
        .from("player_profiles")
        .select("id, player_name, in_game_id, furnace_level, helios_status, avatar_url")
        .eq("user_id", authUser.id)
        .maybeSingle(),
      supabase
        .from("alliance_settings")
        .select("id, alliance_name, alliance_tag, server_state, updated_by, updated_at")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  if (!userRow) {
    return null;
  }

  return {
    user: userRow as AppUser,
    ownProfile: ownProfile ?? null,
    allianceSettings: (settingsRow as AllianceSettings | null) ?? DEFAULT_ALLIANCE_SETTINGS,
  };
}

export async function requireAuthContext(): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=setup");
  }

  const context = await getOptionalAuthContext();
  if (!context) {
    redirect("/login");
  }

  if (!context.user.is_active) {
    redirect("/login?error=inactive");
  }

  return context;
}

export async function requireRoleContext(
  allowedRoles: readonly AppRole[]
): Promise<AuthContext> {
  const context = await requireAuthContext();

  if (!allowedRoles.includes(context.user.role)) {
    redirect(getRoleHomePath(context.user.role));
  }

  return context;
}
