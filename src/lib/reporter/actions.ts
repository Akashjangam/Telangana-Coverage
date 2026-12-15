"use server";

import { revalidatePath } from "next/cache";
import { requireActiveReporter } from "@/lib/auth/guards";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import {
  getEditorialPriorityMeta,
  priorityToArticleFlags,
  type SuggestedEditorialPriority,
} from "@/lib/editorial/priority";
import {
  generateArticleSlug,
  reporterDraftSchema,
  reporterProfileSchema,
  reporterSubmitSchema,
  type ReporterArticlePayload,
} from "@/lib/reporter/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { deriveArticleSummary } from "@/lib/utils/share";
import { extractYouTubeId } from "@/lib/utils/youtube";
import type { ArticleStatus } from "@/types/database";

export interface SaveArticleActionResult {
  status: "success" | "error";
  message: string;
  articleId?: string;
  articleStatus?: ArticleStatus;
  fieldErrors?: Record<string, string>;
}

export interface ProfileUpdateState {
  status: "idle" | "success" | "error";
  message: string;
}

async function notifyOwnersAndLogSubmission(
  articleId: string,
  reporterId: string,
  reporterName: string,
  headline: string,
  suggestedPriority: SuggestedEditorialPriority
): Promise<void> {
  try {
    const admin = createAdminClient();
    const priorityMeta = getEditorialPriorityMeta(suggestedPriority);

    await admin.from("audit_logs").insert({
      actor_id: reporterId,
      action: "article.submitted",
      entity_type: "article",
      entity_id: articleId,
      metadata: {
        headline,
        suggested_priority: suggestedPriority,
      },
    });

    const { data: owners } = await admin
      .from("profiles")
      .select("id")
      .eq("role", "owner")
      .eq("is_active", true);

    if (owners && owners.length > 0) {
      const prioritySuffix =
        suggestedPriority !== "standard" ? ` [${priorityMeta.label}]` : "";
      const notifications = owners.map((owner) => ({
        recipient_id: owner.id as string,
        title: "New Article Pending Review",
        message: `${reporterName} submitted "${headline}"${prioritySuffix} for editorial review.`,
        article_id: articleId,
        is_read: false,
      }));
      await admin.from("notifications").insert(notifications);
    }
  } catch {
    // Do not fail reporter submission if notification/audit dispatch fails
  }
}

