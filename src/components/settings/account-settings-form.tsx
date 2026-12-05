"use client";

import { useState } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RoleBadge } from "@/components/shared/role-badge";
import {
  changePasswordAction,
  updateAccountNameAction,
} from "@/app/(app)/settings/actions";
import type { AppUser } from "@/types/database";

export function AccountSettingsForm({
  user,
  linkedProfile,
}: {
  user: AppUser;
  linkedProfile: {
    id: string;
    player_name: string;
    in_game_id: string;
  } | null;
}) {
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [savingName, setSavingName] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      const res = await updateAccountNameAction({ fullName });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await changePasswordAction({ password, confirmPassword });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setPassword("");
      setConfirmPassword("");
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-lg">Account Overview</CardTitle>
          <CardDescription>
            Role permissions are enforced server-side and managed by the Alliance Admin.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border/70 bg-muted/40 p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">In-game Login ID</span>
              <span className="font-mono text-foreground">{user.in_game_id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Assigned Role</span>
              <RoleBadge role={user.role} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Linked Player</span>
              <span className="font-medium text-foreground">
                {linkedProfile
                  ? `${linkedProfile.player_name} (#${linkedProfile.in_game_id})`
                  : "Not linked"}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="acc-fullname">Display Name</Label>
              <Input
                id="acc-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Commander Name"
                required
              />
            </div>
            <Button type="submit" disabled={savingName} className="w-full sm:w-auto gap-2">
              {savingName ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Display Name
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
            Security &amp; Password
          </CardTitle>
          <CardDescription>
            Update your login password. Minimum 8 characters recommended.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="settings-pass">New Password</Label>
              <Input
                id="settings-pass"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-pass-confirm">Confirm New Password</Label>
              <Input
                id="settings-pass-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="outline" disabled={savingPass} className="w-full sm:w-auto">
              {savingPass ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Password"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
