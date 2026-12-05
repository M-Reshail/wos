import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Shield, Sparkles, Swords } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminMemberEditor } from "@/components/leader/admin-member-editor";
import { PlayerHeroesManager } from "@/components/player/player-heroes-manager";
import {
  FurnaceBadge,
  HeliosBadge,
  TroopTierBadge,
} from "@/components/shared/game-badges";
import { HistoryTimeline } from "@/components/shared/history-timeline";
import { requireRoleContext } from "@/lib/auth/session";
import { listAdminUsersAndProfiles } from "@/lib/services/admin";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getMemberDetailById } from "@/lib/services/player";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

async function MemberDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireRoleContext(["leader", "admin"]);
  const { id } = await params;
  const isAdmin = ctx.user.role === "admin";

  const [member, catalogs, adminUsersData] = await Promise.all([
    getMemberDetailById(id),
    getGameCatalogs(true),
    isAdmin ? listAdminUsersAndProfiles() : Promise.resolve(null),
  ]);

  if (!member) {
    notFound();
  }

  const canEditHeroes = isAdmin || member.user_id === ctx.user.id;

  const initials = member.player_name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "M";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" size="sm" asChild className="gap-1.5 -ml-2">
          <Link href="/dashboard/members">
            <ArrowLeft className="size-4" />
            Back to All Members
          </Link>
        </Button>

        {!isAdmin && member.user_id !== ctx.user.id ? (
          <Badge variant="outline" className="text-xs text-muted-foreground gap-1">
            <Shield className="size-3 text-sky-400" />
            Leader Read-Only View
          </Badge>
        ) : null}
      </div>

      {/* Member Header Card */}
      <Card className="border-border/90 bg-card/95 gold-glow-subtle">
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16 border-2 border-primary/40">
                {member.avatar_url ? (
                  <AvatarImage src={member.avatar_url} alt={member.player_name} />
                ) : null}
                <AvatarFallback className="bg-primary/15 text-primary text-lg font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">
                    {member.player_name}
                  </h1>
                  <Badge variant="outline" className="font-mono text-xs">
                    ID: {member.in_game_id}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {member.alliance_name || "No Alliance Assigned"}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <FurnaceBadge level={member.furnace_level} />
                  <HeliosBadge status={member.helios_status} />
                  <TroopTierBadge tier={member.infantry_tier} labelPrefix="INF" />
                  <TroopTierBadge tier={member.lancer_tier} labelPrefix="LAN" />
                  <TroopTierBadge tier={member.marksman_tier} labelPrefix="MRK" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs text-muted-foreground md:text-right">
              <span className="inline-flex items-center gap-1.5 md:justify-end">
                <Calendar className="size-3.5 text-primary" />
                Registered {formatDate(member.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5 md:justify-end font-mono">
                <Clock className="size-3.5 text-primary" />
                Last updated {formatDate(member.updated_at)}
              </span>
              <span className="font-mono text-primary">
                {member.hero_count} Heroes ({member.max_star_heroes} at 5 Stars)
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="history" className="w-full">
        <TabsList className="bg-secondary/70 flex-wrap h-auto">
          <TabsTrigger value="history">
            Progression History ({member.history.length})
          </TabsTrigger>
          <TabsTrigger value="heroes">Heroes ({member.hero_count})</TabsTrigger>
          <TabsTrigger value="troops">Troops &amp; Helios</TabsTrigger>
          {isAdmin ? <TabsTrigger value="admin">Admin Controls</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="history" className="mt-4">
          <HistoryTimeline entries={member.history} />
        </TabsContent>

        <TabsContent value="heroes" className="mt-4">
          <PlayerHeroesManager
            playerId={member.id}
            initialHeroes={member.heroes}
            catalogHeroes={catalogs.heroes}
            readOnly={!canEditHeroes}
          />
        </TabsContent>

        <TabsContent value="troops" className="mt-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="border-border/80 bg-card/90">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Helios Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <HeliosBadge status={member.helios_status} />
              </CardContent>
            </Card>
            {[
              { label: "Infantry", tier: member.infantry_tier },
              { label: "Lancer", tier: member.lancer_tier },
              { label: "Marksman", tier: member.marksman_tier },
            ].map((item) => (
              <Card key={item.label} className="border-border/80 bg-card/90">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm text-muted-foreground">
                    {item.label}
                  </CardTitle>
                  <Swords className="size-4 text-primary" aria-hidden="true" />
                </CardHeader>
                <CardContent>
                  <TroopTierBadge tier={item.tier} />
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="mt-4 border-border/80 bg-card/90">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Furnace <strong className="text-foreground">{member.furnace_level}</strong>{" "}
              with peak troop tier{" "}
              <strong className="text-foreground">{member.highest_troop_tier}</strong>.
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && adminUsersData ? (
          <TabsContent value="admin" className="mt-4">
            <AdminMemberEditor
              member={member}
              furnaceLevels={catalogs.furnaceLevels}
              troopTiers={catalogs.troopTiers}
              users={adminUsersData.users}
            />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}

export default function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <MemberDetailContent params={params} />
    </Suspense>
  );
}
