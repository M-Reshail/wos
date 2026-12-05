"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { getRoleHomePath, inGameIdToAuthEmail } from "@/lib/constants/game";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validators/schemas";
import type { AppRole } from "@/types/database";

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  redirectTo?: string;
}

export async function loginAction(input: {
  inGameId: string;
  password: string;
  next?: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Supabase environment variables are not configured yet.",
    };
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Enter a valid In-game User ID and password.",
    };
  }

  const authEmail = inGameIdToAuthEmail(parsed.data.inGameId);
  const supabase = await createClient();
  let data: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>["data"];
  let error: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>["error"];

  try {
    const result = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: parsed.data.password,
    });
    data = result.data;
    error = result.error;
  } catch {
    return {
      ok: false,
      message:
        "Cannot connect to Supabase Auth. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart the server.",
    };
  }

  if (error || !data.user) {
    if (error?.message?.toLowerCase().includes("fetch failed")) {
      return {
        ok: false,
        message:
          "Cannot connect to Supabase Auth. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart the server.",
      };
    }
    return {
      ok: false,
      message: "Invalid In-game User ID or password.",
    };
  }

  const { data: userRow, error: profileErr } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileErr) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: `Database error (${profileErr.message}). Ensure migrations 001–004 are applied in Supabase SQL Editor.`,
    };
  }

  if (!userRow) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message:
        "Account record not initialized in database. Ensure Supabase migrations (001–004) are applied.",
    };
  }

  if (!userRow.is_active) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "Your account has been suspended by an Alliance Admin.",
    };
  }

  const role = userRow.role as AppRole;
  let destination = getRoleHomePath(role);

  if (role === "player") {
    const { data: playerProfile } = await supabase
      .from("player_profiles")
      .select("id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!playerProfile) {
      destination = "/player/onboarding";
    }
  }

  if (input.next && input.next.startsWith("/")) {
    if (
      role === "admin" ||
      (role === "leader" && !input.next.startsWith("/admin")) ||
      (role === "player" &&
        !input.next.startsWith("/admin") &&
        !input.next.startsWith("/dashboard"))
    ) {
      destination = input.next;
    }
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    redirectTo: destination,
  };
}

export async function registerAction(input: {
  fullName: string;
  inGameId: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Supabase environment variables are not configured yet.",
    };
  }

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please review your registration details.",
    };
  }

  const authEmail = inGameIdToAuthEmail(parsed.data.inGameId);
  const supabase = await createClient();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  // When SUPABASE_SERVICE_ROLE_KEY is configured server-side, create the user
  // pre-confirmed so In-game User ID accounts work without any email inbox.
  if (serviceRoleKey) {
    try {
      const { url } = getSupabaseEnv();
      const adminClient = createSupabaseAdminClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { error: createErr } = await adminClient.auth.admin.createUser({
        email: authEmail,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.data.fullName,
          in_game_id: parsed.data.inGameId.trim(),
        },
      });

      if (createErr) {
        const msg = createErr.message.toLowerCase();
        if (msg.includes("already") || msg.includes("exists")) {
          return {
            ok: false,
            message: "This In-game User ID is already registered. Sign in instead.",
          };
        }
        return { ok: false, message: createErr.message };
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: parsed.data.password,
      });

      if (signInErr) {
        return {
          ok: true,
          redirectTo: "/login",
          message: "Account created. Please sign in with your In-game User ID.",
        };
      }

      revalidatePath("/", "layout");
      return {
        ok: true,
        redirectTo: "/player/onboarding",
        message: "Account created successfully.",
      };
    } catch {
      return {
        ok: false,
        message:
          "Cannot connect to Supabase Auth. Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local and restart the server.",
      };
    }
  }

  let data: Awaited<ReturnType<typeof supabase.auth.signUp>>["data"];
  let error: Awaited<ReturnType<typeof supabase.auth.signUp>>["error"];

  try {
    const result = await supabase.auth.signUp({
      email: authEmail,
      password: parsed.data.password,
      options: {
        // Role is ALWAYS enforced as 'player' inside PostgreSQL handle_new_auth_user()
        data: {
          full_name: parsed.data.fullName,
          in_game_id: parsed.data.inGameId.trim(),
        },
      },
    });
    data = result.data;
    error = result.error;
  } catch {
    return {
      ok: false,
      message:
        "Cannot connect to Supabase Auth. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart the server.",
    };
  }

  if (error) {
    if (error.message.toLowerCase().includes("fetch failed")) {
      return {
        ok: false,
        message:
          "Cannot connect to Supabase Auth. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart the server.",
      };
    }
    if (error.message.toLowerCase().includes("already registered")) {
      return {
        ok: false,
        message: "This In-game User ID is already registered. Sign in instead.",
      };
    }
    return {
      ok: false,
      message: error.message,
    };
  }

  if (!data.session) {
    return {
      ok: false,
      message:
        "Account created, but Email Confirmation is currently enabled in Supabase Auth. Disable 'Confirm email' in Supabase Auth -> Providers -> Email so In-game User ID accounts can sign in immediately.",
    };
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    redirectTo: "/player/onboarding",
    message: "Account created successfully.",
  };
}

export async function resetPasswordAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Supabase environment variables are not configured yet.",
    };
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: true,
    redirectTo: "/login",
    message: "Password updated successfully. You can now sign in.",
  };
}

export async function logoutAction(): Promise<never> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
