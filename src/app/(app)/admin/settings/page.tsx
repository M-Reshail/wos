import { SystemSettingsManager } from "@/components/admin/system-settings-manager";
import { requireRoleContext } from "@/lib/auth/session";
import { getGameCatalogs } from "@/lib/services/catalog";

export default async function AdminSystemSettingsPage() {
  await requireRoleContext(["admin"]);
  const catalogs = await getGameCatalogs(true);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure alliance metadata and dynamically maintain the Hero, Troop Tier, and
          Furnace catalogs without modifying the database schema.
        </p>
      </div>

      <SystemSettingsManager
        allianceSettings={catalogs.allianceSettings}
        heroes={catalogs.heroes}
        troopTiers={catalogs.troopTiers}
        furnaceLevels={catalogs.furnaceLevels}
      />
    </div>
  );
}
