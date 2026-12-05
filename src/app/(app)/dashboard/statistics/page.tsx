import Link from "next/link";
import { Award, Flame, Snowflake, Swords, Trophy } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FurnaceBadge,
  HeliosBadge,
  TroopTierBadge,
} from "@/components/shared/game-badges";
import { EmptyState } from "@/components/shared/empty-state";
import { requireRoleContext } from "@/lib/auth/session";
import {
  getAllianceOverviewStats,
  getAllianceRankings,
} from "@/lib/services/alliance";

export default async function AllianceStatisticsPage() {
  await requireRoleContext(["leader", "admin"]);
  const [stats, rankings] = await Promise.all([
    getAllianceOverviewStats(),
    getAllianceRankings(),
  ]);

  const maxFurnaceBucket = Math.max(
    1,
    ...stats.furnaceDistribution.map((item) => item.count)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Alliance Statistics &amp; Rankings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Furnace distribution, Helios adoption rate, troop readiness breakdown, and
          member power rankings.
        </p>
      </div>

      {/* Distribution & Troop Readiness Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 bg-card/90">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="size-4 text-primary" aria-hidden="true" />
              Furnace Level Distribution
            </CardTitle>
            <CardDescription>
              Average Alliance Furnace: {stats.averageFurnaceLabel}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.furnaceDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground">No member data yet.</p>
            ) : (
              stats.furnaceDistribution.map((bucket) => {
                const widthPct = Math.round((bucket.count / maxFurnaceBucket) * 100);
                return (
                  <div key={bucket.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-foreground">
                        {bucket.code}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {bucket.count} member{bucket.count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/90">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Snowflake className="size-4 text-sky-400" aria-hidden="true" />
              Helios &amp; Troop Tier Readiness
            </CardTitle>
            <CardDescription>
              Unlocked Helios: {stats.heliosUnlockedCount} / {stats.totalMembers} members
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>Helios Adoption</span>
                <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                  {stats.totalMembers > 0
                    ? `${Math.round((stats.heliosUnlockedCount / stats.totalMembers) * 100)}%`
                    : "0%"}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-400"
                  style={{
                    width: `${
                      stats.totalMembers > 0
                        ? Math.round(
                            (stats.heliosUnlockedCount / stats.totalMembers) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-border/70 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/70">
                    <TableHead>Unit Type</TableHead>
                    {stats.tierCounts.map((t) => (
                      <TableHead key={t.code} className="text-right font-mono">
                        {t.code}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.troopBreakdown.map((row) => (
                    <TableRow key={row.troopType} className="border-border/60">
                      <TableCell className="font-medium flex items-center gap-2">
                        <Swords className="size-3.5 text-primary" aria-hidden="true" />
                        {row.troopType}
                      </TableCell>
                      {stats.tierCounts.map((t) => (
                        <TableCell key={t.code} className="text-right font-mono">
                          {row.tiers[t.code] ?? 0}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rankings Leaderboard */}
      <Card className="border-border/90 bg-card/95 gold-glow-subtle">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="size-5 text-primary" aria-hidden="true" />
            Alliance Progression Rankings
          </CardTitle>
          <CardDescription>
            Ranked by Furnace Level, Helios Unlock status, and Hero Star Power Score.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rankings.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No rankings available yet"
              description="Rankings populate automatically as alliance members create profiles."
            />
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {rankings.map((member, index) => (
                  <Link
                    key={member.id}
                    href={`/dashboard/members/${member.id}`}
                    className="block rounded-lg border border-border/75 bg-card/85 p-3.5 space-y-2.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-sm font-bold text-primary shrink-0">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {member.player_name}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            #{member.in_game_id}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-sm font-bold text-primary block">
                          Score {member.hero_power_score}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {member.hero_count} heroes ({member.max_star_heroes}★5)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <FurnaceBadge level={member.furnace_level} />
                      <HeliosBadge status={member.helios_status} />
                      <TroopTierBadge tier={member.infantry_tier} labelPrefix="INF" />
                      <TroopTierBadge tier={member.lancer_tier} labelPrefix="LAN" />
                      <TroopTierBadge tier={member.marksman_tier} labelPrefix="MRK" />
                    </div>
                  </Link>
                ))}
              </div>

              <div className="hidden md:block rounded-md border border-border/70 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/70">
                      <TableHead className="w-16">Rank</TableHead>
                      <TableHead>Commander</TableHead>
                      <TableHead>Furnace</TableHead>
                      <TableHead>Helios</TableHead>
                      <TableHead>Infantry / Lancer / Marksman</TableHead>
                      <TableHead className="text-right">Heroes (5★)</TableHead>
                      <TableHead className="text-right">Hero Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rankings.map((member, index) => (
                      <TableRow key={member.id} className="border-border/60">
                        <TableCell className="font-mono font-bold text-primary">
                          #{index + 1}
                        </TableCell>
                        <TableCell>
                          <Link
                            href={`/dashboard/members/${member.id}`}
                            className="font-semibold hover:text-primary transition-colors block"
                          >
                            {member.player_name}
                          </Link>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            #{member.in_game_id}
                          </span>
                        </TableCell>
                        <TableCell>
                          <FurnaceBadge level={member.furnace_level} />
                        </TableCell>
                        <TableCell>
                          <HeliosBadge status={member.helios_status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1.5">
                            <TroopTierBadge tier={member.infantry_tier} />
                            <TroopTierBadge tier={member.lancer_tier} />
                            <TroopTierBadge tier={member.marksman_tier} />
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {member.hero_count}{" "}
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">
                            ({member.max_star_heroes}★5)
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-primary">
                          {member.hero_power_score}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
