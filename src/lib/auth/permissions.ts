import type { AppRole } from "@/types/database";

export function isLeadershipRole(role: AppRole | null | undefined): boolean {
  return role === "admin" || role === "leader";
}

export function isAdminRole(role: AppRole | null | undefined): boolean {
  return role === "admin";
}

export function canAccessLeaderDashboard(role: AppRole | null | undefined): boolean {
  return isLeadershipRole(role);
}

export function canManageSystem(role: AppRole | null | undefined): boolean {
  return isAdminRole(role);
}

export function canAssignLeaderRole(
  actorRole: AppRole | null | undefined,
  actorId: string,
  targetUserId: string,
  targetCurrentRole: AppRole,
  requestedRole: AppRole
): { allowed: boolean; reason?: string } {
  if (actorRole !== "admin") {
    return { allowed: false, reason: "Only the Admin can modify role permissions." };
  }
  if (actorId === targetUserId) {
    return { allowed: false, reason: "Admin cannot change their own role." };
  }
  if (requestedRole === "admin") {
    return {
      allowed: false,
      reason: "Only the initial system owner can hold the Admin role.",
    };
  }
  if (targetCurrentRole === "admin") {
    return {
      allowed: false,
      reason: "Cannot modify the system owner's Admin role.",
    };
  }
  return { allowed: true };
}

export function canModifyPlayerProfile(options: {
  actorRole: AppRole | null | undefined;
  actorUserId: string;
  profileOwnerUserId: string | null;
}): boolean {
  if (!options.actorRole) return false;
  if (options.actorRole === "admin") return true;
  if (!options.profileOwnerUserId) return false;
  return options.actorUserId === options.profileOwnerUserId;
}

export function canViewPlayerProfile(options: {
  actorRole: AppRole | null | undefined;
  actorUserId: string;
  profileOwnerUserId: string | null;
}): boolean {
  if (!options.actorRole) return false;
  if (options.actorRole === "admin" || options.actorRole === "leader") return true;
  if (!options.profileOwnerUserId) return false;
  return options.actorUserId === options.profileOwnerUserId;
}

export function canDeletePlayerProfile(role: AppRole | null | undefined): boolean {
  return role === "admin";
}

export function canSearchAllianceDirectory(role: AppRole | null | undefined): boolean {
  return role === "admin" || role === "leader";
}
