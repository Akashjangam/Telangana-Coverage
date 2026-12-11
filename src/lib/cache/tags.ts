import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  articles: "articles",
  taxonomy: "taxonomy",
  mediaAds: "media-ads",
  siteSettings: "site-settings",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Immediately invalidate a public cache tag from Server Actions.
 */
export function invalidatePublicTag(tag: CacheTag): void {
  revalidateTag(tag, { expire: 0 });
}
