import { RegisterForm } from "@/components/auth/auth-forms";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function RegisterPage() {
  return <RegisterForm supabaseConfigured={isSupabaseConfigured()} />;
}
