"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionResult } from "@/lib/admin/actions";
import {
  ADMIN_AD_PLACEMENTS,
  type AdminAdPlacement,
} from "@/lib/admin/ad-placements";
import { formatAdminError } from "@/lib/admin/error-utils";
import { getCurrentProfile, requireOwner } from "@/lib/auth/guards";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import { deleteCloudinaryAsset } from "@/lib/cloudinary/server";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
} from "@/lib/utils/youtube";

const optionalUuid = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        val
      ),
    "Invalid identifier."
  );

const safeUrlOrPath = z
  .string()
  .trim()
  .refine(
    (val) =>
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("/"),
    "Must be a valid http(s) URL or relative path."
  );

const videoSchema = z.object({
  id: optionalUuid.optional().default(""),
  youtubeUrl: z.string().trim().min(1, "YouTube URL or ID is required."),
  titleTe: z.string().trim().min(2, "Telugu title is required.").max(200),
  titleEn: z.string().trim().min(2, "English title is required.").max(200),
  categoryId: optionalUuid.optional().default(""),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

const liveStreamSchema = z.object({
  youtubeUrl: z.string().trim().min(1, "YouTube Live URL or ID is required."),
  titleTe: z.string().trim().min(2, "Telugu broadcast title is required.").max(200),
  titleEn: z.string().trim().min(2, "English broadcast title is required.").max(200),
  isActive: z.boolean(),
});

const breakingNewsSchema = z.object({
  id: optionalUuid.optional().default(""),
  headlineTe: z.string().trim().min(3, "Telugu headline is required.").max(260),
  headlineEn: z.string().trim().min(3, "English headline is required.").max(260),
  articleId: optionalUuid.optional().default(""),
  priority: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  startsAt: z.string().trim().optional().default(""),
  endsAt: z.string().trim().optional().default(""),
});

const advertisementSchema = z.object({
  id: optionalUuid.optional().default(""),
  title: z.string().trim().min(2, "Campaign title is required.").max(150),
  sponsorName: z.string().trim().max(150).optional().default(""),
  bannerImageUrl: safeUrlOrPath,
  targetUrl: safeUrlOrPath,
  placement: z.enum(ADMIN_AD_PLACEMENTS),
  startDate: z.string().trim().optional().default(""),
  endDate: z.string().trim().optional().default(""),
  isActive: z.boolean().default(true),
});

function parseOptionalIsoDate(
  value: string | undefined,
  fieldLabel: string
): { ok: true; iso: string | null } | { ok: false; message: string } {
  if (!value || !value.trim()) {
    return { ok: true, iso: null };
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return {
      ok: false,
      message: `Please enter a valid ${fieldLabel}.`,
    };
  }
  return { ok: true, iso: parsed.toISOString() };
}

function toNullableIso(value: string | undefined): string | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

async function requireOwnerSafe(): Promise<
  { ok: true; ownerId: string } | { ok: false; result: AdminActionResult }
> {
  const session = await getCurrentProfile();
  if (!session) {
    return {
      ok: false,
      result: {
        status: "error",
        message: "Your editorial session has expired. Please sign in again.",
      },
    };
  }
  if (!session.profile.is_active || session.profile.role !== "owner") {
    return {
      ok: false,
      result: {
        status: "error",
        message: "Owner editorial permissions are required for this action.",
      },
    };
  }
  return { ok: true, ownerId: session.profile.id };
}

async function getAdminMediaAdsWriteClient() {
  if (isServiceRoleConfigured()) {
    try {
      return createAdminClient();
    } catch (err) {
      console.warn(
        "[admin/media-ads-actions] Service-role client unavailable, falling back to session client:",
        err
      );
    }
  }
  return await createClient();
}

async function logMediaAdAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    const supabase = await getAdminMediaAdsWriteClient();
    await supabase.from("audit_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch {
    // Non-blocking audit log
  }
}

function revalidateMediaAdPaths() {
  try {
    invalidatePublicTag(CACHE_TAGS.mediaAds);
    revalidatePath("/admin/videos");
    revalidatePath("/admin/live");
    revalidatePath("/admin/breaking-news");
    revalidatePath("/admin/advertisements");
    revalidatePath("/admin/dashboard");
    revalidatePath("/te", "layout");
    revalidatePath("/en", "layout");
    revalidatePath("/te/videos");
    revalidatePath("/en/videos");
    revalidatePath("/te/live");
    revalidatePath("/en/live");
  } catch (err) {
    console.warn("[admin/media-ads-actions] Cache revalidation warning:", err);
  }
}

export async function saveVideoAction(input: {
  id?: string;
  youtubeUrl: string;
  titleTe: string;
  titleEn: string;
  categoryId?: string;
  isFeatured: boolean;
  isPublished: boolean;
  displayOrder: number;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message || "Invalid video fields.",
    };
  }

  const videoId = extractYouTubeId(parsed.data.youtubeUrl);
  if (!videoId) {
    return {
      status: "error",
      message:
        "Invalid YouTube URL or video ID. Provide a standard youtube.com, youtu.be, or 11-character video ID.",
    };
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const thumbnailUrl = getYouTubeThumbnailUrl(videoId, "hqdefault");

  try {
    const supabase = await getAdminMediaAdsWriteClient();
    const rowPayload = {
      youtube_url: canonicalUrl,
      youtube_video_id: videoId,
      thumbnail_url: thumbnailUrl,
      title_te: parsed.data.titleTe,
      title_en: parsed.data.titleEn,
      category_id: parsed.data.categoryId || null,
      is_featured: parsed.data.isFeatured,
      is_published: parsed.data.isPublished,
      display_order: parsed.data.displayOrder,
    };

    if (!parsed.data.id) {
      const { data: inserted, error } = await supabase
        .from("videos")
        .insert({ ...rowPayload, created_by: owner.id })
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          status: "error",
          message: error?.message || "Unable to add video.",
        };
      }

      await logMediaAdAudit(
        owner.id,
        "video.created",
        "video",
        inserted.id as string,
        {
          youtube_video_id: videoId,
          new_status: parsed.data.isPublished ? "published" : "hidden",
        }
      );

      revalidateMediaAdPaths();
      return { status: "success", message: "YouTube video added." };
    }

    const { error } = await supabase
      .from("videos")
      .update(rowPayload)
      .eq("id", parsed.data.id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update video.",
      };
    }

    await logMediaAdAudit(owner.id, "video.updated", "video", parsed.data.id, {
      youtube_video_id: videoId,
      new_status: parsed.data.isPublished ? "published" : "hidden",
    });

    revalidateMediaAdPaths();
    return { status: "success", message: "YouTube video updated." };
  } catch (err) {
    console.error("[admin/saveVideoAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error saving video."),
    };
  }
}

