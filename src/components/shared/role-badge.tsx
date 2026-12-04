import { Crown, Shield, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getRoleLabel } from "@/lib/constants/game";
import type { AppRole } from "@/types/database";

export function RoleBadge({ role }: { role: AppRole }) {
  if (role === "admin") {
    return (
      <Badge
        variant="outline"
        className="border-amber-400/45 bg-amber-400/15 text-amber-300 gap-1 font-medium"
      >
        <Crown className="size-3" aria-hidden="true" />
        {getRoleLabel(role)}
      </Badge>
    );
  }

  if (role === "leader") {
    return (
      <Badge
        variant="outline"
        className="border-sky-400/40 bg-sky-400/15 text-sky-300 gap-1 font-medium"
      >
        <Shield className="size-3" aria-hidden="true" />
        {getRoleLabel(role)}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-zinc-600/60 bg-zinc-800/70 text-zinc-300 gap-1 font-medium"
    >
      <User className="size-3" aria-hidden="true" />
      {getRoleLabel(role)}
    </Badge>
  );
}
