import { createClient as createSupabaseClient } from "@supabase/supabase-js";

function isPlaceholderEnv(value: string | undefined): boolean {
  const trimmed = value?.trim() || "";
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return lower.startsWith("your-") || lower.includes("placeholder");
}

/**
 * Returns true when both NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 * are set to non-placeholder values.
 */
export function isServiceRoleConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  return (
    !isPlaceholderEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    !isPlaceholderEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

/**
 * Create a privileged Supabase client using the service role key.
 * Must only be invoked in server-side code.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createAdminClient() cannot be called in a browser environment."
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (isPlaceholderEnv(supabaseUrl) || isPlaceholderEnv(serviceRoleKey)) {
    throw new Error(
      "Missing or placeholder NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createSupabaseClient(supabaseUrl!, serviceRoleKey!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