export async function deleteVideoAction(id: string): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  if (!z.string().uuid().safeParse(id).success) {
    return { status: "error", message: "Invalid video ID." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("videos").delete().eq("id", id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to delete video.",
      };
    }

    await logMediaAdAudit(owner.id, "video.deleted", "video", id);
    revalidateMediaAdPaths();
    return { status: "success", message: "Video deleted." };
  } catch (err) {
    console.error("[admin/deleteVideoAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error deleting video."),
    };
  }
}

export async function saveLiveStreamAction(input: {
  youtubeUrl: string;
  titleTe: string;
  titleEn: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = liveStreamSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid live stream settings.",
    };
  }

  const videoId = extractYouTubeId(parsed.data.youtubeUrl);
  if (!videoId) {
    return {
      status: "error",
      message: "Invalid YouTube Live URL or 11-character video ID.",
    };
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const nowIso = new Date().toISOString();

  try {
    const supabase = await createClient();

    if (parsed.data.isActive) {
      await supabase
        .from("live_streams")
        .update({ is_live: false, ended_at: nowIso })
        .eq("is_live", true);
    }

    const { data: existing } = await supabase
      .from("live_streams")
      .select("id, started_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let streamId = existing?.id as string | undefined;

    if (streamId) {
      const { error } = await supabase
        .from("live_streams")
        .update({
          youtube_url: canonicalUrl,
          youtube_video_id: videoId,
          title_te: parsed.data.titleTe,
          title_en: parsed.data.titleEn,
          is_live: parsed.data.isActive,
          started_at: parsed.data.isActive
            ? nowIso
            : (existing?.started_at as string | null) ?? null,
          ended_at: parsed.data.isActive ? null : nowIso,
          updated_by: owner.id,
        })
        .eq("id", streamId);

      if (error) {
        return {
          status: "error",
          message: error.message || "Unable to update live stream.",
        };
      }
    } else {
      const { data: inserted, error } = await supabase
        .from("live_streams")
        .insert({
          youtube_url: canonicalUrl,
          youtube_video_id: videoId,
          title_te: parsed.data.titleTe,
          title_en: parsed.data.titleEn,
          is_live: parsed.data.isActive,
          started_at: parsed.data.isActive ? nowIso : null,
          ended_at: parsed.data.isActive ? null : nowIso,
          updated_by: owner.id,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          status: "error",
          message: error?.message || "Unable to save live stream.",
        };
      }
      streamId = inserted.id as string;
    }

    await logMediaAdAudit(
      owner.id,
      "live_stream.updated",
      "live_stream",
      streamId,
      {
        youtube_video_id: videoId,
        new_status: parsed.data.isActive ? "on_air" : "off_air",
      }
    );

    revalidateMediaAdPaths();
    return {
      status: "success",
      message: parsed.data.isActive
        ? "Live stream is now ON AIR."
        : "Live stream saved and set OFF AIR.",
    };
  } catch (err) {
    console.error("[admin/saveLiveStreamAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error updating live stream."),
    };
  }
}

