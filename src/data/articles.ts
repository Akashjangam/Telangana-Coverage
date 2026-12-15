import { unstable_cache } from "next/cache";
import { cache } from "react";
import {
  getActiveCategories,
  getActiveDistricts,
  getMatchingCategoryIds,
  resolveCategorySlugAlias,
} from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { isFallbackLogoUrl } from "@/lib/utils/media";
import type { MediaItem, UserRole } from "@/types/database";

export interface ArticleCategoryInfo {
  id: string;
  slug: string;
  name_en: string;
  name_te: string;
}

export interface ArticleDistrictInfo {
  id: string;
  slug: string;
  name_en: string;
  name_te: string;
}

export interface ArticleAuthorInfo {
  id: string;
  full_name: string;
  full_name_te: string | null;
  designation?: string | null;
  avatar_url: string | null;
  role?: UserRole | null;
  bio?: string | null;
  assigned_district?: ArticleDistrictInfo | null;
}

export interface PublishedArticle {
  id: string;
  slug: string;
  canonicalSlug: string;
  locale: Locale;
  title: string;
  subtitle: string | null;
  summary: string | null;
  content: string;
  seoTitle: string | null;
  seoDescription: string | null;
  featuredImageUrl: string | null;
  isFallbackImage?: boolean;
  youtubeVideoId: string | null;
  isBreaking: boolean;
  isFeatured: boolean;
  isLead: boolean;
  isSupporting: boolean;
  viewCount: number;
  publishedAt: string;
  updatedAt: string;
  category: ArticleCategoryInfo;
  district: ArticleDistrictInfo | null;
  author: ArticleAuthorInfo | null;
}

export const HOMEPAGE_CATEGORY_SLUGS = [
  "telangana",
  "local-news",
  "politics",
  "crime",
  "education",
  "jobs",
  "agriculture",
  "business",
  "sports",
  "entertainment",
  "technology",
] as const;

export type HomepageCategorySlug = (typeof HOMEPAGE_CATEGORY_SLUGS)[number];

export interface HomepageData {
  leadStory: PublishedArticle | null;
  heroSlides: PublishedArticle[];
  supportingStories: PublishedArticle[];
  latestStories: PublishedArticle[];
  categoryStories: Record<HomepageCategorySlug, PublishedArticle[]>;
}

export interface PaginatedArticlesParams {
  locale: Locale;
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  districtSlug?: string;
  searchQuery?: string;
  sort?: "latest" | "most_viewed";
}

