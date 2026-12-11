import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AuthenticatedProfile {
  user: User;
  profile: Profile;
}

/**
 * Fetch the authenticated Supabase user and matching public.profiles record.
 * Returns null if unauthenticated or profile lookup fails.
 */
export async function getCurrentProfile(): Promise<AuthenticatedProfile | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return null;
    }

    return {
      user,
      profile: profile as Profile,
    };
  } catch {
    return null;
  }
}

/**
 * Enforce active editorial owner access on /admin/* server routes.
 */
export async function requireOwner(): Promise<AuthenticatedProfile> {
  const session = await getCurrentProfile();

  if (
    !session ||
    !session.profile.is_active ||
    session.profile.role !== "owner"
  ) {
    redirect("/admin/login");
  }

  return session;
}

/**
 * Enforce active reporter access on /reporter/* server routes.
 */
export async function requireActiveReporter(): Promise<AuthenticatedProfile> {
  const session = await getCurrentProfile();

  if (
    !session ||
    !session.profile.is_active ||
    session.profile.role !== "reporter"
  ) {
    redirect("/reporter/login");
  }

  return session;
}