export async function saveBreakingNewsAction(input: {
  id?: string;
  headlineTe: string;
  headlineEn: string;
  articleId?: string;
  priority: number;
  isActive: boolean;
  startsAt?: string;
  endsAt?: string;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = breakingNewsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid breaking news fields.",
    };
  }

  const startsIso = toNullableIso(parsed.data.startsAt);
  const endsIso = toNullableIso(parsed.data.endsAt);
  if (startsIso && endsIso && new Date(endsIso) <= new Date(startsIso)) {
    return {
      status: "error",
      message: "Breaking news expiry time must be after the start time.",
    };
  }

  try {
    const supabase = await createClient();

    let linkUrl: string | null = null;
    if (parsed.data.articleId) {
      const { data: linkedArticle } = await supabase
        .from("articles")
        .select("slug")
        .eq("id", parsed.data.articleId)
        .maybeSingle();

      if (linkedArticle?.slug) {
        linkUrl = `/te/news/${linkedArticle.slug}`;
      }
    }

    const rowPayload = {
      text_te: parsed.data.headlineTe,
      text_en: parsed.data.headlineEn,
      article_id: parsed.data.articleId || null,
      link_url: linkUrl,
      priority: parsed.data.priority,
      is_active: parsed.data.isActive,
      starts_at: startsIso,
      expires_at: endsIso,
    };

    if (!parsed.data.id) {
      const { data: inserted, error } = await supabase
        .from("breaking_news")
        .insert({ ...rowPayload, created_by: owner.id })
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          status: "error",
          message: error?.message || "Unable to create breaking news item.",
        };
      }

      await logMediaAdAudit(
        owner.id,
        "breaking_news.created",
        "breaking_news",
        inserted.id as string,
        {
          priority: parsed.data.priority,
          new_status: parsed.data.isActive ? "active" : "inactive",
        }
      );

      revalidateMediaAdPaths();
      return { status: "success", message: "Breaking news ticker item added." };
    }

    const { error } = await supabase
      .from("breaking_news")
      .update(rowPayload)
      .eq("id", parsed.data.id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update breaking news item.",
      };
    }

    await logMediaAdAudit(
      owner.id,
      "breaking_news.updated",
      "breaking_news",
      parsed.data.id,
      {
        priority: parsed.data.priority,
        new_status: parsed.data.isActive ? "active" : "inactive",
      }
    );

    revalidateMediaAdPaths();
    return { status: "success", message: "Breaking news ticker item updated." };
  } catch (err) {
    console.error("[admin/saveBreakingNewsAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error saving breaking news."),
    };
  }
}

