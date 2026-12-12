import { createClient as createSupabaseClient } from "@supabase/supabase-js";

function isPlaceholderEnv(value: string | undefined): boolean {
  const trimmed = value?.trim() || "";
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return lower.startsWith("your-") || lower.includes("placeholder");
}

function decodeJwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(json) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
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

  const jwtRole = decodeJwtRole(serviceRoleKey!);
  if (jwtRole === "anon") {
    throw new Error(
      "Invalid SUPABASE_SERVICE_ROLE_KEY: the configured key has JWT role 'anon' instead of 'service_role'. Replace it with your Supabase project's service_role secret key."
    );
  }
  if (jwtRole !== null && jwtRole !== "service_role") {
    throw new Error(
      `Invalid SUPABASE_SERVICE_ROLE_KEY: expected JWT role 'service_role', got '${jwtRole}'.`
    );
  }

  return createSupabaseClient(supabaseUrl!, serviceRoleKey!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
