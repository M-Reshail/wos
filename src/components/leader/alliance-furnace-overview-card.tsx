"use client";

import { useState } from "react";
import { ChevronDown, Flame, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FurnaceBadge } from "@/components/shared/game-badges";

export function AllianceFurnaceOverviewCard({
  totalMembers,
  averageFurnaceLabel,
  furnaceCounts,
}: {
  totalMembers: number;
  averageFurnaceLabel: string;
  furnaceCounts: Array<{ code: string; count: number }>;
}) {
  const [expanded, setExpanded] = useState(false);

  const hasMore = furnaceCounts.length > 3;
  const visibleRows = expanded ? furnaceCounts : furnaceCounts.slice(0, 3);

  return (
    <Card className="border-border/80 bg-card/95 gold-border-subtle">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/15 text-primary">
            <Users className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              Total Members
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono leading-none">
                {totalMembers}
              </span>
              {averageFurnaceLabel !== "—" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/50 px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
                  <Flame className="size-3 text-amber-400" aria-hidden="true" />
                  Avg <strong className="text-primary">{averageFurnaceLabel}</strong>
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {hasMore ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={
              expanded ? "Collapse furnace breakdown" : "Expand furnace breakdown"
            }
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${
                expanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </Button>
        ) : null}
      </CardHeader>

      {visibleRows.length > 0 ? (
        <CardContent className="pt-0">
          <div
            className={`grid gap-2 grid-cols-1 ${
              expanded ? "sm:grid-cols-2 lg:grid-cols-5" : "sm:grid-cols-3"
            }`}
          >
            {visibleRows.map((row) => (
              <div
                key={row.code}
                className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/25 px-3 py-2"
              >
                <FurnaceBadge level={row.code} />
                <span
                  className={
                    row.count > 0
                      ? "font-mono text-xs font-semibold text-foreground"
                      : "font-mono text-xs text-muted-foreground"
                  }
                >
                  {row.count} {row.count === 1 ? "member" : "members"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}