export async function deleteBreakingNewsAction(
  id: string
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  if (!z.string().uuid().safeParse(id).success) {
    return { status: "error", message: "Invalid breaking news ID." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("breaking_news")
      .delete()
      .eq("id", id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to delete breaking news item.",
      };
    }

    await logMediaAdAudit(owner.id, "breaking_news.deleted", "breaking_news", id);
    revalidateMediaAdPaths();
    return { status: "success", message: "Breaking news item deleted." };
  } catch (err) {
    console.error("[admin/deleteBreakingNewsAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error deleting breaking news item."
      ),
    };
  }
}

export async function saveAdvertisementAction(input: {
  id?: string;
  title: string;
  sponsorName?: string;
  bannerImageUrl: string;
  targetUrl: string;
  placement: AdminAdPlacement;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  try {
    const auth = await requireOwnerSafe();
    if (!auth.ok) {
      return auth.result;
    }
    const ownerId = auth.ownerId;

    const parsed = advertisementSchema.safeParse(input);
    if (!parsed.success) {
      return {
        status: "error",
        message:
          parsed.error.issues[0]?.message || "Invalid advertisement details.",
      };
    }

    const startParsed = parseOptionalIsoDate(
      parsed.data.startDate,
      "campaign start date"
    );
    if (!startParsed.ok) {
      return { status: "error", message: startParsed.message };
    }

    const endParsed = parseOptionalIsoDate(
      parsed.data.endDate,
      "campaign end date"
    );
    if (!endParsed.ok) {
      return { status: "error", message: endParsed.message };
    }

    const startsIso = startParsed.iso;
    const endsIso = endParsed.iso;
    if (startsIso && endsIso && new Date(endsIso) < new Date(startsIso)) {
      return {
        status: "error",
        message: "Campaign end date must be on or after the start date.",
      };
    }

    const supabase = await getAdminMediaAdsWriteClient();
    const cleanTitle = parsed.data.title.trim();
    const cleanSponsor = parsed.data.sponsorName.trim() || cleanTitle;
    const rowPayload = {
      title: cleanTitle,
      sponsor_name: cleanSponsor,
      placement: parsed.data.placement,
      image_url: parsed.data.bannerImageUrl.trim(),
      target_url: parsed.data.targetUrl.trim(),
      alt_text: cleanTitle || null,
      starts_at: startsIso,
      ends_at: endsIso,
      is_active: parsed.data.isActive,
    };

    if (!parsed.data.id) {
      const { data: inserted, error } = await supabase
        .from("advertisements")
        .insert({ ...rowPayload, created_by: ownerId })
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          status: "error",
          message: formatAdminError(error, "Unable to create advertisement."),
        };
      }

      await logMediaAdAudit(
        ownerId,
        "advertisement.created",
        "advertisement",
        inserted.id as string,
        {
          placement: parsed.data.placement,
          new_status: parsed.data.isActive ? "active" : "inactive",
        }
      );

      revalidateMediaAdPaths();
      return { status: "success", message: "Advertisement campaign created." };
    }

    const { error } = await supabase
      .from("advertisements")
      .update(rowPayload)
      .eq("id", parsed.data.id);

    if (error) {
      return {
        status: "error",
        message: formatAdminError(error, "Unable to update advertisement."),
      };
    }

    await logMediaAdAudit(
      ownerId,
      "advertisement.updated",
      "advertisement",
      parsed.data.id,
      {
        placement: parsed.data.placement,
        new_status: parsed.data.isActive ? "active" : "inactive",
      }
    );

    revalidateMediaAdPaths();
    return { status: "success", message: "Advertisement campaign updated." };
  } catch (err) {
    console.error("[admin/saveAdvertisementAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Failed to save advertisement campaign."
      ),
    };
  }
}

