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
  sidebar_top: ["homepage_sidebar", "sidebar_top"],
  homepage_sidebar: ["homepage_sidebar", "sidebar_top"],
  sidebar_bottom: ["article_sidebar", "sidebar_bottom"],
  article_sidebar: ["article_sidebar", "sidebar_bottom"],
  in_article: ["article_in_content", "in_article"],
  article_in_content: ["article_in_content", "in_article"],
  footer_banner: ["footer", "footer_banner"],
  footer: ["footer", "footer_banner"],
};

const fetchBreakingNewsCached = unstable_cache(
  async (limit: number): Promise<BreakingNewsItem[]> => {
    try {
      const supabase = createPublicClient();
      const nowIso = new Date().toISOString();

      const { data, error } = await supabase
        .from("breaking_news")
        .select("*")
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
        .select("*")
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
        .select("*")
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
        .select("*")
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

export const getActiveLiveStream = cache(fetchActiveLiveStreamCached);

export const getActiveAdByPlacement = cache(async (placement: AdPlacement) =>
  fetchActiveAdByPlacementCached(placement)
);
