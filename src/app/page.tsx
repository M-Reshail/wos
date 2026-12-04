import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Flame, Snowflake } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LandingAuthCard } from "@/components/auth/landing-auth-card";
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
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      {/* Full-bleed Whiteout Survival arctic fortress & Fire Crystal background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center bg-no-repeat scale-[1.02]"
        style={{ backgroundImage: "url('/images/wos-landing-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#050c14]/70 via-[#08121d]/60 to-[#050c14]/90"
      />

      {/* Top State Banner */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300 backdrop-blur-md">
            <Snowflake className="size-5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-foreground block">
              Whiteout Survival
            </span>
            <span className="text-[11px] font-mono text-primary block">
              ALLIANCE COMMAND
            </span>
          </div>
        </div>

        <Badge
          variant="outline"
          className="border-primary/50 bg-[#08121d]/80 text-primary font-mono text-xs px-3 py-1 backdrop-blur-md gap-1.5"
        >
          <Flame className="size-3.5 text-amber-400" aria-hidden="true" />
          State 2977
        </Badge>
      </header>

      {/* Centered State 2977 Title + Sign In / Register Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="text-center mb-6 space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-sky-300 drop-shadow">
            Whiteout Survival • State 2977
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white drop-shadow-md">
            State 2977 Alliance Roster
          </h1>
        </div>

        <LandingAuthCard supabaseConfigured={configured} />
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-xs text-slate-300/80">
        Whiteout Survival • State 2977 • Alliance Member Management
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading State 2977 Alliance Command...
        </div>
      }
    >
      <HomeSessionGate />
    </Suspense>
  );
}
