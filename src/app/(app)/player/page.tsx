import { redirect } from "next/navigation";
import { PlayerProfileView } from "@/components/player/player-profile-view";
import { requireAuthContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getOwnPlayerFullDetail } from "@/lib/services/player";

export default async function PlayerProfilePage() {
  const ctx = await requireAuthContext();
  const [detail, catalogs] = await Promise.all([
    getOwnPlayerFullDetail(ctx.user.id),
    getGameCatalogs(),
  ]);

  if (!detail) {
    redirect("/player/onboarding");
  }

  return (
    <PlayerProfileView
      profile={detail}
      furnaceLevels={catalogs.furnaceLevels}
      troopTiers={catalogs.troopTiers}
    />
  );
}
