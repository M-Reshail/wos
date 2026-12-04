import { Suspense } from "react";
import { MemberDirectory } from "@/components/leader/member-directory";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRoleContext } from "@/lib/auth/session";
import { listAllianceMembers } from "@/lib/services/alliance";
import { getGameCatalogs } from "@/lib/services/catalog";
import { directoryFilterSchema } from "@/lib/validators/schemas";

async function MembersDirectoryContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireRoleContext(["leader", "admin"]);
  const rawParams = await searchParams;

  const parsed = directoryFilterSchema.safeParse({
    search: typeof rawParams.search === "string" ? rawParams.search : "",
    furnace: typeof rawParams.furnace === "string" ? rawParams.furnace : "all",
    troopTier: typeof rawParams.troopTier === "string" ? rawParams.troopTier : "all",
    helios: typeof rawParams.helios === "string" ? rawParams.helios : "all",
    sortBy: typeof rawParams.sortBy === "string" ? rawParams.sortBy : "updated_at",
    sortDir: typeof rawParams.sortDir === "string" ? rawParams.sortDir : "desc",
    page: typeof rawParams.page === "string" ? rawParams.page : "1",
    pageSize: "25",
  });

  const filters = parsed.success
    ? parsed.data
    : directoryFilterSchema.parse({});

  const [result, catalogs] = await Promise.all([
    listAllianceMembers(filters),
    getGameCatalogs(true),
  ]);

  return (
    <MemberDirectory
      result={result}
      filters={filters}
      furnaceLevels={catalogs.furnaceLevels}
      troopTiers={catalogs.troopTiers}
      isAdmin={ctx.user.role === "admin"}
      defaultAllianceName={catalogs.allianceSettings.alliance_name}
    />
  );
}

export default function AllMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">All Alliance Members</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search by player name or in-game ID, filter by Furnace, Troop Tier, or Helios
          unlock, and inspect individual progression histories.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MembersDirectoryContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
