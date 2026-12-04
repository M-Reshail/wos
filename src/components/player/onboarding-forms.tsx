"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldPlus, UserPlus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HELIOS_STATUSES } from "@/lib/constants/game";
import {
  claimPlayerProfileAction,
  createPlayerProfileAction,
} from "@/app/(app)/player/actions";
import type { FurnaceLevelItem, HeliosStatus, TroopTierItem } from "@/types/database";

export function OnboardingForms({
  defaultPlayerName,
  defaultInGameId,
  furnaceLevels,
  troopTiers,
}: {
  defaultPlayerName: string;
  defaultInGameId: string;
  furnaceLevels: FurnaceLevelItem[];
  troopTiers: TroopTierItem[];
}) {
  const router = useRouter();

  const defaultFurnace =
    furnaceLevels.find((f) => f.code === "FC1")?.code ??
    furnaceLevels[furnaceLevels.length - 1]?.code ??
    "Lv.30";
  const defaultTier = troopTiers[0]?.code ?? "T9";

  // Create Profile State
  const [playerName, setPlayerName] = useState(defaultPlayerName);
  const [inGameId, setInGameId] = useState(defaultInGameId);
  const [allianceName, setAllianceName] = useState("");
  const [furnaceLevel, setFurnaceLevel] = useState(defaultFurnace);
  const [heliosStatus, setHeliosStatus] = useState<HeliosStatus>("Not Unlocked");
  const [infantryTier, setInfantryTier] = useState(defaultTier);
  const [lancerTier, setLancerTier] = useState(defaultTier);
  const [marksmanTier, setMarksmanTier] = useState(defaultTier);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [creating, setCreating] = useState(false);

  // Claim Profile State
  const [claimInGameId, setClaimInGameId] = useState(defaultInGameId);
  const [claimCode, setClaimCode] = useState("");
  const [claiming, setClaiming] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createPlayerProfileAction({
        playerName,
        inGameId,
        allianceName,
        furnaceLevel,
        heliosStatus,
        infantryTier,
        lancerTier,
        marksmanTier,
        avatarUrl: avatarUrl || null,
      });

      if (!res.ok) {
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      router.push("/player");
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setClaiming(true);
    try {
      const res = await claimPlayerProfileAction({
        inGameId: claimInGameId,
        claimCode,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      router.push("/player");
      router.refresh();
    } finally {
      setClaiming(false);
    }
  }

  return (
    <Tabs defaultValue="create" className="w-full max-w-3xl">
      <TabsList className="grid w-full grid-cols-2 bg-secondary/70">
        <TabsTrigger value="create" className="gap-2">
          <UserPlus className="size-4" aria-hidden="true" />
          Create New Profile
        </TabsTrigger>
        <TabsTrigger value="claim" className="gap-2">
          <KeyRound className="size-4" aria-hidden="true" />
          Claim Existing Record
        </TabsTrigger>
      </TabsList>

      <TabsContent value="create" className="mt-4">
        <Card className="border-border/90 bg-card/95 gold-glow-subtle">
          <CardHeader>
            <CardTitle>Create Your Commander Profile</CardTitle>
            <CardDescription>
              Each account links to one unique In-game ID. Initial troop tiers and furnace
              level are recorded in your progression timeline.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="onb-name">Player Name</Label>
                  <Input
                    id="onb-name"
                    placeholder="e.g. FrostValkyrie"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="onb-id">In-game ID / Player Tag</Label>
                  <Input
                    id="onb-id"
                    placeholder="e.g. 433454545"
                    className="font-mono"
                    value={inGameId}
                    onChange={(e) => setInGameId(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="onb-alliance">Alliance Name (optional)</Label>
                  <Input
                    id="onb-alliance"
                    placeholder="Enter your alliance when joined"
                    value={allianceName}
                    onChange={(e) => setAllianceName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="onb-avatar">Profile Picture URL (optional)</Label>
                  <Input
                    id="onb-avatar"
                    type="url"
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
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

                <div className="space-y-2">
                  <Label>Helios Status</Label>
                  <Select
                    value={heliosStatus}
                    onValueChange={(v) => setHeliosStatus(v as HeliosStatus)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HELIOS_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Infantry Tier</Label>
                  <Select value={infantryTier} onValueChange={setInfantryTier}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {troopTiers.map((tier) => (
                        <SelectItem key={tier.code} value={tier.code}>
                          {tier.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Lancer Tier</Label>
                  <Select value={lancerTier} onValueChange={setLancerTier}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {troopTiers.map((tier) => (
                        <SelectItem key={tier.code} value={tier.code}>
                          {tier.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Marksman Tier</Label>
                  <Select value={marksmanTier} onValueChange={setMarksmanTier}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {troopTiers.map((tier) => (
                        <SelectItem key={tier.code} value={tier.code}>
                          {tier.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button type="submit" disabled={creating} className="w-full sm:w-auto font-semibold">
                {creating ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Creating Profile...
                  </>
                ) : (
                  <>
                    <ShieldPlus className="mr-2 size-4" />
                    Create My Profile
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="claim" className="mt-4">
        <Card className="border-border/90 bg-card/95">
          <CardHeader>
            <CardTitle>Claim Pre-Registered Member Record</CardTitle>
            <CardDescription>
              If an Alliance Admin already added your member record, enter your In-game ID
              and the single-use claim code they sent you. Nobody can claim an In-game ID
              without a valid Admin-issued code.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleClaim} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="claim-id">In-game ID</Label>
                <Input
                  id="claim-id"
                  className="font-mono"
                  placeholder="433454545"
                  value={claimInGameId}
                  onChange={(e) => setClaimInGameId(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="claim-code">One-Time Claim Code</Label>
                <Input
                  id="claim-code"
                  className="font-mono uppercase"
                  placeholder="WOS-XXXX-XXXX"
                  value={claimCode}
                  onChange={(e) => setClaimCode(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" disabled={claiming} className="font-semibold">
                {claiming ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Verifying Claim Code...
                  </>
                ) : (
                  "Verify & Link My Profile"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
