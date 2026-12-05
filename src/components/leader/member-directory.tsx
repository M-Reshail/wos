"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  TroopTierBadge,
} from "@/components/shared/game-badges";
import { HELIOS_STATUSES } from "@/lib/constants/game";
import { adminCreateMemberAction } from "@/app/(app)/admin/actions";
import type { DirectoryQueryInput, DirectoryResult } from "@/lib/services/alliance";
import type {
  FurnaceLevelItem,
  HeliosStatus,
  TroopTierItem,
} from "@/types/database";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function MemberDirectory({
  result,
  filters,
  furnaceLevels,
  troopTiers,
  isAdmin,
}: {
  result: DirectoryResult;
  filters: DirectoryQueryInput;
  furnaceLevels: FurnaceLevelItem[];
  troopTiers: TroopTierItem[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [searchInput, setSearchInput] = useState(filters.search);
  const [createOpen, setCreateOpen] = useState(false);

  // Admin quick create member state
  const defaultFurnace =
    furnaceLevels.find((f) => f.code === "FC1")?.code ??
    furnaceLevels[0]?.code ??
    "FC1";
  const defaultTier = troopTiers[0]?.code ?? "T9";

  const [newName, setNewName] = useState("");
  const [newGameId, setNewGameId] = useState("");
  const [newAlliance, setNewAlliance] = useState("");
  const [newFurnace, setNewFurnace] = useState(defaultFurnace);
  const [newHelios, setNewHelios] = useState<HeliosStatus>("Not Unlocked");
  const [newInf, setNewInf] = useState(defaultTier);
  const [newLan, setNewLan] = useState(defaultTier);
  const [newMrk, setNewMrk] = useState(defaultTier);
  const [creating, setCreating] = useState(false);

  function pushParams(overrides: Partial<DirectoryQueryInput>) {
    const merged: DirectoryQueryInput = { ...filters, ...overrides };
    const params = new URLSearchParams();
    if (merged.search) params.set("search", merged.search);
    if (merged.furnace !== "all") params.set("furnace", merged.furnace);
    if (merged.troopTier !== "all") params.set("troopTier", merged.troopTier);
    if (merged.helios !== "all") params.set("helios", merged.helios);
    if (merged.sortBy !== "updated_at") params.set("sortBy", merged.sortBy);
    if (merged.sortDir !== "desc") params.set("sortDir", merged.sortDir);
    if (merged.page > 1) params.set("page", String(merged.page));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ search: searchInput.trim(), page: 1 });
  }

  function toggleSort(column: DirectoryQueryInput["sortBy"]) {
    if (filters.sortBy === column) {
      pushParams({
        sortDir: filters.sortDir === "desc" ? "asc" : "desc",
        page: 1,
      });
    } else {
      pushParams({ sortBy: column, sortDir: "desc", page: 1 });
    }
  }

  function renderSortIcon(column: DirectoryQueryInput["sortBy"]) {
    if (filters.sortBy !== column) {
      return <ArrowUpDown className="size-3.5 text-muted-foreground" />;
    }
    return filters.sortDir === "asc" ? (
      <ArrowUp className="size-3.5 text-primary" />
    ) : (
      <ArrowDown className="size-3.5 text-primary" />
    );
  }

  async function handleAdminCreateMember(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await adminCreateMemberAction({
        playerName: newName,
        inGameId: newGameId,
        allianceName: newAlliance,
        furnaceLevel: newFurnace,
        heliosStatus: newHelios,
        infantryTier: newInf,
        lancerTier: newLan,
        marksmanTier: newMrk,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setCreateOpen(false);
      setNewName("");
      setNewGameId("");
    } finally {
      setCreating(false);
    }
  }

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.furnace !== "all" ||
    filters.troopTier !== "all" ||
    filters.helios !== "all";

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <Card className="border-border/80 bg-card/90">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-1 gap-2 max-w-xl"
            >
              <div className="relative flex-1">
                <Search
                  className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by Player Name or In-game ID (e.g. 433454545)..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>

            {isAdmin ? (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-1.5 font-semibold w-full sm:w-auto">
                    <Plus className="size-4" />
                    Add Member Record
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl bg-card border-border">
                  <DialogHeader>
                    <DialogTitle>Create Alliance Member Record</DialogTitle>
                    <DialogDescription>
                      Creates an unlinked member profile. Later you can link an account
                      directly or generate a one-time claim code.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAdminCreateMember} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="adm-new-name">Player Name</Label>
                        <Input
                          id="adm-new-name"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="adm-new-id">In-game ID</Label>
                        <Input
                          id="adm-new-id"
                          className="font-mono"
                          value={newGameId}
                          onChange={(e) => setNewGameId(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="adm-new-alliance">Alliance Name (optional)</Label>
                      <Input
                        id="adm-new-alliance"
                        placeholder="Leave empty until assigned"
                        value={newAlliance}
                        onChange={(e) => setNewAlliance(e.target.value)}
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Furnace Level</Label>
                        <Select value={newFurnace} onValueChange={setNewFurnace}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {furnaceLevels.map((lvl) => (
                              <SelectItem key={lvl.code} value={lvl.code}>
                                {lvl.code}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Helios Status</Label>
                        <Select
                          value={newHelios}
                          onValueChange={(v) => setNewHelios(v as HeliosStatus)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {HELIOS_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label>Infantry</Label>
                        <Select value={newInf} onValueChange={setNewInf}>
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
                        <Select value={newLan} onValueChange={setNewLan}>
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
                        <Select value={newMrk} onValueChange={setNewMrk}>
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

                    <Button type="submit" disabled={creating} className="w-full font-semibold">
                      {creating ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Member Profile"
                      )}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <Select
              value={filters.furnace}
              onValueChange={(v) => pushParams({ furnace: v, page: 1 })}
            >
              <SelectTrigger className="w-full sm:w-[175px]">
                <SelectValue placeholder="Furnace Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Furnace Levels</SelectItem>
                <SelectItem value="FC_ANY">All Fire Crystal (FC1+)</SelectItem>
                {furnaceLevels
                  .slice()
                  .reverse()
                  .map((lvl) => (
                    <SelectItem key={lvl.code} value={lvl.code}>
                      {lvl.code} — {lvl.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.troopTier}
              onValueChange={(v) => pushParams({ troopTier: v, page: 1 })}
            >
              <SelectTrigger className="w-full sm:w-[155px]">
                <SelectValue placeholder="Troop Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Troop Tiers</SelectItem>
                {troopTiers.map((tier) => (
                  <SelectItem key={tier.code} value={tier.code}>
                    Has {tier.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.helios}
              onValueChange={(v) =>
                pushParams({
                  helios: v as DirectoryQueryInput["helios"],
                  page: 1,
                })
              }
            >
              <SelectTrigger className="w-full sm:w-[165px]">
                <SelectValue placeholder="Helios Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Helios Statuses</SelectItem>
                <SelectItem value="Unlocked">Helios Unlocked</SelectItem>
                <SelectItem value="Not Unlocked">Not Unlocked</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={`${filters.sortBy}:${filters.sortDir}`}
              onValueChange={(val) => {
                const [sortBy, sortDir] = val.split(":") as [
                  DirectoryQueryInput["sortBy"],
                  DirectoryQueryInput["sortDir"],
                ];
                pushParams({ sortBy, sortDir, page: 1 });
              }}
            >
              <SelectTrigger className="w-full md:hidden">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated_at:desc">Recently Updated</SelectItem>
                <SelectItem value="furnace:desc">Furnace (High → Low)</SelectItem>
                <SelectItem value="furnace:asc">Furnace (Low → High)</SelectItem>
                <SelectItem value="player_name:asc">Name (A → Z)</SelectItem>
                <SelectItem value="player_name:desc">Name (Z → A)</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs gap-1 text-muted-foreground col-span-2 sm:col-span-1 justify-start sm:justify-center"
                onClick={() => {
                  setSearchInput("");
                  router.push(pathname);
                }}
              >
                <X className="size-3.5" />
                Reset Filters
              </Button>
            ) : null}

            <span className="col-span-2 sm:col-span-1 sm:ml-auto text-xs font-mono text-muted-foreground">
              {result.totalCount} member{result.totalCount === 1 ? "" : "s"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Member Directory Cards (Mobile) & Table (Desktop) */}
      {result.members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching alliance members"
          description="Try clearing search keywords or adjusting Furnace, Troop Tier, or Helios filters."
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {result.members.map((member) => (
              <Card key={member.id} className="border-border/80 bg-card/95">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/members/${member.id}`}
                        className="font-semibold text-base text-foreground hover:text-primary transition-colors block truncate"
                      >
                        {member.player_name}
                      </Link>
                      <p className="font-mono text-xs text-muted-foreground">
                        ID: {member.in_game_id} • {member.hero_count} heroes
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                      <FurnaceBadge level={member.furnace_level} />
                      <HeliosBadge status={member.helios_status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <TroopTierBadge tier={member.infantry_tier} labelPrefix="INF" />
                    <TroopTierBadge tier={member.lancer_tier} labelPrefix="LAN" />
                    <TroopTierBadge tier={member.marksman_tier} labelPrefix="MRK" />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
                    <span className="font-mono text-xs text-muted-foreground">
                      Updated {formatDate(member.updated_at)}
                    </span>
                    <Button size="sm" variant="outline" asChild className="gap-1.5">
                      <Link href={`/dashboard/members/${member.id}`}>
                        <Eye className="size-3.5 text-primary" />
                        Inspect
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block border-border/80 bg-card/95">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/70">
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => toggleSort("player_name")}
                          className="inline-flex items-center gap-1.5 font-medium hover:text-primary"
                        >
                          Player Name
                          {renderSortIcon("player_name")}
                        </button>
                      </TableHead>
                      <TableHead>In-game ID</TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => toggleSort("furnace")}
                          className="inline-flex items-center gap-1.5 font-medium hover:text-primary"
                        >
                          Furnace
                          {renderSortIcon("furnace")}
                        </button>
                      </TableHead>
                      <TableHead>Infantry</TableHead>
                      <TableHead>Lancer</TableHead>
                      <TableHead>Marksman</TableHead>
                      <TableHead>Helios</TableHead>
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => toggleSort("updated_at")}
                          className="inline-flex items-center gap-1.5 font-medium hover:text-primary"
                        >
                          Last Updated
                          {renderSortIcon("updated_at")}
                        </button>
                      </TableHead>
                      <TableHead className="text-right">Profile</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.members.map((member) => (
                      <TableRow
                        key={member.id}
                        className="border-border/60 hover:bg-muted/30 transition-colors"
                      >
                        <TableCell>
                          <Link
                            href={`/dashboard/members/${member.id}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors"
                          >
                            {member.player_name}
                          </Link>
                          <p className="text-[11px] text-muted-foreground">
                            {member.hero_count} heroes
                          </p>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {member.in_game_id}
                        </TableCell>
                        <TableCell>
                          <FurnaceBadge level={member.furnace_level} />
                        </TableCell>
                        <TableCell>
                          <TroopTierBadge tier={member.infantry_tier} />
                        </TableCell>
                        <TableCell>
                          <TroopTierBadge tier={member.lancer_tier} />
                        </TableCell>
                        <TableCell>
                          <TroopTierBadge tier={member.marksman_tier} />
                        </TableCell>
                        <TableCell>
                          <HeliosBadge status={member.helios_status} />
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(member.updated_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" asChild className="h-8 gap-1.5">
                            <Link href={`/dashboard/members/${member.id}`}>
                              <Eye className="size-3.5 text-primary" />
                              View
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Pagination */}
      {result.totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={result.page <= 1}
              onClick={() => pushParams({ page: result.page - 1 })}
            >
              <ChevronLeft className="size-4 mr-1" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={result.page >= result.totalPages}
              onClick={() => pushParams({ page: result.page + 1 })}
            >
              Next
              <ChevronRight className="size-4 ml-1" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
