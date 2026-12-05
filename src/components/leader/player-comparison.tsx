"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GitCompareArrows, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { EmptyState } from "@/components/shared/empty-state";
import {
  FurnaceBadge,
  HeliosBadge,
  HeroStarBadge,
  TroopTierBadge,
} from "@/components/shared/game-badges";
import type { EnrichedMemberRecord, MemberFullDetail } from "@/types/database";

export function PlayerComparison({
  allMembers,
  selectedMembers,
}: {
  allMembers: EnrichedMemberRecord[];
  selectedMembers: MemberFullDetail[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pickerId, setPickerId] = useState("");

  const selectedIds = selectedMembers.map((m) => m.id);
  const availableOptions = allMembers.filter((m) => !selectedIds.includes(m.id));

  function updateSelectedIds(nextIds: string[]) {
    const params = new URLSearchParams();
    if (nextIds.length > 0) {
      params.set("ids", nextIds.join(","));
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleAdd() {
    if (!pickerId || selectedIds.length >= 4) return;
    updateSelectedIds([...selectedIds, pickerId]);
    setPickerId("");
  }

  function handleRemove(id: string) {
    updateSelectedIds(selectedIds.filter((item) => item !== id));
  }

  // Collect union of all heroes owned by any selected member
  const heroUnionMap = new Map<
    string,
    { hero_id: string; hero_name: string; generation: number; hero_class: string }
  >();
  for (const member of selectedMembers) {
    for (const hero of member.heroes) {
      if (!heroUnionMap.has(hero.hero_id)) {
        heroUnionMap.set(hero.hero_id, {
          hero_id: hero.hero_id,
          hero_name: hero.hero_name,
          generation: hero.generation,
          hero_class: hero.hero_class,
        });
      }
    }
  }
  const unionHeroes = Array.from(heroUnionMap.values()).sort(
    (a, b) => a.generation - b.generation || a.hero_name.localeCompare(b.hero_name)
  );

  return (
    <div className="space-y-6">
      <Card className="border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-base">Select Members to Compare (up to 4)</CardTitle>
          <CardDescription>
            Compare Furnace Level, Troop Tiers, Helios unlock status, and hero star
            levels side by side.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={pickerId}
              onValueChange={setPickerId}
              disabled={selectedMembers.length >= 4 || availableOptions.length === 0}
            >
              <SelectTrigger className="w-full sm:flex-1">
                <SelectValue placeholder="Choose alliance member to add..." />
              </SelectTrigger>
              <SelectContent>
                {availableOptions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.player_name} (#{m.in_game_id}) — {m.furnace_level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              onClick={handleAdd}
              disabled={!pickerId || selectedMembers.length >= 4}
              className="gap-1.5 w-full sm:w-auto"
            >
              <Plus className="size-4" />
              Add to Comparison
            </Button>
          </div>

          {selectedMembers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selectedMembers.map((m) => (
                <Badge
                  key={m.id}
                  variant="outline"
                  className="border-primary/35 bg-primary/10 text-foreground py-1.5 px-2.5 gap-2"
                >
                  <span>
                    {m.player_name} ({m.furnace_level})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(m.id)}
                    className="rounded-full p-0.5 -mr-1 hover:text-destructive"
                    aria-label={`Remove ${m.player_name}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {selectedMembers.length < 2 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="Select at least two members"
          description="Pick 2 to 4 alliance members above to compare their progression metrics and hero rosters side by side."
        />
      ) : (
        <>
          <Card className="border-border/90 bg-card/95">
            <CardHeader>
              <CardTitle className="text-base">Core Combat Metrics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/70">
                      <TableHead className="sticky left-0 z-10 bg-card min-w-[125px] sm:w-44 shadow-[1px_0_0_var(--border)]">
                        Metric
                      </TableHead>
                      {selectedMembers.map((m) => (
                        <TableHead key={m.id} className="min-w-[130px]">
                          <Link
                            href={`/dashboard/members/${m.id}`}
                            className="font-bold text-primary hover:underline block"
                          >
                            {m.player_name}
                          </Link>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            #{m.in_game_id}
                          </span>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Furnace Level
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id}>
                          <FurnaceBadge level={m.furnace_level} />
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Helios Status
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id}>
                          <HeliosBadge status={m.helios_status} />
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Infantry Tier
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id}>
                          <TroopTierBadge tier={m.infantry_tier} />
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Lancer Tier
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id}>
                          <TroopTierBadge tier={m.lancer_tier} />
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Marksman Tier
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id}>
                          <TroopTierBadge tier={m.marksman_tier} />
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        Heroes Recorded
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id} className="font-mono text-sm">
                          {m.hero_count} ({m.max_star_heroes} at 5★)
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow className="border-border/60">
                      <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                        History Updates
                      </TableCell>
                      {selectedMembers.map((m) => (
                        <TableCell key={m.id} className="font-mono text-sm">
                          {m.history.length} changes
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/90 bg-card/95">
            <CardHeader>
              <CardTitle className="text-base">Hero Star Comparison</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {unionHeroes.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">
                  None of the selected members have heroes recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/70">
                        <TableHead className="sticky left-0 z-10 bg-card min-w-[130px] shadow-[1px_0_0_var(--border)]">
                          Hero
                        </TableHead>
                        {selectedMembers.map((m) => (
                          <TableHead key={m.id} className="min-w-[120px]">
                            {m.player_name}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {unionHeroes.map((hero) => (
                        <TableRow key={hero.hero_id} className="border-border/60">
                          <TableCell className="sticky left-0 z-10 bg-card font-medium shadow-[1px_0_0_var(--border)]">
                            {hero.hero_name}{" "}
                            <span className="text-xs text-muted-foreground">
                              (Gen {hero.generation})
                            </span>
                          </TableCell>
                          {selectedMembers.map((m) => {
                            const entry = m.heroes.find(
                              (h) => h.hero_id === hero.hero_id
                            );
                            return (
                              <TableCell key={m.id}>
                                {entry ? (
                                  <HeroStarBadge starLevel={entry.star_level} />
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
