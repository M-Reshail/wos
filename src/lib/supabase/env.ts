export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  siteUrl: string;
}

const PLACEHOLDER_HOSTS = new Set(["your-project-ref.supabase.co", "localhost.invalid"]);

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return false;
  }

  if (
    anonKey === "your-supabase-anon-key" ||
    anonKey.includes("your-supabase-")
  ) {
    return false;
  }

  try {
    const parsed = new URL(url);
    if (PLACEHOLDER_HOSTS.has(parsed.hostname) || parsed.hostname.includes("your-project-ref")) {
      return false;
    }
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabaseEnv(): SupabaseEnvConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  if (!isSupabaseConfigured() || !url || !anonKey) {
    throw new Error(
      "Supabase environment variables are missing or still set to placeholders. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart the dev server."
    );
  }

  return { url, anonKey, siteUrl };
}
