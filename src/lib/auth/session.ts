import { cache } from "react";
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

async function fetchAuthContextUncached(): Promise<AuthContext | null> {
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

/**
 * Per-request memoized auth context for Server Components (layouts + pages).
 * Prevents duplicate `supabase.auth.getUser()` and profile queries within one render.
 */
export const getOptionalAuthContext = cache(fetchAuthContextUncached);

async function enforceAuthContext(
  loader: () => Promise<AuthContext | null>
): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=setup");
  }

  const context = await loader();
  if (!context) {
    redirect("/login");
  }

  if (!context.user.is_active) {
    redirect("/login?error=inactive");
  }

  return context;
}

export async function requireAuthContext(): Promise<AuthContext> {
  return enforceAuthContext(getOptionalAuthContext);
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

/**
 * Uncached variants for Server Actions so pre-mutation auth checks do not prime
 * React `cache()` before post-mutation `revalidatePath` renders run.
 */
export async function requireActionAuthContext(): Promise<AuthContext> {
  return enforceAuthContext(fetchAuthContextUncached);
}

export async function requireActionRoleContext(
  allowedRoles: readonly AppRole[]
): Promise<AuthContext> {
  const context = await requireActionAuthContext();

  if (!allowedRoles.includes(context.user.role)) {
    redirect(getRoleHomePath(context.user.role));
  }

  return context;
}