export async function saveReporterArticleAction(
  payload: ReporterArticlePayload
): Promise<SaveArticleActionResult> {
  const { profile } = await requireActiveReporter();

  const schema =
    payload.intent === "submit" ? reporterSubmitSchema : reporterDraftSchema;
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please review the highlighted fields before continuing.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  const targetStatus: ArticleStatus =
    data.intent === "submit" ? "pending_review" : "draft";
  const priorityFlags = priorityToArticleFlags(data.suggestedPriority);
  const youtubeVideoId = data.youtubeUrl
    ? extractYouTubeId(data.youtubeUrl)
    : null;
  const nowIso = new Date().toISOString();

  try {
    const supabase = await createClient();
    let articleId = data.articleId || "";
    let baseSlug = "";

    if (!articleId) {
      baseSlug = generateArticleSlug(data.te.title || data.en?.title || "");

      const { data: insertedArticle, error: insertError } = await supabase
        .from("articles")
        .insert({
          slug: baseSlug,
          author_id: profile.id,
          category_id: data.categoryId,
          district_id: data.districtId || null,
          featured_media_id: data.featuredMediaId || null,
          featured_image_url: data.featuredImageUrl || null,
          youtube_video_id: youtubeVideoId,
          status: targetStatus,
          ...priorityFlags,
          submitted_at: data.intent === "submit" ? nowIso : null,
        })
        .select("id, slug")
        .single();

      if (insertError || !insertedArticle) {
        return {
          status: "error",
          message:
            insertError?.message ||
            "Unable to save article. Please verify database configuration.",
        };
      }

      articleId = insertedArticle.id as string;
      baseSlug = insertedArticle.slug as string;
    } else {
      const { data: existing, error: fetchError } = await supabase
        .from("articles")
        .select("id, slug, author_id, status")
        .eq("id", articleId)
        .maybeSingle();

      if (fetchError || !existing) {
        return {
          status: "error",
          message: "Article not found.",
        };
      }

      if (existing.author_id !== profile.id) {
        return {
          status: "error",
          message: "You do not have permission to edit this article.",
        };
      }

      if (
        existing.status !== "draft" &&
        existing.status !== "changes_requested"
      ) {
        return {
          status: "error",
          message:
            "Only drafts or articles with requested changes can be edited by a reporter.",
        };
      }

      baseSlug = existing.slug as string;

      const { error: updateError } = await supabase
        .from("articles")
        .update({
          category_id: data.categoryId,
          district_id: data.districtId || null,
          featured_media_id: data.featuredMediaId || null,
          featured_image_url: data.featuredImageUrl || null,
          youtube_video_id: youtubeVideoId,
          status: targetStatus,
          ...priorityFlags,
          ...(data.intent === "submit" ? { submitted_at: nowIso } : {}),
        })
        .eq("id", articleId)
        .eq("author_id", profile.id);

      if (updateError) {
        return {
          status: "error",
          message: updateError.message || "Unable to update article.",
        };
      }
    }

    // Build translation rows to upsert
    const translationsToUpsert: Array<{
      article_id: string;
      locale: "te" | "en";
      slug: string;
      title: string;
      subtitle: string | null;
      summary: string | null;
      content: string;
    }> = [];

    if (
      data.intent === "submit" ||
      data.te.title ||
      data.te.content ||
      data.te.subtitle ||
      data.te.summary
    ) {
      const derivedTeSummary =
        deriveArticleSummary(data.te.content, data.te.subtitle) || null;
      translationsToUpsert.push({
        article_id: articleId,
        locale: "te",
        slug: `${baseSlug}-te`,
        title: data.te.title || data.en?.title || baseSlug,
        subtitle: data.te.subtitle || null,
        summary: derivedTeSummary,
        content: data.te.content || "",
      });
    }

    if (
      data.en &&
      (data.en.title || data.en.content || data.en.subtitle || data.en.summary)
    ) {
      const derivedEnSummary =
        deriveArticleSummary(data.en.content, data.en.subtitle) || null;
      translationsToUpsert.push({
        article_id: articleId,
        locale: "en",
        slug: `${baseSlug}-en`,
        title: data.en.title || data.te.title,
        subtitle: data.en.subtitle || null,
        summary: derivedEnSummary,
        content: data.en.content || "",
      });
    }

    if (translationsToUpsert.length > 0) {
      const { error: transError } = await supabase
        .from("article_translations")
        .upsert(translationsToUpsert, { onConflict: "article_id,locale" });

      if (transError) {
        return {
          status: "error",
          message:
            transError.message || "Unable to save article translations.",
        };
      }
    }

    // Associate uploaded media rows with this article
    const mediaIds = Array.from(
      new Set([
        ...data.galleryMediaIds,
        ...(data.featuredMediaId ? [data.featuredMediaId] : []),
      ])
    );

    if (mediaIds.length > 0) {
      await supabase
        .from("media")
        .update({ article_id: articleId })
        .in("id", mediaIds)
        .eq("uploader_id", profile.id);
    }

    if (data.intent === "submit") {
      await notifyOwnersAndLogSubmission(
        articleId,
        profile.id,
        profile.full_name,
        data.te.title || data.en?.title || baseSlug,
        data.suggestedPriority
      );
    }

    revalidatePath("/reporter/dashboard");
    revalidatePath("/reporter/articles");
    revalidatePath(`/reporter/articles/${articleId}/edit`);

    return {
      status: "success",
      articleId,
      articleStatus: targetStatus,
      message:
        data.intent === "submit"
          ? "Article submitted for Owner review."
          : "Draft saved successfully.",
    };
  } catch {
    return {
      status: "error",
      message: "Unexpected error while saving article.",
    };
  }
}

export async function markNotificationReadAction(
  notificationId: string
): Promise<void> {
  const { profile } = await requireActiveReporter();

  try {
    const supabase = await createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("recipient_id", profile.id);
  } catch {
    // Non-blocking
  }

  revalidatePath("/reporter/notifications");
  revalidatePath("/reporter/dashboard");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const { profile } = await requireActiveReporter();

  try {
    const supabase = await createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", profile.id)
      .eq("is_read", false);
  } catch {
    // Non-blocking
  }

  revalidatePath("/reporter/notifications");
  revalidatePath("/reporter/dashboard");
}

export async function updateReporterProfileAction(
  formData: FormData
): Promise<ProfileUpdateState> {
  const { profile } = await requireActiveReporter();

  const parsed = reporterProfileSchema.safeParse({
    full_name: String(formData.get("full_name") ?? ""),
    full_name_te: String(formData.get("full_name_te") ?? ""),
    avatar_url: String(formData.get("avatar_url") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    bio: String(formData.get("bio") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please review your profile fields.",
    };
  }

  try {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.full_name,
        full_name_te: parsed.data.full_name_te || null,
        avatar_url: parsed.data.avatar_url || null,
        phone: parsed.data.phone || null,
        bio: parsed.data.bio || null,
      })
      .eq("id", profile.id)
      .select("id")
      .single();

    if (error || !updated) {
      return {
        status: "error",
        message: error?.message || "Unable to update profile.",
      };
    }

    invalidatePublicTag(CACHE_TAGS.articles);
    revalidatePath("/reporter/profile");
    revalidatePath("/reporter/dashboard");
    revalidatePath("/admin/reporters");
    revalidatePath("/te", "layout");
    revalidatePath("/te");
    revalidatePath("/[locale]/news/[slug]", "page");

    return {
      status: "success",
      message: "Profile updated successfully.",
    };
  } catch {
    return {
      status: "error",
      message: "Unexpected error updating profile.",
    };
  }
}

export async function updateReporterProfileFormAction(
  _prevState: ProfileUpdateState,
  formData: FormData
): Promise<ProfileUpdateState> {
  return updateReporterProfileAction(formData);
}
