import type { MetadataRoute } from "next";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { DEFAULT_LOCALE } from "@/i18n/config";
import {
  DEFAULT_ACTIVE_CATEGORIES,
  TELANGANA_DISTRICTS,
} from "@/lib/constants/telangana";
import { createPublicClient } from "@/lib/supabase/public";
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = resolvePublicSiteUrl();
  const locale = DEFAULT_LOCALE;
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "", changeFrequency: "hourly", priority: 1.0 },
    { path: "/news", changeFrequency: "hourly", priority: 0.9 },
    { path: "/districts", changeFrequency: "hourly", priority: 0.85 },
    { path: "/videos", changeFrequency: "daily", priority: 0.8 },
    { path: "/live", changeFrequency: "daily", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
    { path: "/editorial-policy", changeFrequency: "monthly", priority: 0.5 },
    { path: "/grievance", changeFrequency: "yearly", priority: 0.4 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.4 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
  ];

  for (const route of staticRoutes) {
    entries.push({
      url: `${siteUrl}/${locale}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    });
  }

  const [dbDistricts, dbCategories] = await Promise.all([
    getActiveDistricts(),
    getActiveCategories(),
  ]);

  const districtSlugs =
    dbDistricts.length > 0
      ? dbDistricts.map((d) => d.slug)
      : TELANGANA_DISTRICTS.map((d) => d.slug);

  for (const slug of districtSlugs) {
    entries.push({
      url: `${siteUrl}/${locale}/districts/${slug}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.8,
    });
  }

  const categorySlugs =
    dbCategories.length > 0
      ? dbCategories.map((c) => c.slug)
      : DEFAULT_ACTIVE_CATEGORIES.map((c) => c.slug);

  for (const slug of categorySlugs) {
    entries.push({
      url: `${siteUrl}/${locale}/categories/${slug}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.8,
    });
  }

  try {
    const supabase = createPublicClient();
    const nowIso = now.toISOString();

    const { data, error } = await supabase
      .from("articles")
      .select(
        `
        slug,
        published_at,
        updated_at,
        article_translations (
          locale,
          slug,
          updated_at
        )
      `
      )
      .eq("status", "published")
      .lte("published_at", nowIso)
      .order("published_at", { ascending: false })
      .limit(5000);

    if (!error && data) {
      for (const row of data as Array<{
        slug: string;
        published_at: string | null;
        updated_at: string;
        article_translations: Array<{
          locale: string;
          slug: string | null;
          updated_at: string;
        }> | null;
      }>) {
        const trans = row.article_translations?.find(
          (item) => item.locale === locale
        );
        if (!trans) continue;

        const articleSlug = trans.slug || row.slug;
        entries.push({
          url: `${siteUrl}/${locale}/news/${articleSlug}`,
          lastModified: new Date(
            trans.updated_at || row.updated_at || row.published_at || now
          ),
          changeFrequency: "daily",
          priority: 0.9,
        });
      }
    }
  } catch {
    // Graceful fallback when Supabase is unreachable during build
  }

  return entries;
}
