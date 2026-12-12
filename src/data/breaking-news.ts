import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { createPublicClient } from "@/lib/supabase/public";

export interface BreakingTickerItem {
  id: string;
  text: string;
  href: string | null;
  isExternal: boolean;
  thumbnailUrl: string | null;
  priority: number;
}

interface RawBreakingArticleTranslation {
  locale: string;
  slug: string | null;
}

interface RawBreakingArticle {
  slug: string;
  status: string;
  featured_image_url: string | null;
  article_translations: RawBreakingArticleTranslation[] | null;
}

interface RawBreakingNewsRow {
  id: string;
  text_en: string;
  text_te: string;
  article_id: string | null;
  link_url: string | null;
  priority: number;
  article: RawBreakingArticle | RawBreakingArticle[] | null;
}

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function normalizeSafeTickerHref(
  rawUrl: string | null | undefined
): { href: string; isExternal: boolean } | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { href: trimmed, isExternal: false };
  }

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return { href: trimmed, isExternal: true };
  }

  return null;
}

const fetchBreakingTickerItemsCached = unstable_cache(
  async (locale: Locale, limit: number): Promise<BreakingTickerItem[]> => {
    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();

      const { data, error } = await supabase
        .from("breaking_news")
        .select(
          `
          id,
          text_en,
          text_te,
          article_id,
          link_url,
          priority,
          article:articles (
            slug,
            status,
            featured_image_url,
            article_translations (
              locale,
              slug
            )
          )
        `
        )
        .eq("is_active", true)
        .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error || !data) {
        return [];
      }

      const rows = data as unknown as RawBreakingNewsRow[];

      return rows
        .map((row): BreakingTickerItem | null => {
          const text = (locale === "te" ? row.text_te : row.text_en).trim();
          if (!text) return null;

          let resolvedHref: { href: string; isExternal: boolean } | null = null;
          const linkedArticle = pickSingle(row.article);

          if (linkedArticle && linkedArticle.status === "published") {
            const translation = linkedArticle.article_translations?.find(
              (t) => t.locale === locale
            );
            const targetSlug = translation?.slug || linkedArticle.slug;
            if (targetSlug) {
              resolvedHref = {
                href: `/${locale}/news/${targetSlug}`,
                isExternal: false,
              };
            }
          }

          if (!resolvedHref) {
            resolvedHref = normalizeSafeTickerHref(row.link_url);
          }

          const thumbnailUrl =
            linkedArticle &&
            linkedArticle.status === "published" &&
            linkedArticle.featured_image_url?.trim()
              ? linkedArticle.featured_image_url.trim()
              : null;

          return {
            id: row.id,
            text,
            href: resolvedHref?.href ?? null,
            isExternal: resolvedHref?.isExternal ?? false,
            thumbnailUrl,
            priority: row.priority,
          };
        })
        .filter((item): item is BreakingTickerItem => item !== null);
    } catch {
      return [];
    }
  },
  ["public-breaking-ticker-items"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds, CACHE_TAGS.articles] }
);

export const getBreakingTickerItems = cache(
  async (locale: Locale, limit = 10): Promise<BreakingTickerItem[]> =>
    fetchBreakingTickerItemsCached(locale, limit)
);
