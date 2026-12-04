"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, History, Loader2, Shield, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoleBadge } from "@/components/shared/role-badge";
import { adminAssignRoleAction } from "@/app/(app)/admin/actions";
import type {
  AdminUserWithProfile,
  RoleAssignmentAuditRow,
} from "@/lib/services/admin";

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function LeaderPermissionsManager({
  users,
  auditRows,
}: {
  users: AdminUserWithProfile[];
  auditRows: RoleAssignmentAuditRow[];
}) {
  const router = useRouter();
  const [reasonByUser, setReasonByUser] = useState<Record<string, string>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  async function handleRoleChange(
    user: AdminUserWithProfile,
    newRole: "player" | "leader"
  ) {
    setBusyUserId(user.id);
    try {
      const res = await adminAssignRoleAction({
        userId: user.id,
        newRole,
        reason: reasonByUser[user.id] ?? undefined,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setReasonByUser((prev) => ({ ...prev, [user.id]: "" }));
      router.refresh();
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/90 bg-card/95 gold-glow-subtle">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="size-5 text-primary" aria-hidden="true" />
            Leader Role Authorization
          </CardTitle>
          <CardDescription>
            Grant or revoke read-only Leader permissions for alliance officers. Only the
            initial system owner holds Admin privileges.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70">
                  <TableHead>Account</TableHead>
                  <TableHead>Player Record</TableHead>
                  <TableHead>Current Role</TableHead>
                  <TableHead>Audit Note (optional)</TableHead>
                  <TableHead className="text-right">Permission Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const busy = busyUserId === u.id;
                  return (
                    <TableRow key={u.id} className="border-border/60">
                      <TableCell>
                        <div className="font-medium">{u.full_name || "Unnamed"}</div>
                        <div className="text-xs font-mono text-muted-foreground">
                          ID: {u.in_game_id}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {u.linked_profile
                          ? `${u.linked_profile.player_name} (#${u.linked_profile.in_game_id})`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={u.role} />
                      </TableCell>
                      <TableCell>
                        {u.role === "admin" ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <Input
                            value={reasonByUser[u.id] ?? ""}
                            onChange={(e) =>
                              setReasonByUser((prev) => ({
                                ...prev,
                                [u.id]: e.target.value,
                              }))
                            }
                            placeholder="e.g. Promoted to R4 officer"
                            className="h-8 text-xs max-w-xs"
                          />
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {u.role === "admin" ? (
                          <Badge
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300 text-xs"
                          >
                            System Owner
                          </Badge>
                        ) : u.role === "player" ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleRoleChange(u, "leader")}
                            className="gap-1.5 font-semibold"
                          >
                            {busy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Shield className="size-3.5" />
                            )}
                            Grant Leader
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => handleRoleChange(u, "player")}
                            className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                          >
                            {busy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <ShieldOff className="size-3.5" />
                            )}
                            Revoke Leader
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="size-4 text-primary" aria-hidden="true" />
            Role Assignment Audit Trail
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {auditRows.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No role changes recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/70">
                    <TableHead>Date</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Previous</TableHead>
                    <TableHead>New Role</TableHead>
                    <TableHead>Assigned By</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditRows.map((row) => (
                    <TableRow key={row.id} className="border-border/60">
                      <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateTime(row.created_at)}
                      </TableCell>
                      <TableCell className="text-sm font-medium font-mono">
                        {row.target_name
                          ? `${row.target_name} (#${row.target_in_game_id})`
                          : `#${row.target_in_game_id}`}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.previous_role ?? "—"}
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={row.new_role} />
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {row.assigned_by_label ?? "System"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.reason ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
