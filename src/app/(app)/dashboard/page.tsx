import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Clock,
  GitCompareArrows,
  Swords,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { AllianceFurnaceOverviewCard } from "@/components/leader/alliance-furnace-overview-card";
import {
  FurnaceBadge,
  HeliosBadge,
} from "@/components/shared/game-badges";
import { EmptyState } from "@/components/shared/empty-state";
import { requireRoleContext } from "@/lib/auth/session";
import { getAllianceOverviewStats } from "@/lib/services/alliance";

function formatRelativeDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default async function LeaderDashboardPage() {
  await requireRoleContext(["leader", "admin"]);
  const stats = await getAllianceOverviewStats();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-end gap-2">
        <Button variant="outline" asChild className="gap-1.5 w-full sm:w-auto">
          <Link href="/dashboard/compare">
            <GitCompareArrows className="size-4 text-primary" />
            Compare
          </Link>
        </Button>
        <Button asChild className="gap-1.5 font-semibold w-full sm:w-auto">
          <Link href="/dashboard/members">
            <Users className="size-4" />
            All Members
          </Link>
        </Button>
      </div>

      {/* Expandable Total Members & FC Breakdown Card */}
      <AllianceFurnaceOverviewCard
        totalMembers={stats.totalMembers}
        averageFurnaceLabel={stats.averageFurnaceLabel}
        furnaceCounts={stats.allFurnaceCounts}
      />

      {/* Troop Category Matrix + Recently Updated */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 bg-card/90">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Swords className="size-4 text-primary" aria-hidden="true" />
                Troop Type Breakdown
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Counts across Infantry, Lancer, and Marksman
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
              <Link href="/dashboard/statistics">
                <BarChart3 className="size-3.5 mr-1" />
                Stats
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.troopBreakdown.map((item) => (
              <div
                key={item.troopType}
                className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-2"
              >
                <p className="text-sm font-semibold">{item.troopType}</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(item.tiers).map(([code, count]) => (
                    <div
                      key={code}
                      className="flex items-center gap-1.5 rounded bg-background/70 px-2 py-1 text-xs border border-border/60"
                    >
                      <span className="font-mono text-primary font-semibold">{code}</span>
                      <span className="text-muted-foreground">×{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-border/80 bg-card/90">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="size-4 text-primary" aria-hidden="true" />
                Recently Updated Profiles
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Player record updates reflect immediately here
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
              <Link href="/dashboard/history">
                Full History
                <ArrowRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {stats.recentlyUpdated.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No members yet"
                description="Once players create or claim profiles—or the Admin adds roster records—members appear here immediately."
              />
            ) : (
              <>
                <div className="md:hidden space-y-2.5">
                  {stats.recentlyUpdated.map((member) => (
                    <Link
                      key={member.id}
                      href={`/dashboard/members/${member.id}`}
                      className="block rounded-lg border border-border/70 bg-muted/20 p-3 space-y-2 hover:border-primary/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {member.player_name}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            #{member.in_game_id}
                          </p>
                        </div>
                        <div className="flex flex-wrap justify-end gap-1 shrink-0">
                          <FurnaceBadge level={member.furnace_level} />
                          <HeliosBadge status={member.helios_status} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                        <span className="font-mono">
                          {member.infantry_tier} / {member.lancer_tier} /{" "}
                          {member.marksman_tier}
                        </span>
                        <span className="font-mono">
                          {formatRelativeDate(member.updated_at)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="hidden md:block rounded-md border border-border/70 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/70">
                        <TableHead>Player</TableHead>
                        <TableHead>Furnace</TableHead>
                        <TableHead>Troops (I/L/M)</TableHead>
                        <TableHead>Helios</TableHead>
                        <TableHead className="text-right">Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.recentlyUpdated.map((member) => (
                        <TableRow key={member.id} className="border-border/60">
                          <TableCell>
                            <Link
                              href={`/dashboard/members/${member.id}`}
                              className="font-semibold text-foreground hover:text-primary transition-colors block"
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
                          <TableCell className="font-mono text-xs">
                            {member.infantry_tier} / {member.lancer_tier} /{" "}
                            {member.marksman_tier}
                          </TableCell>
                          <TableCell>
                            <HeliosBadge status={member.helios_status} />
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {formatRelativeDate(member.updated_at)}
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
    </div>
  );
}
