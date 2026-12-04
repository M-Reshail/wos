import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Flame, Snowflake } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LandingAuthCard } from "@/components/auth/landing-auth-card";
import { Snowfall3D } from "@/components/shared/snowfall-3d";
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
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-sky-50">
      {/* Bright Whiteout Survival Fortress Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center bg-no-repeat scale-[1.02] brightness-110 saturate-110"
        style={{ backgroundImage: "url('/images/wos-landing-bg.jpg')" }}
      />
      {/* Light Glacial Veil so the snowy scene looks bright & luminous */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-sky-100/45 via-white/25 to-sky-100/60"
      />

      {/* 3D Falling Snowflakes Overlay */}
      <Snowfall3D />

      {/* Top State Banner */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-3 rounded-xl bg-white/85 px-3.5 py-2 border border-sky-200/90 shadow-sm backdrop-blur-md">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sky-600 text-white shadow-sm">
            <Snowflake className="size-5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-slate-900 block">
              Whiteout Survival
            </span>
            <span className="text-[11px] font-mono font-semibold text-sky-700 block">
              ALLIANCE COMMAND
            </span>
          </div>
        </div>

        <Badge
          variant="outline"
          className="border-amber-300 bg-white/90 text-amber-800 font-mono text-xs font-semibold px-3.5 py-1.5 shadow-sm backdrop-blur-md gap-1.5"
        >
          <Flame className="size-3.5 text-amber-500" aria-hidden="true" />
          State 2977
        </Badge>
      </header>

      {/* Centered State 2977 Header + Light Frosted Sign In / Register Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="text-center mb-5 space-y-2">
          <span className="inline-block rounded-full bg-white/85 border border-sky-200 px-3.5 py-1 text-xs font-mono font-semibold uppercase tracking-[0.2em] text-sky-800 shadow-sm backdrop-blur-md">
            Whiteout Survival • State 2977
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)]">
            State 2977 Alliance Portal
          </h1>
        </div>

        <LandingAuthCard supabaseConfigured={configured} />
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-xs font-medium text-slate-800 drop-shadow-[0_1px_4px_rgba(255,255,255,0.95)]">
        Whiteout Survival • State 2977 • Alliance Member Management
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-sky-50 text-sm text-slate-600">
          Loading State 2977 Alliance Command...
        </div>
      }
    >
      <HomeSessionGate />
    </Suspense>
  );
}
