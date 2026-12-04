import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Flame,
  History,
  Lock,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getOptionalAuthContext } from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/constants/game";
import { isSupabaseConfigured } from "@/lib/supabase/env";

async function HomeSessionGate() {
  const configured = isSupabaseConfigured();
  const ctx = configured ? await getOptionalAuthContext() : null;

  if (ctx && ctx.user.is_active) {
    if (ctx.user.role === "player" && !ctx.ownProfile) {
      redirect("/player/onboarding");
    }
    redirect(getRoleHomePath(ctx.user.role));
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/80 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg border border-primary/40 bg-primary/15 text-primary">
              <Snowflake className="size-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight block">
                Whiteout Survival
              </span>
              <span className="text-[11px] font-mono text-primary block">
                ALLIANCE COMMAND
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="font-semibold">
              <Link href="/register">Register</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <Badge
              variant="outline"
              className="border-primary/40 bg-primary/10 text-primary font-mono text-xs px-3 py-1"
            >
              CENTRALIZED ALLIANCE INTELLIGENCE &amp; ROSTER TRACKING
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.1]">
              Command every furnace, hero star, and Helios upgrade across your alliance.
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
              Built for Whiteout Survival alliances. Players update their own heroes,
              troop tiers, Helios status, and furnace levels while every change is
              preserved in an immutable historical timeline for Leaders and Admins.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button size="lg" asChild className="font-semibold gap-2">
                <Link href="/login">
                  Enter Command Center
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-primary/30">
                <Link href="/register">Create Player Account</Link>
              </Button>
            </div>

            {!configured ? (
              <p className="text-xs font-mono text-amber-300/90 pt-2">
                Setup note: Connect NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
                in .env.local to activate live authentication and PostgreSQL RLS.
              </p>
            ) : null}
          </div>

          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Flame,
                title: "Furnace & Fire Crystal Scale",
                desc: "Track Lv.1–Lv.30 and FC1–FC10 accurately with true ordered sorting and alliance-wide average level calculation.",
              },
              {
                icon: Sparkles,
                title: "Controlled Hero Star Tracking",
                desc: "Dedicated hero catalog with exact enum values from 3 Stars and 4.1–4.9 through 5 Stars—extensible without DB migrations.",
              },
              {
                icon: Swords,
                title: "Infantry, Lancer & Marksman",
                desc: "Track T9, T10, T11, and future troop tiers alongside Helios unlock readiness for every member.",
              },
              {
                icon: History,
                title: "Immutable Progression History",
                desc: "Every update preserves previous values, updated values, timestamps, actor attribution, and full state snapshots.",
              },
              {
                icon: Users,
                title: "Leader Directory & Comparison",
                desc: "Fast indexed search by name or unique player ID, multi-filter roster views, rankings, and side-by-side comparison.",
              },
              {
                icon: ShieldCheck,
                title: "Strict PostgreSQL RLS Security",
                desc: "Players can only view and edit their own records. Admin owns role delegation and claim-token account linking.",
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="border-border/80 bg-card/85 hover:border-primary/30 transition-colors"
                >
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex size-9 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {feature.desc}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70 py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Lock className="size-3.5 text-primary" aria-hidden="true" />
            Protected by Supabase Row Level Security
          </span>
          <span>Whiteout Survival Alliance Member Management System</span>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading Alliance Command...
        </div>
      }
    >
      <HomeSessionGate />
    </Suspense>
  );
}
