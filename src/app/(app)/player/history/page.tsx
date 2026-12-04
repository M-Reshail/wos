import { redirect } from "next/navigation";
import { HistoryTimeline } from "@/components/shared/history-timeline";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnPlayerFullDetail } from "@/lib/services/player";

export default async function PlayerHistoryPage() {
  const ctx = await requireAuthContext();
  const detail = await getOwnPlayerFullDetail(ctx.user.id);

  if (!detail) {
    redirect("/player/onboarding");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Progression History</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Permanent chronological log of every update to your profile, furnace, troops,
          Helios status, and heroes.
        </p>
      </div>

      <HistoryTimeline entries={detail.history} />
    </div>
  );
}
