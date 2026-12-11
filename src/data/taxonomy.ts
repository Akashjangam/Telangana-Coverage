import { createClient } from "@/lib/supabase/server";
import type { Category, District } from "@/types/database";

export async function getActiveCategories(): Promise<Category[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data as Category[];
  } catch {
    return [];
  }
}

export async function getActiveDistricts(): Promise<District[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("districts")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data as District[];
  } catch {
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as Category;
  } catch {
    return null;
  }
}

export async function getDistrictBySlug(slug: string): Promise<District | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("districts")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as District;
  } catch {
    return null;
  }
}
