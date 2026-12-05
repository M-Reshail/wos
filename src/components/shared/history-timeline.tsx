"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, History, Layers, UserCheck } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { groupHistoryByBatch, type HistoryBatchGroup } from "@/lib/domain/history";
import type { PlayerStateSnapshot, PlayerUpdateHistoryItem } from "@/types/database";

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function CategoryBadge({ category }: { category: string }) {
  const styles: Record<string, string> = {
    furnace: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200",
    troop: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200",
    helios: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-200",
    hero: "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-purple-200",
    profile: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500/40 dark:bg-slate-700/30 dark:text-slate-200",
  };
  return (
    <Badge
      variant="outline"
      className={`${styles[category] ?? styles.profile} capitalize text-[11px]`}
    >
      {category}
    </Badge>
  );
}

function SnapshotComparisonPanel({
  title,
  snapshot,
}: {
  title: string;
  snapshot: PlayerStateSnapshot | null;
}) {
  if (!snapshot) {
    return (
      <div className="rounded-lg border border-border/70 bg-muted/30 p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground mb-1">{title}</p>
        Initial creation — no prior state existed.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border/80 bg-card/80 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <Badge variant="outline" className="font-mono text-xs border-primary/30 text-primary">
          {snapshot.furnace_level}
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded bg-muted/50 px-2.5 py-1.5">
          <span className="text-muted-foreground block">Helios</span>
          <span className="font-medium text-foreground">{snapshot.helios_status}</span>
        </div>
        <div className="rounded bg-muted/50 px-2.5 py-1.5">
          <span className="text-muted-foreground block">Infantry / Lancer / Marksman</span>
          <span className="font-mono font-medium text-foreground">
            {snapshot.troops.Infantry ?? "—"} / {snapshot.troops.Lancer ?? "—"} /{" "}
            {snapshot.troops.Marksman ?? "—"}
          </span>
        </div>
      </div>
      <div>
        <span className="text-xs text-muted-foreground block mb-1.5">
          Heroes ({snapshot.heroes.length})
        </span>
        {snapshot.heroes.length === 0 ? (
          <p className="text-xs text-muted-foreground">No heroes recorded at this point.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
            {snapshot.heroes.map((hero) => (
              <Badge
                key={hero.hero_id}
                variant="outline"
                className="text-[11px] bg-secondary/70 border-border text-foreground font-normal"
              >
                {hero.hero_name}:{" "}
                <span className="ml-1 font-mono text-primary">{hero.star_level}</span>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HistoryTimeline({
  entries,
  showPlayerLink = false,
}: {
  entries: PlayerUpdateHistoryItem[];
  showPlayerLink?: boolean;
}) {
  const [selectedBatch, setSelectedBatch] = useState<HistoryBatchGroup | null>(null);
  const batches = groupHistoryByBatch(entries);

  if (batches.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No progression history yet"
        description="Updates to furnace level, troop tiers, Helios unlock status, or heroes will appear here in chronological order."
      />
    );
  }

  return (
    <>
      <div className="space-y-4">
        {batches.map((batch) => (
          <Card
            key={batch.batch_id}
            className="border-border/80 bg-card/90 transition-colors hover:border-primary/30"
          >
            <CardHeader className="pb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                  <Clock className="size-3.5 text-primary" aria-hidden="true" />
                  {formatDateTime(batch.created_at)}
                </span>
                {showPlayerLink && batch.player_name ? (
                  <Link
                    href={`/dashboard/members/${batch.player_id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {batch.player_name}
                    {batch.in_game_id ? (
                      <span className="font-mono text-xs text-muted-foreground">
                        #{batch.in_game_id}
                      </span>
                    ) : null}
                  </Link>
                ) : null}
                <Badge variant="outline" className="text-[11px] gap-1 text-muted-foreground">
                  <UserCheck className="size-3" aria-hidden="true" />
                  {batch.changed_by_name}
                </Badge>
              </div>
              {batch.new_snapshot ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full sm:w-auto text-xs gap-1.5 border-primary/25 hover:border-primary/50"
                  onClick={() => setSelectedBatch(batch)}
                >
                  <Layers className="size-3.5 text-primary" aria-hidden="true" />
                  Inspect Snapshot
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="pt-0">
              <div className="md:hidden space-y-2">
                {batch.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border/70 bg-muted/25 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-foreground">
                        {item.field_name}
                      </span>
                      <CategoryBadge category={item.field_category} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                      <span className="text-muted-foreground break-all">
                        {item.previous_value ?? "—"}
                      </span>
                      <ArrowRight
                        className="size-3 text-primary/70 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-primary break-all">
                        {item.new_value ?? "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block rounded-md border border-border/70 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/70 hover:bg-transparent">
                      <TableHead className="w-[110px] text-xs">Category</TableHead>
                      <TableHead className="text-xs">Field</TableHead>
                      <TableHead className="text-xs">Previous</TableHead>
                      <TableHead className="w-8"></TableHead>
                      <TableHead className="text-xs">Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batch.items.map((item) => (
                      <TableRow key={item.id} className="border-border/60">
                        <TableCell>
                          <CategoryBadge category={item.field_category} />
                        </TableCell>
                        <TableCell className="font-medium text-sm text-foreground">
                          {item.field_name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {item.previous_value ?? "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <ArrowRight
                            className="size-3.5 text-primary/70 inline"
                            aria-hidden="true"
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-primary">
                          {item.new_value ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog
        open={selectedBatch !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedBatch(null);
        }}
      >
        <DialogContent className="max-w-3xl bg-card border-border">
          <DialogHeader>
            <DialogTitle>Historical State Reconstruction</DialogTitle>
            <DialogDescription>
              {selectedBatch
                ? `Snapshot recorded ${formatDateTime(selectedBatch.created_at)} by ${selectedBatch.changed_by_name}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedBatch ? (
            <div className="grid gap-4 md:grid-cols-2">
              <SnapshotComparisonPanel
                title="Before Update"
                snapshot={selectedBatch.previous_snapshot}
              />
              <SnapshotComparisonPanel
                title="After Update"
                snapshot={selectedBatch.new_snapshot}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CompactHistoryTable({
  entries,
}: {
  entries: PlayerUpdateHistoryItem[];
}) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <Card className="border-border/80 bg-card/90">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Recent Field Changes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="md:hidden space-y-2">
          {entries.slice(0, 10).map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border/70 bg-muted/25 p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{item.field_name}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDateTime(item.created_at)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                <span className="text-muted-foreground">
                  {item.previous_value ?? "—"}
                </span>
                <ArrowRight className="size-3 text-primary/70 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-primary">
                  {item.new_value ?? "—"}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block rounded-md border border-border/70 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/70">
                <TableHead>Date</TableHead>
                <TableHead>Field</TableHead>
                <TableHead>Previous</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.slice(0, 10).map((item) => (
                <TableRow key={item.id} className="border-border/60">
                  <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(item.created_at)}
                  </TableCell>
                  <TableCell className="text-sm font-medium">{item.field_name}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {item.previous_value ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">
                    {item.new_value ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