export interface PaginatedArticlesResult {
  articles: PublishedArticle[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ArticleDetailResult {
  article: PublishedArticle;
  alternateLocale: Locale;
  alternateSlug: string | null;
  galleryMedia: MediaItem[];
  relatedArticles: PublishedArticle[];
  districtArticles: PublishedArticle[];
}

interface RawTranslationRow {
  locale: string;
  slug: string | null;
  title: string;
  subtitle?: string | null;
  summary: string | null;
  content?: string;
  seo_title?: string | null;
  seo_description?: string | null;
  updated_at?: string | null;
}

interface RawArticleRow {
  id: string;
  slug: string;
  author_id?: string | null;
  featured_image_url: string | null;
  youtube_video_id?: string | null;
  is_breaking: boolean;
  is_featured: boolean;
  is_lead: boolean;
  is_supporting?: boolean;
  view_count: number;
  published_at: string | null;
  updated_at?: string | null;
  created_at: string;
  category: ArticleCategoryInfo | ArticleCategoryInfo[] | null;
  district: ArticleDistrictInfo | ArticleDistrictInfo[] | null;
  author: ArticleAuthorInfo | ArticleAuthorInfo[] | null;
  article_translations: RawTranslationRow[] | null;
}

interface RawPublicAuthorRow {
  id: string;
  full_name: string;
  full_name_te: string | null;
  designation?: string | null;
  avatar_url: string | null;
  role: UserRole | null;
  bio: string | null;
  assigned_district_id: string | null;
}

const ARTICLE_SELECT = `
  id,
  slug,
  author_id,
  featured_image_url,
  youtube_video_id,
  is_breaking,
  is_featured,
  is_lead,
  is_supporting,
  view_count,
  published_at,
  updated_at,
  created_at,
  category:categories!articles_category_id_fkey (
    id,
    slug,
    name_en,
    name_te
  ),
  district:districts!articles_district_id_fkey (
    id,
    slug,
    name_en,
    name_te
  ),
  author:profiles!articles_author_id_fkey (
    id,
    full_name,
    full_name_te,
    avatar_url,
    role
  ),
  article_translations!inner (
    locale,
    slug,
    title,
    summary,
    updated_at
  )
`;

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

async function fetchPublicAuthorsMap(
  rows: RawArticleRow[]
): Promise<Map<string, ArticleAuthorInfo>> {
  const map = new Map<string, ArticleAuthorInfo>();
  const authorIds = Array.from(
    new Set(
      rows
        .map((r) => r.author_id?.trim() || pickSingle(r.author)?.id || "")
        .filter((id) => id.length > 0)
    )
  );

  if (authorIds.length === 0) {
    return map;
  }

  let rawProfiles: RawPublicAuthorRow[] = [];

  try {
    if (isServiceRoleConfigured()) {
      const adminClient = createAdminClient();
      const { data, error } = await adminClient
        .from("profiles")
        .select(
          "id, full_name, full_name_te, designation, avatar_url, role, bio, assigned_district_id"
        )
        .in("id", authorIds);
      if (!error && data) {
        rawProfiles = data as RawPublicAuthorRow[];
      } else if (error) {
        // Fallback when profiles.designation migration has not run yet
        const { data: fallbackData } = await adminClient
          .from("profiles")
          .select(
            "id, full_name, full_name_te, avatar_url, role, bio, assigned_district_id"
          )
          .in("id", authorIds);
        if (fallbackData) {
          rawProfiles = fallbackData as RawPublicAuthorRow[];
        }
      }
    } else {
      const publicClient = createPublicClient();
      const { data, error } = await publicClient.rpc(
        "get_public_author_bylines",
        { p_author_ids: authorIds }
      );
      if (!error && data) {
        rawProfiles = data as RawPublicAuthorRow[];
      }
    }
  } catch {
    // Non-blocking fallback to row.author
  }

  if (rawProfiles.length === 0) {
    return map;
  }

  const districts = await getActiveDistricts();
  const districtById = new Map<string, ArticleDistrictInfo>(
    districts.map((d) => [
      d.id,
      { id: d.id, slug: d.slug, name_en: d.name_en, name_te: d.name_te },
    ])
  );

  for (const p of rawProfiles) {
    map.set(p.id, {
      id: p.id,
      full_name: p.full_name,
      full_name_te: p.full_name_te,
      designation: p.designation ?? null,
      avatar_url: p.avatar_url,
      role: p.role,
      bio: p.bio,
      assigned_district: p.assigned_district_id
        ? (districtById.get(p.assigned_district_id) ?? null)
        : null,
    });
  }

  return map;
}

function mapRawArticle(
  row: RawArticleRow,
  locale: Locale,
  authorsMap?: Map<string, ArticleAuthorInfo>
): PublishedArticle | null {
  const category = pickSingle(row.category);
  const translation = row.article_translations?.find(
    (t) => t.locale === locale
  );

  if (!category || !translation) {
    return null;
  }

  const rawFeaturedImage = row.featured_image_url?.trim() || null;
  const resolvedAuthorId = row.author_id?.trim() || pickSingle(row.author)?.id;
  const author =
    (resolvedAuthorId && authorsMap?.get(resolvedAuthorId)) ||
    pickSingle(row.author);

  return {
    id: row.id,
    slug: translation.slug || row.slug,
    canonicalSlug: row.slug,
    locale,
    title: translation.title,
    subtitle: translation.subtitle ?? null,
    summary: translation.summary,
    content: translation.content ?? "",
    seoTitle: translation.seo_title ?? null,
    seoDescription: translation.seo_description ?? null,
    featuredImageUrl: rawFeaturedImage,
    isFallbackImage: !rawFeaturedImage || isFallbackLogoUrl(rawFeaturedImage),
    youtubeVideoId: row.youtube_video_id ?? null,
    isBreaking: row.is_breaking,
    isFeatured: row.is_featured,
    isLead: row.is_lead,
    isSupporting: row.is_supporting ?? false,
    viewCount: row.view_count,
    publishedAt: row.published_at ?? row.created_at,
    updatedAt:
      translation.updated_at ||
      row.updated_at ||
      row.published_at ||
      row.created_at,
    category,
    district: pickSingle(row.district),
    author,
  };
}

function createEmptyCategoryStories(): Record<
  HomepageCategorySlug,
  PublishedArticle[]
> {
  return {
    telangana: [],
    "local-news": [],
    politics: [],
    crime: [],
    education: [],
    jobs: [],
    agriculture: [],
    business: [],
    sports: [],
    entertainment: [],
    technology: [],
  };
}

const fetchHomepageDataCached = unstable_cache(
  async (locale: Locale): Promise<HomepageData> => {
    const emptyResult: HomepageData = {
      leadStory: null,
      heroSlides: [],
      supportingStories: [],
      latestStories: [],
      categoryStories: createEmptyCategoryStories(),
    };

    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("articles")
        .select(ARTICLE_SELECT)
        .eq("status", "published")
        .lte("published_at", nowIso)
        .eq("article_translations.locale", locale)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(60);

      if (error || !data) {
        return emptyResult;
      }

      const rawRows = data as unknown as RawArticleRow[];
      const authorsMap = await fetchPublicAuthorsMap(rawRows);
      const mapped = rawRows
        .map((row) => mapRawArticle(row, locale, authorsMap))
        .filter((item): item is PublishedArticle => item !== null);

      if (mapped.length === 0) {
        return emptyResult;
      }

      const leadStory =
        mapped.find((item) => item.isLead) ??
        mapped.find((item) => item.isFeatured) ??
        mapped[0] ??
        null;

      const flaggedSupporting = mapped
        .filter((item) => item.id !== leadStory?.id && item.isSupporting)
        .slice(0, 2);

      const supportingStories =
        flaggedSupporting.length >= 2
          ? flaggedSupporting
          : [
              ...flaggedSupporting,
              ...mapped.filter(
                (item) =>
                  item.id !== leadStory?.id &&
                  !flaggedSupporting.some((s) => s.id === item.id)
              ),
            ].slice(0, 2);

      const heroCandidates: PublishedArticle[] = [];
      const seenHeroIds = new Set<string>();
      const appendHeroCandidate = (item: PublishedArticle | null) => {
        if (!item || seenHeroIds.has(item.id) || heroCandidates.length >= 5) {
          return;
        }
        seenHeroIds.add(item.id);
        heroCandidates.push(item);
      };

      appendHeroCandidate(leadStory);
      for (const item of mapped) {
        if (item.isFeatured || item.isLead || item.isSupporting) {
          appendHeroCandidate(item);
        }
      }
      for (const item of mapped) {
        appendHeroCandidate(item);
      }

      const excludeIds = new Set<string>([
        ...(leadStory ? [leadStory.id] : []),
        ...supportingStories.map((s) => s.id),
      ]);

      const filteredLatest = mapped.filter((item) => !excludeIds.has(item.id));
      const latestStories = (
        filteredLatest.length > 0 ? filteredLatest : mapped
      ).slice(0, 12);

      const categoryStories = createEmptyCategoryStories();

      for (const slugKey of HOMEPAGE_CATEGORY_SLUGS) {
        categoryStories[slugKey] = mapped
          .filter(
            (item) => resolveCategorySlugAlias(item.category.slug) === slugKey
          )
          .slice(0, 4);
      }

      return {
        leadStory,
        heroSlides: heroCandidates,
        supportingStories,
        latestStories,
        categoryStories,
      };
    } catch {
      return emptyResult;
    }
  },
  ["public-homepage-data"],
  { revalidate: 60, tags: [CACHE_TAGS.articles] }
);

export const getHomepageData = cache(async (locale: Locale) =>
  fetchHomepageDataCached(locale)
);

const fetchTrendingArticlesCached = unstable_cache(
  async (locale: Locale, limit: number): Promise<PublishedArticle[]> => {
    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();

      const { data, error } = await supabase
        .from("articles")
        .select(ARTICLE_SELECT)
        .eq("status", "published")
        .lte("published_at", nowIso)
        .eq("article_translations.locale", locale)
        .order("view_count", { ascending: false })
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(limit);

      if (error || !data) {
        return [];
      }

      const rawRows = data as unknown as RawArticleRow[];
      const authorsMap = await fetchPublicAuthorsMap(rawRows);
      return rawRows
        .map((row) => mapRawArticle(row, locale, authorsMap))
        .filter((item): item is PublishedArticle => item !== null);
    } catch {
      return [];
    }
  },
  ["public-trending-articles"],
  { revalidate: 60, tags: [CACHE_TAGS.articles] }
);

