"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuthContext as requireAuthContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  accountSettingsSchema,
  resetPasswordSchema,
} from "@/lib/validators/schemas";

export interface SettingsActionResult {
  ok: boolean;
  message: string;
}

export async function updateAccountNameAction(input: {
  fullName: string;
}): Promise<SettingsActionResult> {
  const ctx = await requireAuthContext();
  const parsed = accountSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid display name.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("users")
    .update({ full_name: parsed.data.fullName })
    .eq("id", ctx.user.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { ok: true, message: "Account display name updated." };
}

export async function changePasswordAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<SettingsActionResult> {
  await requireAuthContext();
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
    return { ok: false, message: error.message };
  }

  return { ok: true, message: "Password changed successfully." };
}
