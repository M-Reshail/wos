"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Save,
  Trash2,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Switch } from "@/components/ui/switch";
import {
  adminDeleteMemberAction,
  adminGenerateClaimCodeAction,
  adminLinkUserToProfileAction,
  adminUpdateMemberAction,
} from "@/app/(app)/admin/actions";
import type { AdminUserWithProfile } from "@/lib/services/admin";
import type {
  FurnaceLevelItem,
  HeliosStatus,
  MemberFullDetail,
  TroopTierItem,
} from "@/types/database";

export function AdminMemberEditor({
  member,
  furnaceLevels,
  troopTiers,
  users,
}: {
  member: MemberFullDetail;
  furnaceLevels: FurnaceLevelItem[];
  troopTiers: TroopTierItem[];
  users: AdminUserWithProfile[];
}) {
  const router = useRouter();

  const [playerName, setPlayerName] = useState(member.player_name);
  const [inGameId, setInGameId] = useState(member.in_game_id);
  const [allianceName, setAllianceName] = useState(member.alliance_name);
  const [furnaceLevel, setFurnaceLevel] = useState(member.furnace_level);
  const [heliosUnlocked, setHeliosUnlocked] = useState(
    member.helios_status === "Unlocked"
  );
  const [infantryTier, setInfantryTier] = useState(member.infantry_tier);
  const [lancerTier, setLancerTier] = useState(member.lancer_tier);
  const [marksmanTier, setMarksmanTier] = useState(member.marksman_tier);
  const [saving, setSaving] = useState(false);

  const [selectedUserId, setSelectedUserId] = useState(member.user_id ?? "");
  const [linking, setLinking] = useState(false);
  const [claimCode, setClaimCode] = useState<string | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const availableUsers = users.filter(
    (u) => u.linked_profile === null || u.id === member.user_id
  );
  const linkedUser = users.find((u) => u.id === member.user_id);

  async function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextHelios: HeliosStatus = heliosUnlocked ? "Unlocked" : "Not Unlocked";
      const res = await adminUpdateMemberAction({
        playerId: member.id,
        playerName,
        inGameId,
        allianceName,
        furnaceLevel,
        heliosStatus: nextHelios,
        infantryTier,
        lancerTier,
        marksmanTier,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleLinkUser() {
    if (!selectedUserId) {
      toast.error("Select a user account to link.");
      return;
    }
    setLinking(true);
    try {
      const res = await adminLinkUserToProfileAction({
        profileId: member.id,
        targetUserId: selectedUserId,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setClaimCode(null);
      router.refresh();
    } finally {
      setLinking(false);
    }
  }

  async function handleUnlinkUser() {
    setLinking(true);
    try {
      const res = await adminLinkUserToProfileAction({
        profileId: member.id,
        targetUserId: null,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setSelectedUserId("");
      router.refresh();
    } finally {
      setLinking(false);
    }
  }

  async function handleGenerateClaimCode() {
    setGeneratingCode(true);
    try {
      const res = await adminGenerateClaimCodeAction(member.id);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      setClaimCode(res.claimCode ?? null);
      toast.success(res.message);
    } finally {
      setGeneratingCode(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await adminDeleteMemberAction(member.id);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      router.push("/dashboard/members");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Edit Member Record */}
      <Card className="border-border/90 bg-card/95">
        <CardHeader>
          <CardTitle className="text-lg">Admin Member Editor</CardTitle>
          <CardDescription>
            Directly edit this member&apos;s profile, furnace, troops, or Helios status.
            All Admin edits are recorded in the permanent progression log.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveMember} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="adm-ed-name">Player Name</Label>
                <Input
                  id="adm-ed-name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-ed-id">In-game ID</Label>
                <Input
                  id="adm-ed-id"
                  className="font-mono"
                  value={inGameId}
                  onChange={(e) => setInGameId(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-ed-alliance">Alliance</Label>
                <Input
                  id="adm-ed-alliance"
                  placeholder="Enter alliance name"
                  value={allianceName}
                  onChange={(e) => setAllianceName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 items-end">
              <div className="space-y-1.5">
                <Label>Furnace Level</Label>
                <Select value={furnaceLevel} onValueChange={setFurnaceLevel}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {furnaceLevels.map((lvl) => (
                      <SelectItem key={lvl.code} value={lvl.code}>
                        {lvl.code} — {lvl.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/40 px-4 py-2">
                <div>
                  <Label className="text-sm">Helios Status</Label>
                  <p className="text-xs text-muted-foreground">
                    {heliosUnlocked ? "Unlocked" : "Not Unlocked"}
                  </p>
                </div>
                <Switch
                  checked={heliosUnlocked}
                  onCheckedChange={setHeliosUnlocked}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Infantry</Label>
                <Select value={infantryTier} onValueChange={setInfantryTier}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {troopTiers.map((t) => (
                      <SelectItem key={t.code} value={t.code}>
                        {t.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Lancer</Label>
                <Select value={lancerTier} onValueChange={setLancerTier}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {troopTiers.map((t) => (
                      <SelectItem key={t.code} value={t.code}>
                        {t.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Marksman</Label>
                <Select value={marksmanTier} onValueChange={setMarksmanTier}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {troopTiers.map((t) => (
                      <SelectItem key={t.code} value={t.code}>
                        {t.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" disabled={saving} className="gap-2 font-semibold">
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Member Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Account Ownership & Claim Code */}
      <Card className="border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Link2 className="size-4 text-primary" aria-hidden="true" />
            Account Association &amp; Anti-Hijack Claim Code
          </CardTitle>
          <CardDescription>
            Link a registered user directly or generate a single-use claim code so the
            real player can claim this profile safely.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {linkedUser ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/40 p-4">
              <div>
                <p className="text-sm font-medium">
                  Linked to {linkedUser.full_name || `ID: ${linkedUser.in_game_id}`}
                </p>
                <p className="text-xs font-mono text-muted-foreground">
                  ID: {linkedUser.in_game_id} ({linkedUser.role})
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={linking}
                onClick={handleUnlinkUser}
                className="gap-1.5"
              >
                <Unlink className="size-4" />
                Unlink Account
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 space-y-1.5 w-full">
                  <Label>Direct Link to Registered User</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose unlinked user..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          ID: {u.in_game_id} {u.full_name ? `(${u.full_name})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  onClick={handleLinkUser}
                  disabled={linking || !selectedUserId}
                  className="gap-1.5"
                >
                  <Link2 className="size-4" />
                  Link User
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateClaimCode}
                  disabled={generatingCode}
                  className="gap-1.5 border-primary/30"
                >
                  {generatingCode ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <KeyRound className="size-4 text-primary" />
                  )}
                  Generate One-Time Claim Code
                </Button>
                <span className="text-xs text-muted-foreground">
                  Share this code privately with the player alongside In-game ID{" "}
                  <span className="font-mono text-foreground">{member.in_game_id}</span>.
                </span>
              </div>

              {claimCode ? (
                <Alert className="border-primary/40 bg-primary/10">
                  <KeyRound className="size-4 text-primary" />
                  <AlertTitle>One-Time Claim Code (shown once)</AlertTitle>
                  <AlertDescription className="flex items-center justify-between gap-3 mt-1">
                    <code className="font-mono text-base font-bold text-primary">
                      {claimCode}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(claimCode);
                        toast.success("Claim code copied.");
                      }}
                    >
                      <Copy className="size-3.5 mr-1.5" />
                      Copy
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/35 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Permanently remove this member record and its progression history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive" className="gap-2">
                <Trash2 className="size-4" />
                Delete Member Record
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>Delete {member.player_name}?</DialogTitle>
                <DialogDescription>
                  This permanently removes player profile #{member.in_game_id}, troop
                  records, hero roster, and progression history. This cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
