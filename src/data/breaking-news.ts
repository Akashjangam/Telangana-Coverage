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

interface RawFallbackTranslation {
  locale: string;
  slug: string | null;
  title: string;
}

interface RawFallbackArticleRow {
  id: string;
  slug: string;
  featured_image_url: string | null;
  is_breaking: boolean;
  is_lead: boolean;
  published_at: string | null;
  article_translations: RawFallbackTranslation[] | null;
}

const MIN_TICKER_ITEMS = 5;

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

      const activeItems: BreakingTickerItem[] = [];
      const seenArticleIds = new Set<string>();
      const seenHrefs = new Set<string>();

      if (!error && data) {
        const rows = data as unknown as RawBreakingNewsRow[];
        for (const row of rows) {
          const text = (locale === "te" ? row.text_te : row.text_en).trim();
          if (!text) continue;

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

          if (row.article_id) {
            seenArticleIds.add(row.article_id);
          }
          if (resolvedHref?.href) {
            seenHrefs.add(resolvedHref.href);
          }

          activeItems.push({
            id: row.id,
            text,
            href: resolvedHref?.href ?? null,
            isExternal: resolvedHref?.isExternal ?? false,
            thumbnailUrl,
            priority: row.priority,
          });
        }
      }

      if (activeItems.length >= MIN_TICKER_ITEMS) {
        return activeItems.slice(0, limit);
      }

      // Fill / fallback with latest published articles when breaking_news has fewer than 5 items
      const { data: articleRows, error: articleError } = await supabase
        .from("articles")
        .select(
          `
          id,
          slug,
          featured_image_url,
          is_breaking,
          is_lead,
          published_at,
          article_translations!inner (
            locale,
            slug,
            title
          )
        `
        )
        .eq("status", "published")
        .lte("published_at", nowIso)
        .eq("article_translations.locale", locale)
        .order("is_breaking", { ascending: false })
        .order("is_lead", { ascending: false })
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(limit);

      if (!articleError && articleRows) {
        const rows = articleRows as unknown as RawFallbackArticleRow[];
        for (const row of rows) {
          if (activeItems.length >= limit) break;
          if (seenArticleIds.has(row.id)) continue;

          const translation = row.article_translations?.find(
            (t) => t.locale === locale
          );
          const title = translation?.title?.trim();
          const targetSlug = translation?.slug || row.slug;
          if (!title || !targetSlug) continue;

          const href = `/${locale}/news/${targetSlug}`;
          if (seenHrefs.has(href)) continue;

          seenArticleIds.add(row.id);
          seenHrefs.add(href);

          activeItems.push({
            id: `article-${row.id}`,
            text: title,
            href,
            isExternal: false,
            thumbnailUrl: row.featured_image_url?.trim() || null,
            priority: row.is_breaking ? 2 : row.is_lead ? 1 : 0,
          });
        }
      }

      return activeItems.slice(0, limit);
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

export const getActiveBreakingNews = getBreakingTickerItems;
