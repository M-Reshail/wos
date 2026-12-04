"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  Search,
  ShieldBan,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoleBadge } from "@/components/shared/role-badge";
import {
  adminLinkUserToProfileAction,
  adminResetUserPasswordAction,
  adminToggleUserActiveAction,
} from "@/app/(app)/admin/actions";
import type {
  AdminUserWithProfile,
  UnlinkedProfileOption,
} from "@/lib/services/admin";

export function UserManagementTable({
  currentAdminId,
  users,
  unlinkedProfiles,
}: {
  currentAdminId: string;
  users: AdminUserWithProfile[];
  unlinkedProfiles: UnlinkedProfileOption[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [linkModalUser, setLinkModalUser] =
    useState<AdminUserWithProfile | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [linking, setLinking] = useState(false);

  const [resetModalUser, setResetModalUser] =
    useState<AdminUserWithProfile | null>(null);
  const [tempPassword, setTempPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.in_game_id.toLowerCase().includes(q) ||
      (u.full_name ?? "").toLowerCase().includes(q) ||
      (u.linked_profile?.player_name ?? "").toLowerCase().includes(q) ||
      (u.linked_profile?.in_game_id ?? "").toLowerCase().includes(q)
    );
  });

  async function handleToggleActive(user: AdminUserWithProfile) {
    setBusyUserId(user.id);
    try {
      const res = await adminToggleUserActiveAction({
        userId: user.id,
        isActive: !user.is_active,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      router.refresh();
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleLinkProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!linkModalUser || !selectedProfileId) return;
    setLinking(true);
    try {
      const res = await adminLinkUserToProfileAction({
        profileId: selectedProfileId,
        targetUserId: linkModalUser.id,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setLinkModalUser(null);
      setSelectedProfileId("");
      router.refresh();
    } finally {
      setLinking(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetModalUser) return;
    setResettingPassword(true);
    try {
      const res = await adminResetUserPasswordAction({
        userId: resetModalUser.id,
        newPassword: tempPassword,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setResetModalUser(null);
      setTempPassword("");
    } finally {
      setResettingPassword(false);
    }
  }

  return (
    <>
      <Card className="border-border/90 bg-card/95">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="text-lg">Registered Accounts ({users.length})</CardTitle>
          <div className="relative w-full sm:w-72">
            <Search
              className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search In-game ID or name..."
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70">
                  <TableHead>User &amp; In-game Login ID</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Linked Member Profile</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((u) => {
                  const isSelf = u.id === currentAdminId;
                  const isOwner = u.role === "admin";
                  const busy = busyUserId === u.id;
                  return (
                    <TableRow key={u.id} className="border-border/60">
                      <TableCell>
                        <div className="font-medium">
                          {u.full_name || "Unnamed User"}
                        </div>
                        <div className="text-xs font-mono text-muted-foreground">
                          ID: {u.in_game_id}
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={u.role} />
                      </TableCell>
                      <TableCell>
                        {u.linked_profile ? (
                          <Link
                            href={`/dashboard/members/${u.linked_profile.id}`}
                            className="text-sm text-primary hover:underline font-medium"
                          >
                            {u.linked_profile.player_name}{" "}
                            <span className="font-mono text-xs text-muted-foreground">
                              (#{u.linked_profile.in_game_id} •{" "}
                              {u.linked_profile.furnace_level})
                            </span>
                          </Link>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              No linked profile
                            </span>
                            {unlinkedProfiles.length > 0 ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs gap-1"
                                onClick={() => {
                                  setLinkModalUser(u);
                                  setSelectedProfileId(unlinkedProfiles[0]?.id ?? "");
                                }}
                              >
                                <Link2 className="size-3" />
                                Link
                              </Button>
                            ) : null}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {u.is_active ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/10 dark:text-emerald-300 gap-1"
                          >
                            <CheckCircle2 className="size-3" />
                            Active
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-destructive/40 bg-destructive/10 text-destructive gap-1"
                          >
                            <UserX className="size-3" />
                            Suspended
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {isSelf || isOwner ? (
                          <span className="text-xs text-muted-foreground">
                            Protected Owner
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setResetModalUser(u);
                                setTempPassword("");
                              }}
                              className="gap-1.5"
                            >
                              <KeyRound className="size-3.5 text-primary" />
                              Reset Password
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={u.is_active ? "outline" : "default"}
                              disabled={busy}
                              onClick={() => handleToggleActive(u)}
                              className="gap-1.5"
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : u.is_active ? (
                                <ShieldBan className="size-3.5 text-destructive" />
                              ) : (
                                <ShieldCheck className="size-3.5" />
                              )}
                              {u.is_active ? "Suspend" : "Activate"}
                            </Button>
                          </div>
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

      <Dialog
        open={linkModalUser !== null}
        onOpenChange={(open) => {
          if (!open) setLinkModalUser(null);
        }}
      >
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle>Link Existing Profile to Account</DialogTitle>
            <DialogDescription>
              Associate an unlinked alliance member profile with In-game ID{" "}
              <strong className="font-mono">{linkModalUser?.in_game_id}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLinkProfile} className="space-y-4">
            <div className="space-y-2">
              <Label>Unlinked Member Profile</Label>
              <Select
                value={selectedProfileId}
                onValueChange={setSelectedProfileId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose profile..." />
                </SelectTrigger>
                <SelectContent>
                  {unlinkedProfiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.player_name} (#{p.in_game_id} • {p.furnace_level})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={linking} className="w-full font-semibold">
              {linking ? "Linking..." : "Confirm Account Association"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={resetModalUser !== null}
        onOpenChange={(open) => {
          if (!open) setResetModalUser(null);
        }}
      >
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle>Set Temporary Password</DialogTitle>
            <DialogDescription>
              Reset password for{" "}
              <strong>{resetModalUser?.full_name || "Member"}</strong> (In-game ID{" "}
              <span className="font-mono">{resetModalUser?.in_game_id}</span>).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-temp-pass">New Temporary Password</Label>
              <Input
                id="admin-temp-pass"
                type="password"
                placeholder="Minimum 8 characters"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              disabled={resettingPassword}
              className="w-full font-semibold"
            >
              {resettingPassword ? "Updating..." : "Save Temporary Password"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
