"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  Flame,
  History,
  Loader2,
  Save,
  Search,
  Snowflake,
  Sparkles,
  Swords,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  FurnaceBadge,
  HeliosBadge,
  HeroStarBadge,
  TroopTierBadge,
} from "@/components/shared/game-badges";
import { CompactHistoryTable } from "@/components/shared/history-timeline";
import { updatePlayerProgressAction } from "@/app/(app)/player/actions";
import type {
  FurnaceLevelItem,
  HeliosStatus,
  MemberFullDetail,
  TroopTierItem,
} from "@/types/database";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function PlayerProfileView({
  profile,
  furnaceLevels,
  troopTiers,
}: {
  profile: MemberFullDetail;
  furnaceLevels: FurnaceLevelItem[];
  troopTiers: TroopTierItem[];
}) {
  const router = useRouter();

  // Quick update state
  const [playerName, setPlayerName] = useState(profile.player_name);
  const [inGameId, setInGameId] = useState(profile.in_game_id);
  const [allianceName, setAllianceName] = useState(profile.alliance_name);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? "");
  const [furnaceLevel, setFurnaceLevel] = useState(profile.furnace_level);
  const [heliosUnlocked, setHeliosUnlocked] = useState(
    profile.helios_status === "Unlocked"
  );
  const [infantryTier, setInfantryTier] = useState(profile.infantry_tier);
  const [lancerTier, setLancerTier] = useState(profile.lancer_tier);
  const [marksmanTier, setMarksmanTier] = useState(profile.marksman_tier);
  const [saving, setSaving] = useState(false);

  // Self-scoped search state (never accesses other players)
  const [ownSearchQuery, setOwnSearchQuery] = useState("");
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function handleSaveUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextHelios: HeliosStatus = heliosUnlocked ? "Unlocked" : "Not Unlocked";
      const res = await updatePlayerProgressAction({
        playerId: profile.id,
        playerName,
        inGameId,
        allianceName,
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
        clearAvatar: !avatarUrl.trim() && Boolean(profile.avatar_url),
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

      if ((res.changesCount ?? 0) > 0) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleOwnSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setSearchStatus(null);
    try {
      const res = await fetch(
        `/api/members/search?q=${encodeURIComponent(ownSearchQuery.trim())}`
      );
      if (!res.ok) {
        setSearchStatus("Unable to verify profile search.");
        return;
      }
      const data = (await res.json()) as {
        scope: string;
        members: Array<{ player_name: string; in_game_id: string; furnace_level: string }>;
      };
      if (data.members.length === 0) {
        setSearchStatus(
          "No matching record found in your own profile. (Player search is strictly restricted to your own account.)"
        );
      } else {
        const match = data.members[0];
        setSearchStatus(
          `Matched your profile: ${match.player_name} (#${match.in_game_id}) — ${match.furnace_level}`
        );
      }
    } finally {
      setSearching(false);
    }
  }

  const initials = profile.player_name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "P";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-border/90 bg-card/95 gold-glow-subtle">
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16 border-2 border-primary/40">
                {profile.avatar_url ? (
                  <AvatarImage src={profile.avatar_url} alt={profile.player_name} />
                ) : null}
                <AvatarFallback className="bg-primary/15 text-primary text-lg font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">
                    {profile.player_name}
                  </h1>
                  <Badge variant="outline" className="font-mono text-xs border-border">
                    ID: {profile.in_game_id}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {profile.alliance_name || "No Alliance Assigned"}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <FurnaceBadge level={profile.furnace_level} />
                  <HeliosBadge status={profile.helios_status} />
                  <TroopTierBadge tier={profile.infantry_tier} labelPrefix="INF" />
                  <TroopTierBadge tier={profile.lancer_tier} labelPrefix="LAN" />
                  <TroopTierBadge tier={profile.marksman_tier} labelPrefix="MRK" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs text-muted-foreground md:text-right">
              <span className="inline-flex items-center gap-1.5 md:justify-end">
                <Calendar className="size-3.5 text-primary" aria-hidden="true" />
                Registered {formatDate(profile.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5 md:justify-end font-mono">
                <Clock className="size-3.5 text-primary" aria-hidden="true" />
                Updated {formatDate(profile.updated_at)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Player Self-Only Search Bar */}
      <Card className="border-border/80 bg-card/85">
        <CardContent className="p-4">
          <form
            onSubmit={handleOwnSearch}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="relative flex-1">
              <Search
                className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={ownSearchQuery}
                onChange={(e) => setOwnSearchQuery(e.target.value)}
                placeholder="Search your own profile by Player Name or In-game ID..."
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="outline" disabled={searching}>
              {searching ? "Searching..." : "Locate My Profile"}
            </Button>
          </form>
          {searchStatus ? (
            <p className="mt-2.5 text-xs text-primary font-medium">{searchStatus}</p>
          ) : null}
        </CardContent>
      </Card>

      {/* Main Grid: Update Progress + Quick Summary Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-border/90 bg-card/95">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Flame className="size-5 text-primary" aria-hidden="true" />
              Update Commander Progress
            </CardTitle>
            <CardDescription>
              Submit your latest Furnace, Troop Tiers, Helios unlock status, or profile
              info. Every changed field is automatically preserved in history and visible
              in the Leader Dashboard immediately.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveUpdate} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prof-name">Player Name</Label>
                  <Input
                    id="prof-name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prof-id">In-game ID (Unique)</Label>
                  <Input
                    id="prof-id"
                    className="font-mono"
                    value={inGameId}
                    onChange={(e) => setInGameId(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prof-alliance">Alliance Name</Label>
                  <Input
                    id="prof-alliance"
                    placeholder="Enter your alliance name"
                    value={allianceName}
                    onChange={(e) => setAllianceName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prof-avatar">Profile Picture URL</Label>
                  <Input
                    id="prof-avatar"
                    type="url"
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 items-end">
                <div className="space-y-2">
                  <Label>Current Furnace Level</Label>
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

                <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/40 px-4 py-2.5">
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="helios-switch"
                      className="flex items-center gap-1.5 text-sm font-medium"
                    >
                      <Snowflake className="size-4 text-sky-400" aria-hidden="true" />
                      Helios Status
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {heliosUnlocked ? "Unlocked" : "Not Unlocked"}
                    </p>
                  </div>
                  <Switch
                    id="helios-switch"
                    checked={heliosUnlocked}
                    onCheckedChange={setHeliosUnlocked}
                  />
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

              <Button type="submit" disabled={saving} className="font-semibold gap-2">
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving Update...
                  </>
                ) : (
                  <>
                    <Save className="size-4" />
                    Submit Progress Update
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Side Overview Widgets */}
        <div className="space-y-4">
          <Card className="border-border/80 bg-card/90">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                My Heroes ({profile.hero_count})
              </CardTitle>
              <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
                <Link href="/player/heroes">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {profile.heroes.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No heroes recorded yet. Add your heroes and star levels.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {profile.heroes.slice(0, 8).map((hero) => (
                    <div
                      key={hero.id}
                      className="flex items-center justify-between rounded-md border border-border/60 bg-muted/30 px-3 py-1.5 text-sm"
                    >
                      <span className="font-medium truncate">{hero.hero_name}</span>
                      <HeroStarBadge starLevel={hero.star_level} />
                    </div>
                  ))}
                  {profile.heroes.length > 8 ? (
                    <p className="text-xs text-muted-foreground pt-1">
                      +{profile.heroes.length - 8} more heroes in roster
                    </p>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/90">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Swords className="size-4 text-primary" aria-hidden="true" />
                Troop Readiness
              </CardTitle>
              <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
                <Link href="/player/troops">Details</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Helios Tech</span>
                <HeliosBadge status={profile.helios_status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Infantry</span>
                <TroopTierBadge tier={profile.infantry_tier} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Lancer</span>
                <TroopTierBadge tier={profile.lancer_tier} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Marksman</span>
                <TroopTierBadge tier={profile.marksman_tier} />
              </div>
            </CardContent>
          </Card>

          <Button variant="outline" className="w-full gap-2" asChild>
            <Link href="/player/history">
              <History className="size-4 text-primary" />
              View Full Progression Timeline
            </Link>
          </Button>
        </div>
      </div>

      {/* Recent Field Changes */}
      <CompactHistoryTable entries={profile.history} />
    </div>
  );
}
