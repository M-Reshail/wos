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
          ? "border-amber-400/45 bg-amber-500/12 text-amber-200 font-mono gap-1"
          : "border-zinc-600/60 bg-zinc-800/80 text-zinc-200 font-mono gap-1"
      }
    >
      <Flame
        className={isFC ? "size-3 text-amber-400" : "size-3 text-zinc-400"}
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
          ? "border-sky-400/45 bg-sky-500/15 text-sky-200 gap-1"
          : "border-zinc-700 bg-zinc-900/70 text-zinc-400 gap-1"
      }
    >
      {unlocked ? (
        <Snowflake className="size-3 text-sky-400" aria-hidden="true" />
      ) : (
        <Lock className="size-3 text-zinc-500" aria-hidden="true" />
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
      ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
      : numeric === 10
      ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
      : "border-zinc-600/60 bg-zinc-800/70 text-zinc-300";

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
      ? "border-blue-400/35 bg-blue-500/10 text-blue-200"
      : heroClass === "Lancer"
      ? "border-purple-400/35 bg-purple-500/10 text-purple-200"
      : "border-rose-400/35 bg-rose-500/10 text-rose-200";

  return (
    <Badge variant="outline" className={`${style} gap-1 text-[11px]`}>
      <Swords className="size-2.5" aria-hidden="true" />
      {heroClass}
    </Badge>
  );
}
