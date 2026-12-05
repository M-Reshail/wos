import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Flame, Snowflake } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LandingAuthCard } from "@/components/auth/landing-auth-card";
import { Snowfall3D } from "@/components/shared/snowfall-3d";
import { ThemeToggle } from "@/components/shared/theme-toggle";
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
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-sky-50 dark:bg-[#08101a]">
      {/* Whiteout Survival Fortress Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center bg-no-repeat scale-[1.02] brightness-110 saturate-110 dark:brightness-90 dark:saturate-100"
        style={{ backgroundImage: "url('/images/wos-landing-bg.jpg')" }}
      />
      {/* Adaptive Light / Dark Glacial Veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-sky-100/45 via-white/25 to-sky-100/60 dark:from-[#050c14]/75 dark:via-[#08121d]/65 dark:to-[#050c14]/90"
      />

      {/* 3D Falling Snowflakes Overlay */}
      <Snowfall3D />

      {/* Top State Banner */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-3.5 pt-4 sm:px-6 sm:pt-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 rounded-xl bg-white/85 dark:bg-[#0c1726]/85 px-2.5 py-1.5 sm:px-3.5 sm:py-2 border border-sky-200/90 dark:border-sky-400/25 shadow-sm backdrop-blur-md min-w-0">
          <div className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 dark:bg-sky-500/20 dark:border dark:border-sky-400/35 text-white dark:text-sky-300 shadow-sm">
            <Snowflake className="size-4 sm:size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 block truncate">
              Whiteout Survival
            </span>
            <span className="text-[10px] sm:text-[11px] font-mono font-semibold text-sky-700 dark:text-amber-300 block truncate">
              ALLIANCE COMMAND
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Badge
            variant="outline"
            className="border-amber-300 dark:border-amber-400/45 bg-white/90 dark:bg-[#0c1726]/85 text-amber-800 dark:text-amber-300 font-mono text-[11px] sm:text-xs font-semibold px-2.5 py-1 sm:px-3.5 sm:py-1.5 shadow-sm backdrop-blur-md gap-1 sm:gap-1.5"
          >
            <Flame className="size-3 sm:size-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            State 2977
          </Badge>
          <ThemeToggle className="bg-white/90 dark:bg-[#0c1726]/85 border-sky-200 dark:border-sky-400/25 backdrop-blur-md shadow-sm" />
        </div>
      </header>

      {/* Centered State 2977 Header + Adaptive Sign In / Register Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-3.5 py-5 sm:px-4 sm:py-10">
        <div className="text-center mb-4 sm:mb-5 space-y-1.5 sm:space-y-2">
          <span className="inline-block rounded-full bg-white/85 dark:bg-[#0c1726]/85 border border-sky-200 dark:border-sky-400/30 px-3 py-0.5 sm:px-3.5 sm:py-1 text-[11px] sm:text-xs font-mono font-semibold uppercase tracking-[0.16em] sm:tracking-[0.2em] text-sky-800 dark:text-sky-300 shadow-sm backdrop-blur-md">
            Whiteout Survival • State 2977
          </span>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            State 2977 Alliance Portal
          </h1>
        </div>

        <LandingAuthCard supabaseConfigured={configured} />
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-xs font-medium text-slate-800 dark:text-slate-300/85 drop-shadow-[0_1px_4px_rgba(255,255,255,0.95)] dark:drop-shadow-none">
        Whiteout Survival • State 2977 • Alliance Member Management
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
          Loading State 2977 Alliance Command...
        </div>
      }
    >
      <HomeSessionGate />
    </Suspense>
  );
}
