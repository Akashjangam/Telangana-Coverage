import { formatAdminError } from "@/lib/admin/error-utils";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AdPlacement,
  Advertisement,
  BreakingNewsItem,
  Category,
  LiveStream,
  Video,
} from "@/types/database";

const ADVERTISEMENT_SELECT_COLUMNS =
  "id, title, sponsor_name, placement, image_url, target_url, alt_text, is_active, starts_at, ends_at, impression_count, click_count, created_by, created_at, updated_at";

const VALID_AD_PLACEMENTS: ReadonlySet<string> = new Set<AdPlacement>([
  "header_banner",
  "homepage_hero_top",
  "homepage_sidebar",
  "homepage_in_feed",
  "article_sidebar",
  "article_in_content",
  "footer",
  "sidebar_top",
  "sidebar_bottom",
  "in_article",
  "footer_banner",
]);

async function getAdminMediaAdsClient() {
  if (isServiceRoleConfigured()) {
    try {
      return createAdminClient();
    } catch (err) {
      console.warn(
        "[admin/media-ads-queries] Service-role client unavailable, falling back to session client:",
        err
      );
    }
  }
  return await createClient();
}

function sanitizeIsoTimestamp(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function sanitizeAdvertisementRow(raw: Record<string, unknown>): Advertisement {
  const rawPlacement =
    typeof raw.placement === "string" ? raw.placement : "header_banner";
  const placement: AdPlacement = VALID_AD_PLACEMENTS.has(rawPlacement)
    ? (rawPlacement as AdPlacement)
    : "header_banner";

  const nowIso = new Date().toISOString();

  return {
    id: typeof raw.id === "string" ? raw.id : "",
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title
        : "Untitled Campaign",
    sponsor_name:
      typeof raw.sponsor_name === "string" ? raw.sponsor_name : "",
    placement,
    image_url: typeof raw.image_url === "string" ? raw.image_url.trim() : "",
    target_url: typeof raw.target_url === "string" ? raw.target_url.trim() : "",
    alt_text: typeof raw.alt_text === "string" ? raw.alt_text : null,
    is_active: Boolean(raw.is_active),
    starts_at: sanitizeIsoTimestamp(raw.starts_at),
    ends_at: sanitizeIsoTimestamp(raw.ends_at),
    impression_count:
      typeof raw.impression_count === "number" ? raw.impression_count : 0,
    click_count: typeof raw.click_count === "number" ? raw.click_count : 0,
    created_by: typeof raw.created_by === "string" ? raw.created_by : null,
    created_at: sanitizeIsoTimestamp(raw.created_at) ?? nowIso,
    updated_at: sanitizeIsoTimestamp(raw.updated_at) ?? nowIso,
  };
}

export async function getAdminVideosData(): Promise<{
  videos: Video[];
  categories: Category[];
}> {
  try {
    const supabase = await createClient();
    const [videosRes, categoriesRes] = await Promise.all([
      supabase
        .from("videos")
        .select("*")
        .order("display_order", { ascending: true })
        .order("published_at", { ascending: false }),
      supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true }),
    ]);

    if (videosRes.error || categoriesRes.error) {
      console.error("[admin/getAdminVideosData] Query error:", {
        videos: videosRes.error?.message,
        categories: categoriesRes.error?.message,
      });
    }

    return {
      videos: (videosRes.data as Video[] | null) ?? [],
      categories: (categoriesRes.data as Category[] | null) ?? [],
    };
  } catch (err) {
    console.error("[admin/getAdminVideosData] Unexpected error:", err);
    return { videos: [], categories: [] };
  }
}

export async function getAdminLiveStream(): Promise<LiveStream | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("live_streams")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) console.error("[admin/getAdminLiveStream] Query error:", error);
    return (data as LiveStream | null) ?? null;
  } catch (err) {
    console.error("[admin/getAdminLiveStream] Unexpected error:", err);
    return null;
  }
}

export async function getAdminBreakingNewsData(): Promise<{
  items: BreakingNewsItem[];
  publishedArticles: Array<{ id: string; slug: string; title: string }>;
}> {
  try {
    const supabase = await createClient();
    const [breakingRes, articlesRes] = await Promise.all([
      supabase
        .from("breaking_news")
        .select("*")
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("articles")
        .select("id, slug, article_translations ( locale, title )")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(40),
    ]);

    const publishedArticles = (
      (articlesRes.data as unknown as Array<{
        id: string;
        slug: string;
        article_translations: Array<{ locale: string; title: string }> | null;
      }> | null) ?? []
    ).map((a) => ({
      id: a.id,
      slug: a.slug,
      title:
        a.article_translations?.find((t) => t.locale === "te")?.title ||
        a.article_translations?.find((t) => t.locale === "en")?.title ||
        a.slug,
    }));

    return {
      items: (breakingRes.data as BreakingNewsItem[] | null) ?? [],
      publishedArticles,
    };
  } catch {
    return { items: [], publishedArticles: [] };
  }
}

export interface AdminAdvertisementsResult {
  ads: Advertisement[];
  errorMessage: string | null;
}

export async function getAdminAdvertisements(): Promise<AdminAdvertisementsResult> {
  try {
    const supabase = await getAdminMediaAdsClient();
    const { data, error } = await supabase
      .from("advertisements")
      .select(ADVERTISEMENT_SELECT_COLUMNS)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[admin/getAdminAdvertisements] Query error:", error);
      return {
        ads: [],
        errorMessage: formatAdminError(
          error,
          "Unable to load advertisement campaigns from the database."
        ),
      };
    }

    const rows = Array.isArray(data)
      ? data.map((row) =>
          sanitizeAdvertisementRow(row as unknown as Record<string, unknown>)
        )
      : [];

    return {
      ads: rows,
      errorMessage: null,
    };
  } catch (err) {
    console.error("[admin/getAdminAdvertisements] Unexpected error:", err);
    return {
      ads: [],
      errorMessage: formatAdminError(
        err,
        "Unexpected error loading advertisement campaigns."
      ),
    };
  }
}
