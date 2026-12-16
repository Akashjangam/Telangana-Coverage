import type { SupabaseClient } from "@supabase/supabase-js";
import {
  deleteCloudinaryAsset,
  formatUploadError,
  isCloudinarySignedConfigured,
} from "@/lib/cloudinary/server";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";

export interface MediaAssetRecord {
  id: string;
  file_name?: string | null;
  storage_path: string;
  public_url: string;
  mime_type?: string | null;
  article_id?: string | null;
}

export function isCloudinaryMediaRecord(
  media: Pick<MediaAssetRecord, "public_url" | "storage_path">
): boolean {
  return (
    media.public_url.includes("res.cloudinary.com") ||
    media.storage_path.startsWith("telangana-coverage/")
  );
}

/**
 * Find any active database references to a media asset across articles,
 * advertisements, site settings, and staff profiles.
 */
export async function findMediaReferenceReasons(
  db: SupabaseClient,
  media: MediaAssetRecord,
  options?: { excludeArticleId?: string }
): Promise<string[]> {
  const reasons = new Set<string>();
  const excludeArticleId = options?.excludeArticleId;

  if (media.article_id && media.article_id !== excludeArticleId) {
    const { data: linkedArticle } = await db
      .from("articles")
      .select("id")
      .eq("id", media.article_id)
      .limit(1)
      .maybeSingle();
    if (linkedArticle) {
      reasons.add("an article gallery");
    }
  }

  let featuredByIdQuery = db
    .from("articles")
    .select("id")
    .eq("featured_media_id", media.id);
  if (excludeArticleId) {
    featuredByIdQuery = featuredByIdQuery.neq("id", excludeArticleId);
  }
  const { data: featuredById } = await featuredByIdQuery.limit(1).maybeSingle();
  if (featuredById) {
    reasons.add("an article featured image");
  }

  const publicUrl = media.public_url.trim();
  if (publicUrl) {
    let featuredByUrlQuery = db
      .from("articles")
      .select("id")
      .eq("featured_image_url", publicUrl);
    if (excludeArticleId) {
      featuredByUrlQuery = featuredByUrlQuery.neq("id", excludeArticleId);
    }
    const { data: featuredByUrl } = await featuredByUrlQuery
      .limit(1)
      .maybeSingle();
    if (featuredByUrl) {
      reasons.add("an article featured image");
    }

    const { data: adMatch } = await db
      .from("advertisements")
      .select("id")
      .eq("image_url", publicUrl)
      .limit(1)
      .maybeSingle();
    if (adMatch) {
      reasons.add("an advertisement banner");
    }

    const { data: settingsMatch } = await db
      .from("site_settings")
      .select("id")
      .eq("logo_url", publicUrl)
      .limit(1)
      .maybeSingle();
    if (settingsMatch) {
      reasons.add("the site logo setting");
    }

    const { data: profileMatch } = await db
      .from("profiles")
      .select("id")
      .eq("avatar_url", publicUrl)
      .limit(1)
      .maybeSingle();
    if (profileMatch) {
      reasons.add("a staff profile avatar");
    }
  }

  return Array.from(reasons);
}

/**
 * Destroy the remote binary asset from Cloudinary or Supabase Storage.
 * Returns a warning string if remote cleanup encountered a non-fatal issue.
 */
export async function destroyRemoteMediaAsset(
  db: SupabaseClient,
  media: MediaAssetRecord
): Promise<{ provider: "cloudinary" | "supabase_storage"; warning: string }> {
  const storagePath = media.storage_path;
  const publicUrl = media.public_url;
  const mimeType = String(media.mime_type ?? "");
  const isCloudinaryVideo =
    publicUrl.includes("/video/upload/") || mimeType.startsWith("video/");
  const isCloudinaryAsset = isCloudinaryMediaRecord(media);

  if (isCloudinaryAsset) {
    if (isCloudinarySignedConfigured()) {
      try {
        await deleteCloudinaryAsset(
          storagePath,
          isCloudinaryVideo ? "video" : "image"
        );
      } catch (cloudErr) {
        const reason = formatUploadError(cloudErr);
        console.error("[media-cleanup] Cloudinary destroy warning:", reason);
        return {
          provider: "cloudinary",
          warning: ` (Cloudinary cleanup note: ${reason})`,
        };
      }
    }
    return { provider: "cloudinary", warning: "" };
  }

  const bucket =
    publicUrl.includes("/ad-banners/") || storagePath.startsWith("ad-banners/")
      ? "ad-banners"
      : "news-media";
  const cleanStoragePath = storagePath.replace(
    /^(news-media|ad-banners)\//,
    ""
  );
  const storageClient = isServiceRoleConfigured() ? createAdminClient() : db;
  const { error: removeError } = await storageClient.storage
    .from(bucket)
    .remove([cleanStoragePath]);

  if (removeError) {
    console.error("[media-cleanup] Storage remove warning:", {
      bucket,
      cleanStoragePath,
      error: removeError,
    });
    return {
      provider: "supabase_storage",
      warning: ` (Storage cleanup note: ${removeError.message})`,
    };
  }

  return { provider: "supabase_storage", warning: "" };
}

/**
 * Collect all media rows associated with an article before deletion, then
 * delete any of those rows that are no longer referenced after the article is gone.
 */
export async function collectArticleCandidateMedia(
  db: SupabaseClient,
  articleId: string,
  featuredMediaId: string | null | undefined,
  featuredImageUrl: string | null | undefined
): Promise<MediaAssetRecord[]> {
  const byId = new Map<string, MediaAssetRecord>();

  const { data: linkedMedia } = await db
    .from("media")
    .select("id, file_name, storage_path, public_url, mime_type, article_id")
    .eq("article_id", articleId);

  for (const row of (linkedMedia ?? []) as MediaAssetRecord[]) {
    byId.set(row.id, row);
  }

  if (featuredMediaId && !byId.has(featuredMediaId)) {
    const { data: featuredById } = await db
      .from("media")
      .select("id, file_name, storage_path, public_url, mime_type, article_id")
      .eq("id", featuredMediaId)
      .maybeSingle();
    if (featuredById) {
      const record = featuredById as MediaAssetRecord;
      byId.set(record.id, record);
    }
  }

  const trimmedUrl = featuredImageUrl?.trim();
  if (trimmedUrl) {
    const { data: featuredByUrl } = await db
      .from("media")
      .select("id, file_name, storage_path, public_url, mime_type, article_id")
      .eq("public_url", trimmedUrl);
    for (const row of (featuredByUrl ?? []) as MediaAssetRecord[]) {
      byId.set(row.id, row);
    }
  }

  return Array.from(byId.values());
}

export async function cleanupOrphanedArticleMedia(
  db: SupabaseClient,
  deletedArticleId: string,
  candidates: MediaAssetRecord[]
): Promise<void> {
  for (const media of candidates) {
    try {
      const reasons = await findMediaReferenceReasons(db, media, {
        excludeArticleId: deletedArticleId,
      });
      if (reasons.length > 0) {
        continue;
      }

      await destroyRemoteMediaAsset(db, media);
      await db.from("media").delete().eq("id", media.id);
    } catch (err) {
      console.error("[media-cleanup] Orphaned media cleanup warning:", {
        mediaId: media.id,
        error: err,
      });
    }
  }
}
