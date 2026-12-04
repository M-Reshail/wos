import { requireRoleContext } from "@/lib/auth/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRoleContext(["leader", "admin"]);
  return <>{children}</>;
}
