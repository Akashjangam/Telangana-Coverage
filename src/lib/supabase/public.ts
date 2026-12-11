import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedPublicClient: SupabaseClient | null = null;

/**
 * Cookieless anonymous Supabase client for public, RLS-enforced read queries
 * and public RPCs. Safe to use inside Next.js unstable_cache and ISR pages.
 */
export function createPublicClient(): SupabaseClient {
  if (cachedPublicClient) {
    return cachedPublicClient;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  cachedPublicClient = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  return cachedPublicClient;
}