export const getTrendingArticles = cache(
  async (locale: Locale, limit = 5): Promise<PublishedArticle[]> =>
    fetchTrendingArticlesCached(locale, limit)
);

function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[%_,()]/g, " ").trim();
}

async function queryPaginatedArticles({
  locale,
  page = 1,
  pageSize = 12,
  categorySlug,
  districtSlug,
  searchQuery,
  sort = "latest",
}: PaginatedArticlesParams): Promise<PaginatedArticlesResult> {
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1 && pageSize <= 50
      ? Math.floor(pageSize)
      : 12;

  const emptyResult: PaginatedArticlesResult = {
    articles: [],
    totalCount: 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: 1,
  };

  try {
    const supabase = createPublicClient();

    // Resolve category & district concurrently from cached taxonomy
    const [categories, districts] = await Promise.all([
      categorySlug ? getActiveCategories() : Promise.resolve([]),
      districtSlug ? getActiveDistricts() : Promise.resolve([]),
    ]);

    let categoryIds: string[] = [];
    if (categorySlug) {
      categoryIds = getMatchingCategoryIds(categories, categorySlug);
      if (categoryIds.length === 0) {
        return emptyResult;
      }
    }

    let districtId: string | null = null;
    if (districtSlug) {
      const match = districts.find((d) => d.slug === districtSlug);
      if (!match) {
        return emptyResult;
      }
      districtId = match.id;
    }

    const nowIso = new Date().toISOString();
    let query = supabase
      .from("articles")
      .select(ARTICLE_SELECT, { count: "exact" })
      .eq("status", "published")
      .lte("published_at", nowIso)
      .eq("article_translations.locale", locale);

    if (categoryIds.length === 1) {
      query = query.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
      query = query.in("category_id", categoryIds);
    }

    if (districtId) {
      query = query.eq("district_id", districtId);
    }

    const sanitizedSearch = searchQuery
      ? sanitizePostgrestSearch(searchQuery)
      : "";

    if (sanitizedSearch) {
      query = query.or(
        `title.ilike.%${sanitizedSearch}%,summary.ilike.%${sanitizedSearch}%,content.ilike.%${sanitizedSearch}%`,
        { referencedTable: "article_translations" }
      );
    }

    const from = (safePage - 1) * safePageSize;
    const to = from + safePageSize - 1;

    const orderedQuery =
      sort === "most_viewed"
        ? query
            .order("view_count", { ascending: false })
            .order("published_at", { ascending: false, nullsFirst: false })
        : query.order("published_at", { ascending: false, nullsFirst: false });

    const { data, count, error } = await orderedQuery.range(from, to);

    if (error || !data) {
      return emptyResult;
    }

    const rawRows = data as unknown as RawArticleRow[];
    const authorsMap = await fetchPublicAuthorsMap(rawRows);
    const articles = rawRows
      .map((row) => mapRawArticle(row, locale, authorsMap))
      .filter((item): item is PublishedArticle => item !== null);

    const totalCount = count ?? articles.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));

    return {
      articles,
      totalCount,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    };
  } catch {
    return emptyResult;
  }
}

