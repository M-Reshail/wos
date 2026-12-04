import { AccountSettingsForm } from "@/components/settings/account-settings-form";
import { requireAuthContext } from "@/lib/auth/session";

export default async function SettingsPage() {
  const ctx = await requireAuthContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your account identity, role status, and authentication credentials.
        </p>
      </div>
      <AccountSettingsForm user={ctx.user} linkedProfile={ctx.ownProfile} />
    </div>
  );
}
