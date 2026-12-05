"use client";

import { useMemo, useState } from "react";
import {
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { HeroClassBadge, HeroStarBadge } from "@/components/shared/game-badges";
import { HERO_STAR_LEVELS } from "@/lib/constants/game";
import {
  removePlayerHeroAction,
  upsertPlayerHeroAction,
} from "@/app/(app)/player/actions";
import type {
  HeroCatalogItem,
  HeroStarLevel,
  MemberFullDetail,
  TroopCategory,
} from "@/types/database";

function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function PlayerHeroesManager({
  playerId,
  initialHeroes,
  catalogHeroes,
  readOnly = false,
}: {
  playerId: string;
  initialHeroes: MemberFullDetail["heroes"];
  catalogHeroes: HeroCatalogItem[];
  readOnly?: boolean;
}) {
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [classFilter, setClassFilter] = useState<"All" | TroopCategory>("All");
  const [searchTerm, setSearchTerm] = useState("");

  // Add Hero form state
  const ownedHeroIds = new Set(initialHeroes.map((h) => h.hero_id));
  const availableHeroes = catalogHeroes.filter((h) => !ownedHeroIds.has(h.id));
  const [selectedHeroId, setSelectedHeroId] = useState(
    availableHeroes[0]?.id ?? ""
  );
  const [selectedStarLevel, setSelectedStarLevel] =
    useState<HeroStarLevel>("4 Stars");
  const [adding, setAdding] = useState(false);
  const [busyHeroId, setBusyHeroId] = useState<string | null>(null);

  const filteredHeroes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return initialHeroes.filter((hero) => {
      if (classFilter !== "All" && hero.hero_class !== classFilter) {
        return false;
      }
      if (q && !hero.hero_name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [initialHeroes, classFilter, searchTerm]);

  async function handleAddHero(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedHeroId) {
      toast.error("Select a hero to add.");
      return;
    }
    setAdding(true);
    try {
      const res = await upsertPlayerHeroAction({
        playerId,
        heroId: selectedHeroId,
        starLevel: selectedStarLevel,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      const nextRemaining = catalogHeroes.filter(
        (h) => !ownedHeroIds.has(h.id) && h.id !== selectedHeroId
      );
      setSelectedHeroId(nextRemaining[0]?.id ?? "");
    } finally {
      setAdding(false);
    }
  }

  async function handleUpdateStar(heroId: string, newStar: HeroStarLevel) {
    setBusyHeroId(heroId);
    try {
      const res = await upsertPlayerHeroAction({
        playerId,
        heroId,
        starLevel: newStar,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    } finally {
      setBusyHeroId(null);
    }
  }

  async function handleRemoveHero(heroId: string, heroName: string) {
    setBusyHeroId(heroId);
    try {
      const res = await removePlayerHeroAction({ playerId, heroId });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(`Removed ${heroName} from your roster.`);
    } finally {
      setBusyHeroId(null);
    }
  }

  return (
    <div className="space-y-6">
      {!readOnly ? (
        <Card className="border-border/90 bg-card/95 gold-glow-subtle">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Plus className="size-5 text-primary" aria-hidden="true" />
              Add Hero to Roster
            </CardTitle>
            <CardDescription>
              Select a Whiteout Survival hero and record your current star tier (controlled
              enum values from 3 Stars to 5 Stars).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {availableHeroes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have recorded every active hero in the alliance catalog.
              </p>
            ) : (
              <form
                onSubmit={handleAddHero}
                className="grid gap-4 sm:grid-cols-3 items-end"
              >
                <div className="space-y-2">
                  <Label>Hero</Label>
                  <Select value={selectedHeroId} onValueChange={setSelectedHeroId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose hero..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableHeroes.map((hero) => (
                        <SelectItem key={hero.id} value={hero.id}>
                          {hero.name} (Gen {hero.generation} • {hero.hero_class})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Star Level</Label>
                  <Select
                    value={selectedStarLevel}
                    onValueChange={(val) => setSelectedStarLevel(val as HeroStarLevel)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HERO_STAR_LEVELS.map((star) => (
                        <SelectItem key={star} value={star}>
                          {star}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" disabled={adding} className="font-semibold gap-2">
                  {adding ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" />
                      Add Hero
                    </>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Filter & Layout Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              placeholder="Filter heroes by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={classFilter}
            onValueChange={(v) => setClassFilter(v as "All" | TroopCategory)}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Classes</SelectItem>
              <SelectItem value="Infantry">Infantry</SelectItem>
              <SelectItem value="Lancer">Lancer</SelectItem>
              <SelectItem value="Marksman">Marksman</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <Button
            type="button"
            variant={viewMode === "table" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("table")}
            className="gap-1.5"
          >
            <Table2 className="size-4" />
            Table
          </Button>
          <Button
            type="button"
            variant={viewMode === "cards" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("cards")}
            className="gap-1.5"
          >
            <LayoutGrid className="size-4" />
            Cards
          </Button>
        </div>
      </div>

      {filteredHeroes.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No heroes match your view"
          description={
            initialHeroes.length === 0
              ? "Add your first Whiteout Survival hero above to track star progression."
              : "Try clearing your hero search or class filter."
          }
        />
      ) : (
        <>
          <div className={viewMode === "table" ? "md:hidden grid gap-3 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
            {filteredHeroes.map((hero) => {
              const isBusy = busyHeroId === hero.hero_id;
              return (
                <Card key={hero.id} className="border-border/80 bg-card/90">
                  <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{hero.hero_name}</CardTitle>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        Gen {hero.generation} • {hero.rarity}
                      </p>
                    </div>
                    <HeroClassBadge heroClass={hero.hero_class} />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Star Level</span>
                      <HeroStarBadge starLevel={hero.star_level} />
                    </div>

                    {!readOnly ? (
                      <div className="flex items-center gap-2 pt-1">
                        <Select
                          value={hero.star_level}
                          disabled={isBusy}
                          onValueChange={(val) =>
                            handleUpdateStar(hero.hero_id, val as HeroStarLevel)
                          }
                        >
                          <SelectTrigger className="flex-1 text-xs font-mono">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {HERO_STAR_LEVELS.map((star) => (
                              <SelectItem key={star} value={star}>
                                {star}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={isBusy}
                          onClick={() =>
                            handleRemoveHero(hero.hero_id, hero.hero_name)
                          }
                          aria-label={`Remove ${hero.hero_name}`}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          {isBusy ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                        </Button>
                      </div>
                    ) : null}

                    <p className="text-[11px] font-mono text-muted-foreground">
                      Updated {formatShortDate(hero.updated_at)}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {viewMode === "table" ? (
            <Card className="hidden md:block border-border/80 bg-card/90">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/70">
                        <TableHead>Hero Name</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Gen</TableHead>
                        <TableHead>Star Level</TableHead>
                        <TableHead>Last Updated</TableHead>
                        {!readOnly ? (
                          <TableHead className="text-right">Actions</TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredHeroes.map((hero) => {
                        const isBusy = busyHeroId === hero.hero_id;
                        return (
                          <TableRow key={hero.id} className="border-border/60">
                            <TableCell className="font-semibold">
                              <div className="flex items-center gap-2">
                                <span>{hero.hero_name}</span>
                                <Badge variant="outline" className="text-[10px]">
                                  {hero.rarity}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              <HeroClassBadge heroClass={hero.hero_class} />
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              Gen {hero.generation}
                            </TableCell>
                            <TableCell>
                              {readOnly ? (
                                <HeroStarBadge starLevel={hero.star_level} />
                              ) : (
                                <Select
                                  value={hero.star_level}
                                  disabled={isBusy}
                                  onValueChange={(val) =>
                                    handleUpdateStar(hero.hero_id, val as HeroStarLevel)
                                  }
                                >
                                  <SelectTrigger className="w-[130px] h-8 font-mono text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {HERO_STAR_LEVELS.map((star) => (
                                      <SelectItem key={star} value={star}>
                                        {star}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {formatShortDate(hero.updated_at)}
                            </TableCell>
                            {!readOnly ? (
                              <TableCell className="text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleRemoveHero(hero.hero_id, hero.hero_name)
                                  }
                                  aria-label={`Remove ${hero.hero_name}`}
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  {isBusy ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="size-4" />
                                  )}
                                </Button>
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