const fetchPaginatedBrowseCached = unstable_cache(
  async (
    locale: Locale,
    page: number,
    pageSize: number,
    categorySlug: string,
    districtSlug: string,
    sort: "latest" | "most_viewed"
  ) =>
    queryPaginatedArticles({
      locale,
      page,
      pageSize,
      categorySlug: categorySlug || undefined,
      districtSlug: districtSlug || undefined,
      sort,
    }),
  ["public-paginated-articles"],
  { revalidate: 60, tags: [CACHE_TAGS.articles] }
);

export async function getPaginatedArticles(
  params: PaginatedArticlesParams
): Promise<PaginatedArticlesResult> {
  if (params.searchQuery?.trim()) {
    return queryPaginatedArticles(params);
  }

  return fetchPaginatedBrowseCached(
    params.locale,
    params.page ?? 1,
    params.pageSize ?? 12,
    params.categorySlug ?? "",
    params.districtSlug ?? "",
    params.sort ?? "latest"
  );
}

const fetchArticleBySlugCached = unstable_cache(
  async (locale: Locale, slug: string): Promise<ArticleDetailResult | null> => {
    const alternateLocale: Locale = locale === "te" ? "en" : "te";

    try {
      const supabase = createPublicClient();

      const { data: primaryTranslationHit } = await supabase
        .from("article_translations")
        .select("article_id")
        .eq("locale", locale)
        .eq("slug", slug)
        .maybeSingle();

      // Fallback: resolve legacy -en slugs redirected from /en/news/* -> /te/news/*
      const translationHit = primaryTranslationHit?.article_id
        ? primaryTranslationHit
        : (
            await supabase
              .from("article_translations")
              .select("article_id")
              .eq("slug", slug)
              .limit(1)
              .maybeSingle()
          ).data;

      const nowIso = new Date().toISOString();
      let articleQuery = supabase
        .from("articles")
        .select(
          `
          id,
          slug,
          author_id,
          featured_image_url,
          youtube_video_id,
          is_breaking,
          is_featured,
          is_lead,
          is_supporting,
          view_count,
          published_at,
          updated_at,
          created_at,
          category:categories!articles_category_id_fkey (
            id,
            slug,
            name_en,
            name_te
          ),
          district:districts!articles_district_id_fkey (
            id,
            slug,
            name_en,
            name_te
          ),
          author:profiles!articles_author_id_fkey (
            id,
            full_name,
            full_name_te,
            avatar_url,
            role,
            bio
          ),
          article_translations (
            locale,
            slug,
            title,
            subtitle,
            summary,
            content,
            seo_title,
            seo_description,
            updated_at
          )
        `
        )
        .eq("status", "published")
        .lte("published_at", nowIso);

      if (translationHit?.article_id) {
        articleQuery = articleQuery.eq("id", translationHit.article_id);
      } else {
        articleQuery = articleQuery.eq("slug", slug);
      }

      const { data, error } = await articleQuery.maybeSingle();

      if (error || !data) {
        return null;
      }

      const raw = data as unknown as RawArticleRow;
      const categoryObj = pickSingle(raw.category);
      const primaryTrans = raw.article_translations?.find(
        (t) => t.locale === locale
      );
      if (!categoryObj || !primaryTrans) {
        return null;
      }

      const districtObj = pickSingle(raw.district);
      const altTranslation = raw.article_translations?.find(
        (t) => t.locale === alternateLocale
      );
      const alternateSlug = altTranslation
        ? altTranslation.slug || raw.slug
        : null;

      // Parallelize primary author lookup, gallery media, related category stories, and same-district stories
      const [singleAuthorsMap, mediaRes, relatedRes, districtRes] =
        await Promise.all([
          fetchPublicAuthorsMap([raw]),
          supabase
            .from("media")
            .select(
              "id, article_id, uploader_id, file_name, storage_path, public_url, mime_type, size_bytes, width, height, alt_text_en, alt_text_te, caption_en, caption_te, created_at"
            )
            .eq("article_id", raw.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("articles")
            .select(ARTICLE_SELECT)
            .eq("status", "published")
            .lte("published_at", nowIso)
            .eq("category_id", categoryObj.id)
            .eq("article_translations.locale", locale)
            .neq("id", raw.id)
            .order("published_at", { ascending: false, nullsFirst: false })
            .limit(4),
          districtObj
            ? supabase
                .from("articles")
                .select(ARTICLE_SELECT)
                .eq("status", "published")
                .lte("published_at", nowIso)
                .eq("district_id", districtObj.id)
                .eq("article_translations.locale", locale)
                .neq("id", raw.id)
                .order("published_at", { ascending: false, nullsFirst: false })
                .limit(4)
            : Promise.resolve({ data: null }),
        ]);

      const article = mapRawArticle(raw, locale, singleAuthorsMap);
      if (!article) {
        return null;
      }

      const galleryMedia = ((mediaRes.data as MediaItem[] | null) ?? []).filter(
        (item) => item.public_url !== article.featuredImageUrl
      );

      const relatedRaw =
        (relatedRes.data as unknown as RawArticleRow[] | null) ?? [];
      const districtRaw =
        (districtRes.data as unknown as RawArticleRow[] | null) ?? [];
      const secondaryAuthorsMap = await fetchPublicAuthorsMap([
        ...relatedRaw,
        ...districtRaw,
      ]);

      const relatedArticles = relatedRaw
        .map((row) => mapRawArticle(row, locale, secondaryAuthorsMap))
        .filter((item): item is PublishedArticle => item !== null);

      const districtArticles = districtRaw
        .map((row) => mapRawArticle(row, locale, secondaryAuthorsMap))
        .filter((item): item is PublishedArticle => item !== null);

      return {
        article,
        alternateLocale,
        alternateSlug,
        galleryMedia,
        relatedArticles,
        districtArticles,
      };
    } catch {
      return null;
    }
  },
  ["public-article-detail"],
  { revalidate: 60, tags: [CACHE_TAGS.articles] }
);

export const getArticleBySlug = cache(async (locale: Locale, slug: string) =>
  fetchArticleBySlugCached(locale, slug)
);

export interface RecordUniqueArticleViewInput {
  articleId: string;
  viewerIpHash: string;
  city?: string | null;
  region?: string | null;
  country?: string | null;
}

export interface UniqueArticleViewResult {
  ok: boolean;
  views: number | null;
  counted: boolean;
}

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42883" ||
    code === "PGRST202" ||
    msg.includes("record_unique_article_view")
  );
}

