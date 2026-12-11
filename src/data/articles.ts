import type { Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import type { MediaItem } from "@/types/database";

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
  avatar_url: string | null;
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
  youtubeVideoId: string | null;
  isBreaking: boolean;
  isFeatured: boolean;
  isLead: boolean;
  isSupporting: boolean;
  viewCount: number;
  publishedAt: string;
  category: ArticleCategoryInfo;
  district: ArticleDistrictInfo | null;
  author: ArticleAuthorInfo | null;
}

export const HOMEPAGE_CATEGORY_SLUGS = [
  "telangana",
  "politics",
  "crime",
  "education",
  "government-jobs",
  "agriculture",
  "business",
  "sports",
  "entertainment",
] as const;

export type HomepageCategorySlug = (typeof HOMEPAGE_CATEGORY_SLUGS)[number];

const CATEGORY_SLUG_ALIASES: Record<string, string[]> = {
  education: ["education", "education-jobs"],
  "government-jobs": ["government-jobs", "education-jobs"],
  entertainment: ["entertainment", "cinema"],
};

export interface HomepageData {
  leadStory: PublishedArticle | null;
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
  subtitle: string | null;
  summary: string | null;
  content: string;
  seo_title: string | null;
  seo_description: string | null;
}

interface RawArticleRow {
  id: string;
  slug: string;
  featured_image_url: string | null;
  youtube_video_id?: string | null;
  is_breaking: boolean;
  is_featured: boolean;
  is_lead: boolean;
  is_supporting?: boolean;
  view_count: number;
  published_at: string | null;
  created_at: string;
  category: ArticleCategoryInfo | ArticleCategoryInfo[] | null;
  district: ArticleDistrictInfo | ArticleDistrictInfo[] | null;
  author: ArticleAuthorInfo | ArticleAuthorInfo[] | null;
  article_translations: RawTranslationRow[] | null;
}

const ARTICLE_SELECT = `
  id,
  slug,
  featured_image_url,
  youtube_video_id,
  is_breaking,
  is_featured,
  is_lead,
  is_supporting,
  view_count,
  published_at,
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
    avatar_url
  ),
  article_translations!inner (
    locale,
    slug,
    title,
    subtitle,
    summary,
    content,
    seo_title,
    seo_description
  )
`;

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapRawArticle(
  row: RawArticleRow,
  locale: Locale
): PublishedArticle | null {
  const category = pickSingle(row.category);
  const translation = row.article_translations?.find(
    (t) => t.locale === locale
  );

  if (!category || !translation) {
    return null;
  }

  return {
    id: row.id,
    slug: translation.slug || row.slug,
    canonicalSlug: row.slug,
    locale,
    title: translation.title,
    subtitle: translation.subtitle,
    summary: translation.summary,
    content: translation.content,
    seoTitle: translation.seo_title,
    seoDescription: translation.seo_description,
    featuredImageUrl: row.featured_image_url,
    youtubeVideoId: row.youtube_video_id ?? null,
    isBreaking: row.is_breaking,
    isFeatured: row.is_featured,
    isLead: row.is_lead,
    isSupporting: row.is_supporting ?? false,
    viewCount: row.view_count,
    publishedAt: row.published_at ?? row.created_at,
    category,
    district: pickSingle(row.district),
    author: pickSingle(row.author),
  };
}

function createEmptyCategoryStories(): Record<
  HomepageCategorySlug,
  PublishedArticle[]
> {
  return {
    telangana: [],
    politics: [],
    crime: [],
    education: [],
    "government-jobs": [],
    agriculture: [],
    business: [],
    sports: [],
    entertainment: [],
  };
}

export async function getHomepageData(locale: Locale): Promise<HomepageData> {
  const emptyResult: HomepageData = {
    leadStory: null,
    supportingStories: [],
    latestStories: [],
    categoryStories: createEmptyCategoryStories(),
  };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("articles")
      .select(ARTICLE_SELECT)
      .eq("status", "published")
      .eq("article_translations.locale", locale)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(60);

    if (error || !data) {
      return emptyResult;
    }

    const mapped = (data as unknown as RawArticleRow[])
      .map((row) => mapRawArticle(row, locale))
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

    const excludeIds = new Set<string>([
      ...(leadStory ? [leadStory.id] : []),
      ...supportingStories.map((s) => s.id),
    ]);

    const latestStories = mapped
      .filter((item) => !excludeIds.has(item.id))
      .slice(0, 8);

    const categoryStories = createEmptyCategoryStories();

    for (const slugKey of HOMEPAGE_CATEGORY_SLUGS) {
      const acceptedSlugs = CATEGORY_SLUG_ALIASES[slugKey] ?? [slugKey];
      categoryStories[slugKey] = mapped
        .filter((item) => acceptedSlugs.includes(item.category.slug))
        .slice(0, 4);
    }

    return {
      leadStory,
      supportingStories,
      latestStories,
      categoryStories,
    };
  } catch {
    return emptyResult;
  }
}

