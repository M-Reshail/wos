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
          ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 font-mono gap-1"
          : "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600/60 dark:bg-slate-800/80 dark:text-slate-200 font-mono gap-1"
      }
    >
      <Flame
        className={isFC ? "size-3 text-amber-600 dark:text-amber-400" : "size-3 text-slate-500 dark:text-slate-400"}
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
          ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/45 dark:bg-sky-500/15 dark:text-sky-200 gap-1"
          : "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400 gap-1"
      }
    >
      {unlocked ? (
        <Snowflake className="size-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
      ) : (
        <Lock className="size-3 text-slate-400 dark:text-slate-500" aria-hidden="true" />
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
      ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-200"
      : numeric === 10
      ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200"
      : "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600/60 dark:bg-slate-800/70 dark:text-slate-300";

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
      ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-200"
      : heroClass === "Lancer"
      ? "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-200"
      : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200";

  return (
    <Badge variant="outline" className={`${style} gap-1 text-[11px]`}>
      <Swords className="size-2.5" aria-hidden="true" />
      {heroClass}
    </Badge>
  );
}