/**
 * Record an IP-deduplicated article view via Supabase RPC, safely falling back
 * to increment_article_views if the IP analytics migration is not yet applied.
 */
export async function recordUniqueArticleView({
  articleId,
  viewerIpHash,
  city = null,
  region = null,
  country = null,
}: RecordUniqueArticleViewInput): Promise<UniqueArticleViewResult> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : createPublicClient();

    const { data, error } = await supabase.rpc("record_unique_article_view", {
      p_article_id: articleId,
      p_viewer_ip_hash: viewerIpHash,
      p_city: city,
      p_region: region,
      p_country: country,
    });

    if (error) {
      if (isMissingRpcError(error)) {
        const { error: fallbackError } = await supabase.rpc(
          "increment_article_views",
          {
            p_article_id: articleId,
          }
        );
        return {
          ok: !fallbackError,
          views: null,
          counted: !fallbackError,
        };
      }
      console.error("[articles/recordUniqueArticleView] RPC error:", error);
      return { ok: false, views: null, counted: false };
    }

    const row = Array.isArray(data)
      ? (data[0] as { views?: unknown; counted?: unknown } | undefined)
      : (data as { views?: unknown; counted?: unknown } | null);

    return {
      ok: true,
      views: typeof row?.views === "number" ? row.views : null,
      counted: Boolean(row?.counted),
    };
  } catch (err) {
    console.error("[articles/recordUniqueArticleView] Unexpected error:", err);
    return { ok: false, views: null, counted: false };
  }
}

export async function incrementArticleViews(articleId: string): Promise<boolean> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : createPublicClient();
    const { error } = await supabase.rpc("increment_article_views", {
      p_article_id: articleId,
    });
    return !error;
  } catch {
    return false;
  }
}
