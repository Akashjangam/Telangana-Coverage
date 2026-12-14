import { NextResponse } from "next/server";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { createPublicClient } from "@/lib/supabase/public";
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";
import { stripArticleFormatting } from "@/lib/utils/share";

export const revalidate = 300;

const NEWS_WINDOW_HOURS = 72;

interface NewsSitemapTranslation {
  locale: string;
  slug: string | null;
  title: string | null;
}

interface NewsSitemapTaxonomy {
  name_en: string;
  name_te: string;
}

interface NewsSitemapRow {
  slug: string;
  published_at: string | null;
  updated_at: string;
  category: NewsSitemapTaxonomy | NewsSitemapTaxonomy[] | null;
  district: NewsSitemapTaxonomy | NewsSitemapTaxonomy[] | null;
  article_translations: NewsSitemapTranslation[] | null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function GET() {
  const siteUrl = resolvePublicSiteUrl();
  const locale = DEFAULT_LOCALE;
  const now = new Date();
  const cutoffIso = new Date(
    now.getTime() - NEWS_WINDOW_HOURS * 60 * 60 * 1000
  ).toISOString();
  const nowIso = now.toISOString();

  let urlEntriesXml = "";

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("articles")
      .select(
        `
        slug,
        published_at,
        updated_at,
        category:categories!articles_category_id_fkey ( name_en, name_te ),
        district:districts!articles_district_id_fkey ( name_en, name_te ),
        article_translations!inner (
          locale,
          slug,
          title
        )
      `
      )
      .eq("status", "published")
      .eq("article_translations.locale", locale)
      .gte("published_at", cutoffIso)
      .lte("published_at", nowIso)
      .order("published_at", { ascending: false })
      .limit(1000);

    if (!error && data) {
      urlEntriesXml = (data as unknown as NewsSitemapRow[])
        .map((row) => {
          const trans = row.article_translations?.find(
            (item) => item.locale === locale
          );
          const cleanTitle = stripArticleFormatting(trans?.title);
          if (!trans || !cleanTitle) {
            return null;
          }

          const articleSlug = trans.slug || row.slug;
          const articleUrl = `${siteUrl}/${locale}/news/${articleSlug}`;
          const pubDate = new Date(
            row.published_at || row.updated_at || nowIso
          ).toISOString();

          const category = pickSingle(row.category);
          const district = pickSingle(row.district);
          const keywords = [
            category?.name_te,
            category?.name_en,
            district?.name_te,
            district?.name_en,
            "Telangana News",
          ]
            .filter((item): item is string => Boolean(item && item.trim()))
            .join(", ");

          return [
            "  <url>",
            `    <loc>${escapeXml(articleUrl)}</loc>`,
            "    <news:news>",
            "      <news:publication>",
            "        <news:name>Telangana Coverage</news:name>",
            `        <news:language>${locale}</news:language>`,
            "      </news:publication>",
            `      <news:publication_date>${escapeXml(pubDate)}</news:publication_date>`,
            `      <news:title>${escapeXml(cleanTitle)}</news:title>`,
            keywords
              ? `      <news:keywords>${escapeXml(keywords)}</news:keywords>`
              : null,
            "    </news:news>",
            "  </url>",
          ]
            .filter(Boolean)
            .join("\n");
        })
        .filter((entry): entry is string => Boolean(entry))
        .join("\n");
    }
  } catch {
    // Return valid empty urlset if Supabase is unavailable during build/startup
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    urlEntriesXml,
    "</urlset>",
  ]
    .filter(Boolean)
    .join("\n");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
