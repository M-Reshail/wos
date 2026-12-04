import { Flame, Lock, Snowflake, Star, Swords } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getHeroStarBadgeStyle, parseTroopTierNumber } from "@/lib/constants/game";
import type { HeroStarLevel, HeliosStatus, TroopCategory } from "@/types/database";

export function FurnaceBadge({ level }: { level: string }) {
  const isFC = level.toUpperCase().startsWith("FC");
  return (
    <Badge
      variant="outline"
      className={
        isFC
          ? "border-amber-300 bg-amber-50 text-amber-800 font-mono gap-1"
          : "border-slate-300 bg-slate-100 text-slate-700 font-mono gap-1"
      }
    >
      <Flame
        className={isFC ? "size-3 text-amber-600" : "size-3 text-slate-500"}
        aria-hidden="true"
      />
      {level}
    </Badge>
  );
}

export function HeliosBadge({ status }: { status: HeliosStatus }) {
  const unlocked = status === "Unlocked";
  return (
    <Badge
      variant="outline"
      className={
        unlocked
          ? "border-sky-300 bg-sky-50 text-sky-800 gap-1"
          : "border-slate-300 bg-slate-100 text-slate-600 gap-1"
      }
    >
      {unlocked ? (
        <Snowflake className="size-3 text-sky-600" aria-hidden="true" />
      ) : (
        <Lock className="size-3 text-slate-400" aria-hidden="true" />
      )}
      {status}
    </Badge>
  );
}

export function TroopTierBadge({
  tier,
  labelPrefix,
}: {
  tier: string;
  labelPrefix?: string;
}) {
  const numeric = parseTroopTierNumber(tier);
  const style =
    numeric >= 11
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : numeric === 10
      ? "border-sky-300 bg-sky-50 text-sky-800"
      : "border-slate-300 bg-slate-100 text-slate-700";

  return (
    <Badge variant="outline" className={`${style} font-mono gap-1`}>
      {labelPrefix ? (
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-sans">
          {labelPrefix}
        </span>
      ) : null}
      {tier}
    </Badge>
  );
}

export function HeroStarBadge({ starLevel }: { starLevel: HeroStarLevel }) {
  return (
    <Badge
      variant="outline"
      className={`${getHeroStarBadgeStyle(starLevel)} font-mono gap-1`}
    >
      <Star className="size-3 fill-current" aria-hidden="true" />
      {starLevel}
    </Badge>
  );
}

export function HeroClassBadge({ heroClass }: { heroClass: TroopCategory }) {
  const style =
    heroClass === "Infantry"
      ? "border-blue-300 bg-blue-50 text-blue-800"
      : heroClass === "Lancer"
      ? "border-indigo-300 bg-indigo-50 text-indigo-800"
      : "border-rose-300 bg-rose-50 text-rose-800";

  return (
    <Badge variant="outline" className={`${style} gap-1 text-[11px]`}>
      <Swords className="size-2.5" aria-hidden="true" />
      {heroClass}
    </Badge>
  );
}