export async function createAdvertisementAction(input: {
  title: string;
  sponsorName?: string;
  bannerImageUrl: string;
  targetUrl: string;
  placement: AdminAdPlacement;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  try {
    return await saveAdvertisementAction({ ...input, id: undefined });
  } catch (err) {
    console.error("[admin/createAdvertisementAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Failed to save advertisement campaign."
      ),
    };
  }
}

export async function updateAdvertisementAction(input: {
  id: string;
  title: string;
  sponsorName?: string;
  bannerImageUrl: string;
  targetUrl: string;
  placement: AdminAdPlacement;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  try {
    return await saveAdvertisementAction(input);
  } catch (err) {
    console.error("[admin/updateAdvertisementAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Failed to save advertisement campaign."
      ),
    };
  }
}

export async function toggleAdvertisementActiveAction(input: {
  id: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  try {
    const auth = await requireOwnerSafe();
    if (!auth.ok) {
      return auth.result;
    }

    if (!z.string().uuid().safeParse(input?.id).success) {
      return { status: "error", message: "Invalid advertisement ID." };
    }

    const supabase = await getAdminMediaAdsWriteClient();
    const { error } = await supabase
      .from("advertisements")
      .update({ is_active: Boolean(input.isActive) })
      .eq("id", input.id);

    if (error) {
      return {
        status: "error",
        message: formatAdminError(
          error,
          "Unable to update advertisement status."
        ),
      };
    }

    await logMediaAdAudit(
      auth.ownerId,
      "advertisement.toggled",
      "advertisement",
      input.id,
      { new_status: input.isActive ? "active" : "inactive" }
    );

    revalidateMediaAdPaths();
    return {
      status: "success",
      message: input.isActive
        ? "Advertisement campaign activated."
        : "Advertisement campaign paused.",
    };
  } catch (err) {
    console.error(
      "[admin/toggleAdvertisementActiveAction] Unexpected error:",
      err
    );
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Failed to update advertisement status."
      ),
    };
  }
}

export async function deleteAdvertisementAction(
  id: string
): Promise<AdminActionResult> {
  try {
    const auth = await requireOwnerSafe();
    if (!auth.ok) {
      return auth.result;
    }
    const ownerId = auth.ownerId;

    if (!z.string().uuid().safeParse(id).success) {
      return { status: "error", message: "Invalid advertisement ID." };
    }

    const supabase = await getAdminMediaAdsWriteClient();
    const { data: adRow } = await supabase
      .from("advertisements")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();

    if (adRow?.image_url) {
      const imageUrl = String(adRow.image_url);
      const { data: mediaMatch } = await supabase
        .from("media")
        .select("id, storage_path")
        .eq("public_url", imageUrl)
        .maybeSingle();

      if (mediaMatch?.storage_path) {
        const storagePath = String(mediaMatch.storage_path);
        try {
          if (imageUrl.includes("res.cloudinary.com")) {
            await deleteCloudinaryAsset(storagePath);
          } else if (
            imageUrl.includes("/storage/v1/object/public/ad-banners/") ||
            storagePath.startsWith("ad-banners/")
          ) {
            const cleanPath = storagePath.replace(/^ad-banners\//, "");
            await supabase.storage.from("ad-banners").remove([cleanPath]);
          }
          await supabase.from("media").delete().eq("id", mediaMatch.id);
        } catch {
          // Do not block ad deletion if remote cleanup fails
        }
      }
    }

    const { error } = await supabase
      .from("advertisements")
      .delete()
      .eq("id", id);

    if (error) {
      return {
        status: "error",
        message: formatAdminError(error, "Unable to delete advertisement."),
      };
    }

    await logMediaAdAudit(
      ownerId,
      "advertisement.deleted",
      "advertisement",
      id
    );
    revalidateMediaAdPaths();
    return { status: "success", message: "Advertisement deleted." };
  } catch (err) {
    console.error("[admin/deleteAdvertisementAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error deleting advertisement."
      ),
    };
  }
}
