"use client";

import { useState } from "react";
import { Flame, Loader2, Plus, Save, Shield, Sparkles, Swords } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { HeroClassBadge } from "@/components/shared/game-badges";
import {
  adminCreateFurnaceLevelAction,
  adminCreateHeroAction,
  adminCreateTroopTierAction,
  adminToggleHeroActiveAction,
  adminUpdateAllianceSettingsAction,
} from "@/app/(app)/admin/actions";
import type {
  AllianceSettings,
  FurnaceLevelItem,
  HeroCatalogItem,
  TroopCategory,
  TroopTierItem,
} from "@/types/database";

export function SystemSettingsManager({
  allianceSettings,
  heroes,
  troopTiers,
  furnaceLevels,
}: {
  allianceSettings: AllianceSettings;
  heroes: HeroCatalogItem[];
  troopTiers: TroopTierItem[];
  furnaceLevels: FurnaceLevelItem[];
}) {
  // Alliance settings
  const [allianceName, setAllianceName] = useState(allianceSettings.alliance_name);
  const [allianceTag, setAllianceTag] = useState(allianceSettings.alliance_tag);
  const [serverState, setServerState] = useState(allianceSettings.server_state);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add Hero
  const [heroName, setHeroName] = useState("");
  const [heroGen, setHeroGen] = useState("8");
  const [heroClass, setHeroClass] = useState<TroopCategory>("Infantry");
  const [heroRarity, setHeroRarity] = useState<"SSR" | "SR" | "R">("SSR");
  const [addingHero, setAddingHero] = useState(false);
  const [togglingHeroId, setTogglingHeroId] = useState<string | null>(null);

  // Add Troop Tier
  const [tierCode, setTierCode] = useState("");
  const [tierLabel, setTierLabel] = useState("");
  const [tierOrder, setTierOrder] = useState("12");
  const [addingTier, setAddingTier] = useState(false);

  // Add Furnace Level
  const [furnaceCode, setFurnaceCode] = useState("");
  const [furnaceLabel, setFurnaceLabel] = useState("");
  const [furnaceOrder, setFurnaceOrder] = useState(
    String(
      Math.max(40, ...furnaceLevels.map((f) => f.sort_order)) + 1
    )
  );
  const [addingFurnace, setAddingFurnace] = useState(false);

  async function handleSaveAlliance(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminUpdateAllianceSettingsAction({
        allianceName,
        allianceTag,
        serverState,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleAddHero(e: React.FormEvent) {
    e.preventDefault();
    setAddingHero(true);
    try {
      const res = await adminCreateHeroAction({
        name: heroName,
        generation: Number(heroGen),
        heroClass,
        rarity: heroRarity,
        sortOrder: heroes.length * 10 + 100,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setHeroName("");
    } finally {
      setAddingHero(false);
    }
  }

  async function handleToggleHero(hero: HeroCatalogItem) {
    setTogglingHeroId(hero.id);
    try {
      const res = await adminToggleHeroActiveAction({
        heroId: hero.id,
        isActive: !hero.is_active,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    } finally {
      setTogglingHeroId(null);
    }
  }

  async function handleAddTier(e: React.FormEvent) {
    e.preventDefault();
    setAddingTier(true);
    try {
      const res = await adminCreateTroopTierAction({
        code: tierCode,
        label: tierLabel,
        sortOrder: Number(tierOrder),
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setTierCode("");
      setTierLabel("");
    } finally {
      setAddingTier(false);
    }
  }

  async function handleAddFurnace(e: React.FormEvent) {
    e.preventDefault();
    setAddingFurnace(true);
    try {
      const res = await adminCreateFurnaceLevelAction({
        code: furnaceCode,
        label: furnaceLabel,
        sortOrder: Number(furnaceOrder),
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setFurnaceCode("");
      setFurnaceLabel("");
    } finally {
      setAddingFurnace(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Alliance Branding */}
      <Card className="border-border/90 bg-card/95 gold-glow-subtle">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="size-5 text-primary" aria-hidden="true" />
            Alliance Identity &amp; Defaults
          </CardTitle>
          <CardDescription>
            Customize your alliance name, short tag, and server/state identifier shown
            across the command center.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSaveAlliance}
            className="grid gap-4 sm:grid-cols-4 items-end"
          >
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="sys-alliance-name">Alliance Name</Label>
              <Input
                id="sys-alliance-name"
                value={allianceName}
                onChange={(e) => setAllianceName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sys-alliance-tag">Tag</Label>
              <Input
                id="sys-alliance-tag"
                className="font-mono uppercase"
                value={allianceTag}
                onChange={(e) => setAllianceTag(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sys-state">Server / State</Label>
              <Input
                id="sys-state"
                value={serverState}
                onChange={(e) => setServerState(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-4">
              <Button
                type="submit"
                disabled={savingSettings}
                className="w-full sm:w-auto gap-2 font-semibold"
              >
                {savingSettings ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save Alliance Identity
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Extensible Hero Catalog */}
      <Card className="border-border/90 bg-card/95">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="size-5 text-primary" aria-hidden="true" />
            Hero Catalog Management ({heroes.length})
          </CardTitle>
          <CardDescription>
            Add new Whiteout Survival heroes as future generations release—no database
            schema migration required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form
            onSubmit={handleAddHero}
            className="grid gap-3 sm:grid-cols-5 items-end rounded-lg border border-border/80 bg-muted/30 p-4"
          >
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="sys-hero-name">New Hero Name</Label>
              <Input
                id="sys-hero-name"
                placeholder="e.g. Sonya"
                value={heroName}
                onChange={(e) => setHeroName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sys-hero-gen">Generation</Label>
              <Input
                id="sys-hero-gen"
                type="number"
                min={1}
                max={50}
                value={heroGen}
                onChange={(e) => setHeroGen(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select
                value={heroClass}
                onValueChange={(v) => setHeroClass(v as TroopCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Infantry">Infantry</SelectItem>
                  <SelectItem value="Lancer">Lancer</SelectItem>
                  <SelectItem value="Marksman">Marksman</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Rarity</Label>
              <Select
                value={heroRarity}
                onValueChange={(v) => setHeroRarity(v as "SSR" | "SR" | "R")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SSR">SSR</SelectItem>
                  <SelectItem value="SR">SR</SelectItem>
                  <SelectItem value="R">R</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-5">
              <Button
                type="submit"
                disabled={addingHero}
                className="w-full sm:w-auto gap-1.5 font-semibold"
              >
                {addingHero ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Add Hero to Catalog
              </Button>
            </div>
          </form>

          <div className="md:hidden space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {heroes.map((hero) => (
              <div
                key={hero.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/75 bg-background/60 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm truncate">{hero.name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {hero.rarity}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      Gen {hero.generation}
                    </span>
                    <HeroClassBadge heroClass={hero.hero_class} />
                  </div>
                </div>
                <Switch
                  checked={hero.is_active}
                  disabled={togglingHeroId === hero.id}
                  onCheckedChange={() => handleToggleHero(hero)}
                  aria-label={`Toggle ${hero.name} availability`}
                />
              </div>
            ))}
          </div>

          <div className="hidden md:block rounded-md border border-border/70 max-h-80 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70">
                  <TableHead>Hero</TableHead>
                  <TableHead>Gen</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Rarity</TableHead>
                  <TableHead className="text-right">Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {heroes.map((hero) => (
                  <TableRow key={hero.id} className="border-border/60">
                    <TableCell className="font-medium">{hero.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      Gen {hero.generation}
                    </TableCell>
                    <TableCell>
                      <HeroClassBadge heroClass={hero.hero_class} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">
                        {hero.rarity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={hero.is_active}
                        disabled={togglingHeroId === hero.id}
                        onCheckedChange={() => handleToggleHero(hero)}
                        aria-label={`Toggle ${hero.name} availability`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Extensible Troop Tiers & Furnace Levels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 bg-card/90">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Swords className="size-4 text-primary" aria-hidden="true" />
              Troop Tiers Catalog
            </CardTitle>
            <CardDescription>
              Accommodate future troop tiers (e.g. T12) without changing the schema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {troopTiers.map((t) => (
                <Badge key={t.code} variant="outline" className="font-mono">
                  {t.code} ({t.label})
                </Badge>
              ))}
            </div>
            <form onSubmit={handleAddTier} className="grid gap-3 sm:grid-cols-3 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="tier-code">Code</Label>
                <Input
                  id="tier-code"
                  placeholder="T12"
                  className="font-mono uppercase"
                  value={tierCode}
                  onChange={(e) => setTierCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tier-label">Label</Label>
                <Input
                  id="tier-label"
                  placeholder="Tier 12"
                  value={tierLabel}
                  onChange={(e) => setTierLabel(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tier-order">Sort Order</Label>
                <Input
                  id="tier-order"
                  type="number"
                  value={tierOrder}
                  onChange={(e) => setTierOrder(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={addingTier}
                  className="w-full sm:w-auto"
                >
                  <Plus className="size-3.5 mr-1.5" />
                  Add Troop Tier
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/90">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="size-4 text-amber-400" aria-hidden="true" />
              Furnace Level Scale
            </CardTitle>
            <CardDescription>
              Extend Fire Crystal furnace levels (e.g. FC11+) seamlessly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {furnaceLevels.slice(-12).map((f) => (
                <Badge key={f.code} variant="outline" className="font-mono text-xs">
                  {f.code}
                </Badge>
              ))}
            </div>
            <form
              onSubmit={handleAddFurnace}
              className="grid gap-3 sm:grid-cols-3 items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="fc-code">Code</Label>
                <Input
                  id="fc-code"
                  placeholder="FC11"
                  className="font-mono uppercase"
                  value={furnaceCode}
                  onChange={(e) => setFurnaceCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fc-label">Label</Label>
                <Input
                  id="fc-label"
                  placeholder="Fire Crystal 11"
                  value={furnaceLabel}
                  onChange={(e) => setFurnaceLabel(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fc-order">Sort Order</Label>
                <Input
                  id="fc-order"
                  type="number"
                  value={furnaceOrder}
                  onChange={(e) => setFurnaceOrder(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={addingFurnace}
                  className="w-full sm:w-auto"
                >
                  <Plus className="size-3.5 mr-1.5" />
                  Add Furnace Level
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
