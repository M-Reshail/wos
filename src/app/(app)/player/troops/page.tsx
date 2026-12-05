import { redirect } from "next/navigation";
import { PlayerTroopsForm } from "@/components/player/player-troops-form";
import { requireAuthContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getOwnPlayerFullDetail } from "@/lib/services/player";

export default async function PlayerTroopsPage() {
  const ctx = await requireAuthContext();
  const [detail, catalogs] = await Promise.all([
    getOwnPlayerFullDetail(ctx.user.id),
    getGameCatalogs(),
  ]);

  if (!detail) {
    redirect("/player/onboarding");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Troops &amp; Helios</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track Infantry, Lancer, and Marksman tiers alongside Helios unlock readiness.
        </p>
      </div>

      <PlayerTroopsForm profile={detail} troopTiers={catalogs.troopTiers} />
    </div>
  );
}
