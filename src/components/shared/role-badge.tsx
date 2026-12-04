import { Crown, Shield, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getRoleLabel } from "@/lib/constants/game";
import type { AppRole } from "@/types/database";

export function RoleBadge({ role }: { role: AppRole }) {
  if (role === "admin") {
    return (
      <Badge
        variant="outline"
        className="border-amber-300 bg-amber-50 text-amber-800 gap-1 font-medium"
      >
        <Crown className="size-3 text-amber-600" aria-hidden="true" />
        {getRoleLabel(role)}
      </Badge>
    );
  }

  if (role === "leader") {
    return (
      <Badge
        variant="outline"
        className="border-sky-300 bg-sky-50 text-sky-800 gap-1 font-medium"
      >
        <Shield className="size-3 text-sky-600" aria-hidden="true" />
        {getRoleLabel(role)}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-slate-300 bg-slate-100 text-slate-700 gap-1 font-medium"
    >
      <User className="size-3 text-slate-500" aria-hidden="true" />
      {getRoleLabel(role)}
    </Badge>
  );
}
