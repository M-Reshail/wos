import { Suspense } from "react";
import { PlayerComparison } from "@/components/leader/player-comparison";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRoleContext } from "@/lib/auth/session";
import {
  getMembersForComparison,
  listAllianceMembers,
} from "@/lib/services/alliance";

async function CompareContent({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireRoleContext(["leader", "admin"]);
  const raw = await searchParams;
  const requestedIds = (raw.ids ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const [directory, selectedMembers] = await Promise.all([
    listAllianceMembers({
      search: "",
      furnace: "all",
      troopTier: "all",
      helios: "all",
      sortBy: "furnace",
      sortDir: "desc",
      page: 1,
      pageSize: 100,
    }),
    getMembersForComparison(requestedIds),
  ]);

  return (
    <PlayerComparison
      allMembers={directory.members}
      selectedMembers={selectedMembers}
    />
  );
}

export default function ComparePlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Compare Player Progression</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Evaluate multiple alliance members side by side across Furnace level, Helios
          unlocks, troop tiers, and hero star levels.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <CompareContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
