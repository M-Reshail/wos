import { LeaderPermissionsManager } from "@/components/admin/leader-permissions-manager";
import { requireRoleContext } from "@/lib/auth/session";
import {
  listAdminUsersAndProfiles,
  listRoleAssignmentAudit,
} from "@/lib/services/admin";

export default async function AdminPermissionsPage() {
  await requireRoleContext(["admin"]);
  const [{ users }, auditRows] = await Promise.all([
    listAdminUsersAndProfiles(),
    listRoleAssignmentAudit(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leader Permissions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Authorize trusted officers to view the alliance directory, compare members, and
          inspect progression histories.
        </p>
      </div>

      <LeaderPermissionsManager users={users} auditRows={auditRows} />
    </div>
  );
}
