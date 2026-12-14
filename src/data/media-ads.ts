import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { createPublicClient } from "@/lib/supabase/public";
import type {
  AdPlacement,
  Advertisement,
  BreakingNewsItem,
  LiveStream,
  Video,
} from "@/types/database";

const PLACEMENT_ALIASES: Partial<Record<AdPlacement, AdPlacement[]>> = {
  homepage_hero_top: ["header_banner"],
  sidebar_top: ["homepage_sidebar", "sidebar_top"],
  homepage_sidebar: ["homepage_sidebar", "sidebar_top"],
  sidebar_bottom: ["article_sidebar", "sidebar_bottom"],
  article_sidebar: ["article_sidebar", "sidebar_bottom"],
  in_article: ["article_in_content", "in_article"],
  article_in_content: ["article_in_content", "in_article"],
  footer_banner: ["footer", "footer_banner"],
  footer: ["footer", "footer_banner"],
};

const BREAKING_NEWS_SELECT =
  "id, text_en, text_te, article_id, link_url, priority, is_active, starts_at, expires_at, created_by, created_at, updated_at";
const VIDEO_SELECT =
  "id, title_en, title_te, description_en, description_te, youtube_url, youtube_video_id, thumbnail_url, category_id, district_id, is_featured, is_published, display_order, published_at, created_by, created_at, updated_at";
const LIVE_STREAM_SELECT =
  "id, title_en, title_te, youtube_url, youtube_video_id, is_live, started_at, ended_at, updated_by, created_at, updated_at";
const AD_SELECT =
  "id, title, placement, sponsor_name, image_url, target_url, alt_text, is_active, starts_at, ends_at, created_at, updated_at";

const fetchBreakingNewsCached = unstable_cache(
  async (limit: number): Promise<BreakingNewsItem[]> => {
    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();

      const { data, error } = await supabase
        .from("breaking_news")
        .select(BREAKING_NEWS_SELECT)
        .eq("is_active", true)
        .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error || !data) {
        return [];
      }

      return data as BreakingNewsItem[];
    } catch {
      return [];
    }
  },
  ["public-breaking-news"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds] }
);

const fetchPublishedVideosCached = unstable_cache(
  async (limit: number): Promise<Video[]> => {
    try {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from("videos")
        .select(VIDEO_SELECT)
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(limit);

      if (error || !data) {
        return [];
      }

      return data as Video[];
    } catch {
      return [];
    }
  },
  ["public-published-videos"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds] }
);

const fetchActiveLiveStreamCached = unstable_cache(
  async (): Promise<LiveStream | null> => {
    try {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from("live_streams")
        .select(LIVE_STREAM_SELECT)
        .eq("is_live", true)
        .order("started_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return data as LiveStream;
    } catch {
      return null;
    }
  },
  ["public-active-live-stream"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds] }
);

const fetchActiveAdByPlacementCached = unstable_cache(
  async (placement: AdPlacement): Promise<Advertisement | null> => {
    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();
      const placements = PLACEMENT_ALIASES[placement] ?? [placement];

      const { data, error } = await supabase
        .from("advertisements")
        .select(AD_SELECT)
        .in("placement", placements)
        .eq("is_active", true)
        .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
        .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return data as Advertisement;
    } catch {
      return null;
    }
  },
  ["public-active-ad"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds] }
);

export const getActiveBreakingNews = cache(async (limit = 10) =>
  fetchBreakingNewsCached(limit)
);

export const getPublishedVideos = cache(async (limit = 12) =>
  fetchPublishedVideosCached(limit)
);

export interface PaginatedVideosResult {
  videos: Video[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const fetchPaginatedVideosCached = unstable_cache(
  async (page: number, pageSize: number): Promise<PaginatedVideosResult> => {
    const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
    const safePageSize =
      Number.isFinite(pageSize) && pageSize >= 1 && pageSize <= 48
        ? Math.floor(pageSize)
        : 12;

    const emptyResult: PaginatedVideosResult = {
      videos: [],
      totalCount: 0,
      page: safePage,
      pageSize: safePageSize,
      totalPages: 1,
    };

    try {
      const supabase = createPublicClient();
      const from = (safePage - 1) * safePageSize;
      const to = from + safePageSize - 1;

      const { data, count, error } = await supabase
        .from("videos")
        .select(VIDEO_SELECT, { count: "exact" })
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("published_at", { ascending: false })
        .range(from, to);

      if (error || !data) {
        return emptyResult;
      }

      const videos = data as Video[];
      const totalCount = count ?? videos.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));

      return {
        videos,
        totalCount,
        page: safePage,
        pageSize: safePageSize,
        totalPages,
      };
    } catch {
      return emptyResult;
    }
  },
  ["public-paginated-videos"],
  { revalidate: 60, tags: [CACHE_TAGS.mediaAds] }
);

export const getPaginatedVideos = cache(
  async ({
    page = 1,
    pageSize = 12,
  }: {
    page?: number;
    pageSize?: number;
  } = {}): Promise<PaginatedVideosResult> =>
    fetchPaginatedVideosCached(page, pageSize)
);

export const getActiveLiveStream = cache(fetchActiveLiveStreamCached);

export const getActiveAdByPlacement = cache(async (placement: AdPlacement) =>
  fetchActiveAdByPlacementCached(placement)
);
