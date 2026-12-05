import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { AppUser, RoleAssignmentItem } from "@/types/database";

export interface AdminUserWithProfile extends AppUser {
  linked_profile: {
    id: string;
    player_name: string;
    in_game_id: string;
    furnace_level: string;
  } | null;
}

export interface UnlinkedProfileOption {
  id: string;
  player_name: string;
  in_game_id: string;
  furnace_level: string;
}

export interface RoleAssignmentAuditRow extends RoleAssignmentItem {
  target_in_game_id: string;
  target_name: string | null;
  assigned_by_label: string | null;
}

const fetchAdminUsersCached = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("id, in_game_id, email, full_name, role, is_active, created_at, updated_at")
    .order("created_at", { ascending: true });
  return (data ?? []) as AppUser[];
});

export async function listAdminUsersAndProfiles(): Promise<{
  users: AdminUserWithProfile[];
  unlinkedProfiles: UnlinkedProfileOption[];
}> {
  const supabase = await createClient();

  const [usersData, { data: profilesData }] = await Promise.all([
    fetchAdminUsersCached(),
    supabase
      .from("player_profiles")
      .select("id, user_id, player_name, in_game_id, furnace_level")
      .order("player_name", { ascending: true }),
  ]);

  const profileByUserId = new Map<string, AdminUserWithProfile["linked_profile"]>();
  const unlinkedProfiles: UnlinkedProfileOption[] = [];

  for (const profile of profilesData ?? []) {
    if (profile.user_id) {
      profileByUserId.set(profile.user_id, {
        id: profile.id,
        player_name: profile.player_name,
        in_game_id: profile.in_game_id,
        furnace_level: profile.furnace_level,
      });
    } else {
      unlinkedProfiles.push({
        id: profile.id,
        player_name: profile.player_name,
        in_game_id: profile.in_game_id,
        furnace_level: profile.furnace_level,
      });
    }
  }

  const users: AdminUserWithProfile[] = ((usersData ?? []) as AppUser[]).map((u) => ({
    ...u,
    linked_profile: profileByUserId.get(u.id) ?? null,
  }));

  return { users, unlinkedProfiles };
}

export async function listRoleAssignmentAudit(): Promise<RoleAssignmentAuditRow[]> {
  const supabase = await createClient();

  const [{ data: assignments }, usersData] = await Promise.all([
    supabase
      .from("role_assignments")
      .select("id, user_id, previous_role, new_role, assigned_by, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    fetchAdminUsersCached(),
  ]);

  const userMap = new Map(
    (usersData ?? []).map((u) => [
      u.id,
      { in_game_id: u.in_game_id, full_name: u.full_name },
    ])
  );

  return ((assignments ?? []) as RoleAssignmentItem[]).map((item) => {
    const target = userMap.get(item.user_id);
    const actor = item.assigned_by ? userMap.get(item.assigned_by) : null;
    return {
      ...item,
      target_in_game_id: target?.in_game_id ?? "Unknown",
      target_name: target?.full_name ?? null,
      assigned_by_label: actor
        ? actor.full_name
          ? `${actor.full_name} (#${actor.in_game_id})`
          : `#${actor.in_game_id}`
        : "System",
    };
  });
}
