import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, District } from "@/types/database";

const CATEGORY_SELECT =
  "id, name_en, name_te, slug, description_en, description_te, display_order, is_active, created_at";
const DISTRICT_SELECT =
  "id, name_en, name_te, slug, region, display_order, is_active, created_at";

const fetchActiveCategoriesCached = unstable_cache(
  async (): Promise<Category[]> => {
    try {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from("categories")
        .select(CATEGORY_SELECT)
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
        .select(DISTRICT_SELECT)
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

export const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  cinema: "entertainment",
  "government-jobs": "jobs",
  "education-jobs": "education",
};

export function resolveCategorySlugAlias(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  return CATEGORY_SLUG_ALIASES[normalized] ?? normalized;
}

export function getMatchingCategoryIds(
  categories: Category[],
  slug: string
): string[] {
  const normalized = slug.trim().toLowerCase();
  const canonical = resolveCategorySlugAlias(normalized);
  return categories
    .filter(
      (cat) =>
        cat.slug === normalized ||
        cat.slug === canonical ||
        resolveCategorySlugAlias(cat.slug) === canonical
    )
    .map((cat) => cat.id);
}

export const getActiveCategories = cache(fetchActiveCategoriesCached);

export const getActiveDistricts = cache(fetchActiveDistrictsCached);

export const getCategoryBySlug = cache(
  async (slug: string): Promise<Category | null> => {
    const categories = await getActiveCategories();
    const normalized = slug.trim().toLowerCase();
    const canonical = resolveCategorySlugAlias(normalized);
    return (
      categories.find((cat) => cat.slug === normalized) ??
      categories.find((cat) => cat.slug === canonical) ??
      categories.find((cat) => resolveCategorySlugAlias(cat.slug) === canonical) ??
      null
    );
  }
);

export const getDistrictBySlug = cache(
  async (slug: string): Promise<District | null> => {
    const districts = await getActiveDistricts();
    return districts.find((dist) => dist.slug === slug) ?? null;
  }
);
