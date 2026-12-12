import type { MetadataRoute } from "next";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { SUPPORTED_LOCALES } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  // Core static localized routes
  const staticPaths = [
    "",
    "/news",
    "/districts",
    "/videos",
    "/live",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/editorial-policy",
  ];

  for (const locale of SUPPORTED_LOCALES) {
    for (const path of staticPaths) {
      entries.push({
        url: `${siteUrl}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === "" || path === "/news" ? "hourly" : "daily",
        priority: path === "" ? 1.0 : 0.8,
      });
    }
  }

  const [dbDistricts, categories] = await Promise.all([
    getActiveDistricts(),
    getActiveCategories(),
  ]);

  const districtSlugs =
    dbDistricts.length > 0
      ? dbDistricts.map((d) => d.slug)
      : TELANGANA_DISTRICTS.map((d) => d.slug);

  for (const locale of SUPPORTED_LOCALES) {
    for (const slug of districtSlugs) {
      entries.push({
        url: `${siteUrl}/${locale}/districts/${slug}`,
        lastModified: now,
        changeFrequency: "hourly",
        priority: 0.75,
      });
    }
  }

  for (const locale of SUPPORTED_LOCALES) {
    for (const category of categories) {
      entries.push({
        url: `${siteUrl}/${locale}/categories/${category.slug}`,
        lastModified: now,
        changeFrequency: "hourly",
        priority: 0.75,
      });
    }
  }

  // Published articles from public.article_translations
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
      .limit(1000);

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
        for (const trans of row.article_translations ?? []) {
          if (trans.locale !== "te" && trans.locale !== "en") continue;
          const articleSlug = trans.slug || row.slug;
          entries.push({
            url: `${siteUrl}/${trans.locale}/news/${articleSlug}`,
            lastModified: new Date(
              trans.updated_at || row.published_at || row.updated_at
            ),
            changeFrequency: "weekly",
            priority: 0.9,
          });
        }
      }
    }
  } catch {
    // Graceful fallback if Supabase credentials are not yet populated
  }

  return entries;
}
