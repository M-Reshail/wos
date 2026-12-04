import { redirect } from "next/navigation";
import { PlayerProfileView } from "@/components/player/player-profile-view";
import { requireAuthContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getOwnPlayerFullDetail } from "@/lib/services/player";

export default async function PlayerProfilePage() {
  const ctx = await requireAuthContext();
  const detail = await getOwnPlayerFullDetail(ctx.user.id);

  if (!detail) {
    redirect("/player/onboarding");
  }

  const catalogs = await getGameCatalogs();

  return (
    <PlayerProfileView
      profile={detail}
      furnaceLevels={catalogs.furnaceLevels}
      troopTiers={catalogs.troopTiers}
    />
  );
}
