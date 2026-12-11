import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, District } from "@/types/database";

const fetchActiveCategoriesCached = unstable_cache(
  async (): Promise<Category[]> => {
    try {
      const supabase = createPublicClient();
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
  },
  ["public-active-categories"],
  { revalidate: 60, tags: [CACHE_TAGS.taxonomy] }
);

const fetchActiveDistrictsCached = unstable_cache(
  async (): Promise<District[]> => {
    try {
      const supabase = createPublicClient();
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
  },
  ["public-active-districts"],
  { revalidate: 60, tags: [CACHE_TAGS.taxonomy] }
);

export const getActiveCategories = cache(fetchActiveCategoriesCached);

export const getActiveDistricts = cache(fetchActiveDistrictsCached);

export const getCategoryBySlug = cache(
  async (slug: string): Promise<Category | null> => {
    const categories = await getActiveCategories();
    return categories.find((cat) => cat.slug === slug) ?? null;
  }
);

export const getDistrictBySlug = cache(
  async (slug: string): Promise<District | null> => {
    const districts = await getActiveDistricts();
    return districts.find((dist) => dist.slug === slug) ?? null;
  }
);
