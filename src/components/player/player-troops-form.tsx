"use client";

import { useState } from "react";
import { Loader2, Save, Shield, Swords } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TroopTierBadge } from "@/components/shared/game-badges";
import { updatePlayerProgressAction } from "@/app/(app)/player/actions";
import type { MemberFullDetail, TroopTierItem } from "@/types/database";

export function PlayerTroopsForm({
  profile,
  troopTiers,
}: {
  profile: MemberFullDetail;
  troopTiers: TroopTierItem[];
}) {
  const [infantryTier, setInfantryTier] = useState(profile.infantry_tier);
  const [lancerTier, setLancerTier] = useState(profile.lancer_tier);
  const [marksmanTier, setMarksmanTier] = useState(profile.marksman_tier);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updatePlayerProgressAction({
        playerId: profile.id,
        infantryTier,
        lancerTier,
        marksmanTier,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      if ((res.changesCount ?? 0) > 0) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: "Infantry",
            subtitle: "Frontline shield & defense",
            value: infantryTier,
            onChange: setInfantryTier,
            icon: Shield,
          },
          {
            title: "Lancer",
            subtitle: "Breakthrough & cavalry",
            value: lancerTier,
            onChange: setLancerTier,
            icon: Swords,
          },
          {
            title: "Marksman",
            subtitle: "Backline ranged DPS",
            value: marksmanTier,
            onChange: setMarksmanTier,
            icon: Swords,
          },
        ].map((unit) => {
          const Icon = unit.icon;
          return (
            <Card key={unit.title} className="border-border/80 bg-card/90">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Icon className="size-4 text-primary" aria-hidden="true" />
                    {unit.title}
                  </CardTitle>
                  <TroopTierBadge tier={unit.value} />
                </div>
                <CardDescription className="text-xs">{unit.subtitle}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label>Unlocked Tier</Label>
                  <Select value={unit.value} onValueChange={unit.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {troopTiers.map((tier) => (
                        <SelectItem key={tier.code} value={tier.code}>
                          {tier.code} — {tier.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Button type="submit" disabled={saving} className="w-full sm:w-auto font-semibold gap-2">
        {saving ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Saving Troop Readiness...
          </>
        ) : (
          <>
            <Save className="size-4" />
            Save Troop Update
          </>
        )}
      </Button>
    </form>
  );
}
