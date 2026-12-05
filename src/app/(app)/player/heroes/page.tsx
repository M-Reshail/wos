import { redirect } from "next/navigation";
import { PlayerHeroesManager } from "@/components/player/player-heroes-manager";
import { requireAuthContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";
import { getOwnPlayerFullDetail } from "@/lib/services/player";

export default async function PlayerHeroesPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">My Heroes</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your Whiteout Survival hero collection and exact star levels. Every
          addition, star upgrade, or removal is tracked in your progression history.
        </p>
      </div>

      <PlayerHeroesManager
        playerId={detail.id}
        initialHeroes={detail.heroes}
        catalogHeroes={catalogs.heroes}
      />
    </div>
  );
}
