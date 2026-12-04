import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthContext } from "@/lib/auth/session";

async function AuthenticatedAppFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthContext();
  return (
    <AppShell
      user={ctx.user}
      avatarUrl={ctx.ownProfile?.avatar_url}
      allianceSettings={ctx.allianceSettings}
    >
      {children}
    </AppShell>
  );
}

function AppLoadingFallback() {
  return (
    <div className="min-h-screen bg-background p-6 space-y-4">
      <Skeleton className="h-12 w-full max-w-md" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppLoadingFallback />}>
      <AuthenticatedAppFrame>{children}</AuthenticatedAppFrame>
    </Suspense>
  );
}
