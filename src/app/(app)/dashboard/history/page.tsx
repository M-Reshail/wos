import { HistoryTimeline } from "@/components/shared/history-timeline";
import { requireRoleContext } from "@/lib/auth/session";
import { getAllianceHistoryFeed } from "@/lib/services/alliance";

export default async function AllianceHistoryPage() {
  await requireRoleContext(["leader", "admin"]);
  const entries = await getAllianceHistoryFeed(150);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Alliance Progression History</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Immutable chronological timeline of every Furnace, Troop, Helios, and Hero
          update submitted across the alliance.
        </p>
      </div>

      <HistoryTimeline entries={entries} showPlayerLink />
    </div>
  );
}
