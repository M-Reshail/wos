import { describe, expect, it } from "vitest";
import {
  canAccessLeaderDashboard,
  canAssignLeaderRole,
  canDeletePlayerProfile,
  canManageSystem,
  canModifyPlayerProfile,
  canSearchAllianceDirectory,
  canViewPlayerProfile,
} from "@/lib/auth/permissions";

describe("Role-Based Access Control (Admin / Leader / Player)", () => {
  const adminId = "admin-1";
  const leaderId = "leader-1";
  const player1Id = "player-1";
  const player2Id = "player-2";

  it("restricts leader dashboard and global search to Leader and Admin", () => {
    expect(canAccessLeaderDashboard("admin")).toBe(true);
    expect(canAccessLeaderDashboard("leader")).toBe(true);
    expect(canAccessLeaderDashboard("player")).toBe(false);

    expect(canSearchAllianceDirectory("admin")).toBe(true);
    expect(canSearchAllianceDirectory("leader")).toBe(true);
    expect(canSearchAllianceDirectory("player")).toBe(false);
  });

  it("restricts system management and member deletion to Admin only", () => {
    expect(canManageSystem("admin")).toBe(true);
    expect(canManageSystem("leader")).toBe(false);
    expect(canManageSystem("player")).toBe(false);

    expect(canDeletePlayerProfile("admin")).toBe(true);
    expect(canDeletePlayerProfile("leader")).toBe(false);
    expect(canDeletePlayerProfile("player")).toBe(false);
  });

  it("prevents players from viewing or modifying other players' profiles", () => {
    expect(
      canViewPlayerProfile({
        actorRole: "player",
        actorUserId: player1Id,
        profileOwnerUserId: player1Id,
      })
    ).toBe(true);

    expect(
      canViewPlayerProfile({
        actorRole: "player",
        actorUserId: player1Id,
        profileOwnerUserId: player2Id,
      })
    ).toBe(false);

    expect(
      canModifyPlayerProfile({
        actorRole: "player",
        actorUserId: player1Id,
        profileOwnerUserId: player2Id,
      })
    ).toBe(false);
  });

  it("enforces Leader read-only access on other players' records", () => {
    expect(
      canViewPlayerProfile({
        actorRole: "leader",
        actorUserId: leaderId,
        profileOwnerUserId: player1Id,
      })
    ).toBe(true);

    expect(
      canModifyPlayerProfile({
        actorRole: "leader",
        actorUserId: leaderId,
        profileOwnerUserId: player1Id,
      })
    ).toBe(false);

    expect(
      canModifyPlayerProfile({
        actorRole: "leader",
        actorUserId: leaderId,
        profileOwnerUserId: leaderId,
      })
    ).toBe(true);
  });

  it("allows Admin to grant/revoke Leader while preventing self-modification or Admin promotion", () => {
    expect(
      canAssignLeaderRole("admin", adminId, player1Id, "player", "leader").allowed
    ).toBe(true);
    expect(
      canAssignLeaderRole("admin", adminId, leaderId, "leader", "player").allowed
    ).toBe(true);

    expect(
      canAssignLeaderRole("leader", leaderId, player1Id, "player", "leader").allowed
    ).toBe(false);
    expect(
      canAssignLeaderRole("admin", adminId, adminId, "admin", "player").allowed
    ).toBe(false);
    expect(
      canAssignLeaderRole("admin", adminId, player1Id, "player", "admin").allowed
    ).toBe(false);
  });
});
