import { redirect } from "next/navigation";
import { OnboardingForms } from "@/components/player/onboarding-forms";
import { requireAuthContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";

export default async function PlayerOnboardingPage() {
  const ctx = await requireAuthContext();

  if (ctx.ownProfile) {
    redirect("/player");
  }

  const catalogs = await getGameCatalogs();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Initialize Commander Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create a new Whiteout Survival member record or claim an existing record issued
          by your Alliance Admin.
        </p>
      </div>

      <OnboardingForms
        defaultAllianceName={catalogs.allianceSettings.alliance_name}
        defaultInGameId={ctx.user.in_game_id}
        furnaceLevels={catalogs.furnaceLevels}
        troopTiers={catalogs.troopTiers}
      />
    </div>
  );
}
