import Link from "next/link";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserManagementTable } from "@/components/admin/user-management-table";
import { requireRoleContext } from "@/lib/auth/session";
import { listAdminUsersAndProfiles } from "@/lib/services/admin";

export default async function AdminUsersPage() {
  const ctx = await requireRoleContext(["admin"]);
  const { users, unlinkedProfiles } = await listAdminUsersAndProfiles();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Inspect user accounts, suspend or reactivate access, and associate existing
            unlinked member profiles.
          </p>
        </div>
        <Button variant="outline" asChild className="gap-1.5">
          <Link href="/dashboard/members">
            <Users className="size-4 text-primary" />
            Manage Member Profiles
          </Link>
        </Button>
      </div>

      <UserManagementTable
        currentAdminId={ctx.user.id}
        users={users}
        unlinkedProfiles={unlinkedProfiles}
      />
    </div>
  );
}