function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[%_,()]/g, " ").trim();
}

export async function getPaginatedArticles({
  locale,
  page = 1,
  pageSize = 12,
  categorySlug,
  districtSlug,
  searchQuery,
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
    const supabase = await createClient();

    let categoryId: string | null = null;
    if (categorySlug) {
      const acceptedSlugs = CATEGORY_SLUG_ALIASES[categorySlug] ?? [
        categorySlug,
      ];
      const { data: catData } = await supabase
        .from("categories")
        .select("id")
        .in("slug", acceptedSlugs)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (!catData) {
        return emptyResult;
      }
      categoryId = catData.id;
    }

    let districtId: string | null = null;
    if (districtSlug) {
      const { data: distData } = await supabase
        .from("districts")
        .select("id")
        .eq("slug", districtSlug)
        .eq("is_active", true)
        .maybeSingle();

      if (!distData) {
        return emptyResult;
      }
      districtId = distData.id;
    }

    let query = supabase
      .from("articles")
      .select(ARTICLE_SELECT, { count: "exact" })
      .eq("status", "published")
      .eq("article_translations.locale", locale);

    if (categoryId) {
      query = query.eq("category_id", categoryId);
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

    const { data, count, error } = await query
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(from, to);

    if (error || !data) {
      return emptyResult;
    }

    const articles = (data as unknown as RawArticleRow[])
      .map((row) => mapRawArticle(row, locale))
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

export async function getArticleBySlug(
  locale: Locale,
  slug: string
): Promise<ArticleDetailResult | null> {
  const alternateLocale: Locale = locale === "te" ? "en" : "te";

  try {
    const supabase = await createClient();

    const { data: translationHit } = await supabase
      .from("article_translations")
      .select("article_id")
      .eq("locale", locale)
      .eq("slug", slug)
      .maybeSingle();

    let articleQuery = supabase
      .from("articles")
      .select(
        `
        id,
        slug,
        featured_image_url,
        youtube_video_id,
        is_breaking,
        is_featured,
        is_lead,
        view_count,
        published_at,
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
          avatar_url
        ),
        article_translations (
          locale,
          slug,
          title,
          subtitle,
          summary,
          content,
          seo_title,
          seo_description
        )
      `
      )
      .eq("status", "published");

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
    const article = mapRawArticle(raw, locale);

    if (!article) {
      return null;
    }

    const altTranslation = raw.article_translations?.find(
      (t) => t.locale === alternateLocale
    );
    const alternateSlug = altTranslation
      ? altTranslation.slug || raw.slug
      : null;

    // Fetch gallery images associated with this article
    const { data: mediaData } = await supabase
      .from("media")
      .select("*")
      .eq("article_id", article.id)
      .order("created_at", { ascending: true });

    const galleryMedia = ((mediaData as MediaItem[] | null) ?? []).filter(
      (item) => item.public_url !== article.featuredImageUrl
    );

    // Fetch related articles in the same category
    const { data: relatedData } = await supabase
      .from("articles")
      .select(ARTICLE_SELECT)
      .eq("status", "published")
      .eq("category_id", article.category.id)
      .eq("article_translations.locale", locale)
      .neq("id", article.id)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(4);

    const relatedArticles = (
      (relatedData as unknown as RawArticleRow[] | null) ?? []
    )
      .map((row) => mapRawArticle(row, locale))
      .filter((item): item is PublishedArticle => item !== null);

    // Fetch articles from the same district if assigned
    let districtArticles: PublishedArticle[] = [];
    if (article.district) {
      const { data: districtData } = await supabase
        .from("articles")
        .select(ARTICLE_SELECT)
        .eq("status", "published")
        .eq("district_id", article.district.id)
        .eq("article_translations.locale", locale)
        .neq("id", article.id)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(4);

      districtArticles = (
        (districtData as unknown as RawArticleRow[] | null) ?? []
      )
        .map((row) => mapRawArticle(row, locale))
        .filter((item): item is PublishedArticle => item !== null);
    }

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
}

export async function incrementArticleViews(articleId: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("increment_article_views", {
      p_article_id: articleId,
    });
  } catch {
    // Non-blocking view counter increment
  }
}
