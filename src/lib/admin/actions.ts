"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  cleanupOrphanedArticleMedia,
  collectArticleCandidateMedia,
} from "@/lib/admin/media-cleanup";
import { requireOwner } from "@/lib/auth/guards";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import { generateArticleSlug } from "@/lib/reporter/validation";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { deriveArticleSummary } from "@/lib/utils/share";
import { extractYouTubeId } from "@/lib/utils/youtube";
import type { ArticleStatus, ReviewDecision } from "@/types/database";

export interface AdminActionResult {
  status: "success" | "error";
  message: string;
  articleId?: string;
}

const placementSchema = z.object({
  isLead: z.boolean(),
  isSupporting: z.boolean(),
  isBreaking: z.boolean(),
});

const reviewArticleSchema = z
  .object({
    articleId: z.string().uuid("Invalid article ID."),
    decision: z.enum(["approved", "changes_requested", "rejected"]),
    feedback: z.string().trim().max(2000).optional().default(""),
    placement: placementSchema.optional(),
  })
  .refine(
    (data) =>
      data.decision !== "changes_requested" || data.feedback.trim().length > 0,
    {
      message: "Feedback is required when requesting changes.",
      path: ["feedback"],
    }
  );

const publishArticleSchema = z
  .object({
    articleId: z.string().uuid("Invalid article ID."),
    mode: z.enum(["now", "schedule"]),
    scheduledFor: z.string().trim().optional().default(""),
    placement: placementSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.mode !== "schedule") return true;
      if (!data.scheduledFor) return false;
      const parsedDate = new Date(data.scheduledFor);
      return !Number.isNaN(parsedDate.getTime());
    },
    {
      message: "Please choose a valid scheduled date and time.",
      path: ["scheduledFor"],
    }
  );

const lifecycleSchema = z.object({
  articleId: z.string().uuid("Invalid article ID."),
  action: z.enum([
    "unpublish",
    "archive",
    "delete",
    "toggle_lead",
    "toggle_supporting",
  ]),
});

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

const optionalUrlOrPath = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("/"),
    "Must be a valid http(s) URL or relative path."
  );

const optionalYouTubeUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || extractYouTubeId(val) !== null,
    "Please enter a valid YouTube URL or 11-character video ID."
  );

const ownerTranslationLoose = z.object({
  title: z.string().trim().max(240),
  subtitle: z.string().trim().max(300),
  summary: z.string().trim().max(600).optional().default(""),
  content: z.string().trim().max(50000),
});

const ownerTranslationStrict = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Headline must be at least 5 characters.")
    .max(240),
  subtitle: z.string().trim().max(300),
  summary: z.string().trim().max(600).optional().default(""),
  content: z
    .string()
    .trim()
    .min(50, "Full article content must be at least 50 characters.")
    .max(50000),
});

const ownerArticleBaseSchema = z.object({
  articleId: optionalUuid.optional().default(""),
  intent: z.enum(["draft", "approved", "published"]),
  categoryId: z.string().uuid("Please select a valid category."),
  districtId: optionalUuid.optional().default(""),
  featuredImageUrl: optionalUrlOrPath.optional().default(""),
  featuredMediaId: optionalUuid.optional().default(""),
  galleryMediaIds: z.array(z.string().uuid()).max(12).default([]),
  youtubeUrl: optionalYouTubeUrl.optional().default(""),
  isBreaking: z.boolean().optional().default(false),
  isLead: z.boolean().optional().default(false),
  isSupporting: z.boolean().optional().default(false),
  te: ownerTranslationLoose,
  en: ownerTranslationLoose.optional(),
});

export type OwnerArticlePayload = z.input<typeof ownerArticleBaseSchema>;

interface RevalidateEditorialContext {
  articleId?: string;
  slugs?: Array<string | null | undefined>;
}

async function getAdminDbClient() {
  return isServiceRoleConfigured() ? createAdminClient() : await createClient();
}

function revalidateEditorialPaths(
  context?: string | RevalidateEditorialContext
) {
  const articleId =
    typeof context === "string" ? context : context?.articleId;
  const rawSlugs = typeof context === "string" ? [] : (context?.slugs ?? []);
  const uniqueSlugs = Array.from(
    new Set(
      rawSlugs
        .map((s) => (typeof s === "string" ? s.trim() : ""))
        .filter((s) => s.length > 0)
    )
  );

  invalidatePublicTag(CACHE_TAGS.articles);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/news");
  if (articleId) {
    revalidatePath(`/admin/approvals/${articleId}`);
    revalidatePath(`/admin/news/${articleId}/edit`);
  }
  revalidatePath("/reporter/dashboard");
  revalidatePath("/reporter/articles");
  revalidatePath("/reporter/notifications");

  // Purge public homepage, layouts, category/district feeds, and article pages
  revalidatePath("/te", "layout");
  revalidatePath("/te");
  revalidatePath("/[locale]", "page");
  revalidatePath("/te/news");
  revalidatePath("/[locale]/news/[slug]", "page");
  revalidatePath("/[locale]/categories/[slug]", "page");
  revalidatePath("/[locale]/districts/[slug]", "page");
  revalidatePath("/sitemap.xml");

  for (const slug of uniqueSlugs) {
    revalidatePath(`/te/news/${slug}`);
  }
}

async function insertAdminAuditLog(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    const supabase = await getAdminDbClient();
    await supabase.from("audit_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch {
    // Non-blocking audit insert
  }
}

export async function reviewArticleAction(input: {
  articleId: string;
  decision: ReviewDecision;
  feedback?: string;
  placement?: {
    isLead: boolean;
    isSupporting: boolean;
    isBreaking: boolean;
  };
}): Promise<AdminActionResult> {
  const { profile } = await requireOwner();

  const parsed = reviewArticleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Invalid review submission parameters.",
    };
  }

  const { articleId, decision, feedback, placement } = parsed.data;
  const nowIso = new Date().toISOString();

  try {
    const supabase = await getAdminDbClient();
    const { data: article, error: fetchError } = await supabase
      .from("articles")
      .select(
        `
        id,
        slug,
        author_id,
        status,
        article_translations ( locale, slug, title )
      `
      )
      .eq("id", articleId)
      .maybeSingle();

    if (fetchError) {
      console.error("[admin/reviewArticleAction] Fetch error:", fetchError);
      return {
        status: "error",
        message: formatAdminError(fetchError, "Unable to load article."),
      };
    }

    if (!article) {
      return { status: "error", message: "Article not found." };
    }

    const approvalPlacementPatch =
      decision === "approved" && placement
        ? {
            is_lead: placement.isLead,
            is_supporting: placement.isSupporting,
            is_breaking: placement.isBreaking,
            is_featured: placement.isLead || placement.isSupporting,
          }
        : {};

    const { data: updatedArticle, error: updateError } = await supabase
      .from("articles")
      .update({
        status: decision,
        reviewed_by: profile.id,
        reviewed_at: nowIso,
        ...approvalPlacementPatch,
      })
      .eq("id", articleId)
      .select("id")
      .single();

    if (updateError || !updatedArticle) {
      return {
        status: "error",
        message: updateError?.message || "Unable to update article status.",
      };
    }

    const { error: reviewError } = await supabase
      .from("article_reviews")
      .insert({
        article_id: articleId,
        reviewer_id: profile.id,
        decision,
        comments: feedback || null,
      });

    if (reviewError) {
      return {
        status: "error",
        message: reviewError.message || "Failed to record review history.",
      };
    }

    const translations =
      (article.article_translations as Array<{
        locale: string;
        slug: string | null;
        title: string;
      }> | null) ?? [];
    const title =
      translations.find((t) => t.locale === "te")?.title ||
      translations.find((t) => t.locale === "en")?.title ||
      (article.slug as string);

    const decisionTitleMap: Record<ReviewDecision, string> = {
      approved: "Article Approved by Editor",
      changes_requested: "Changes Requested on Your Article",
      rejected: "Article Rejected by Editorial Desk",
    };

    const decisionMessageMap: Record<ReviewDecision, string> = {
      approved: `"${title}" has been approved and is queued for Owner publication.`,
      changes_requested: `Revision requested on "${title}": ${feedback}`,
      rejected: feedback
        ? `"${title}" was rejected: ${feedback}`
        : `"${title}" was rejected by the editorial desk.`,
    };

    const { error: notifError } = await supabase.from("notifications").insert({
      recipient_id: article.author_id as string,
      title: decisionTitleMap[decision],
      message: decisionMessageMap[decision],
      article_id: articleId,
      is_read: false,
    });
    if (notifError) {
      console.error("[admin/reviewArticleAction] Notification insert failed:", notifError);
    }

    await insertAdminAuditLog(profile.id, "article.reviewed", "article", articleId, {
      decision,
      feedback: feedback || null,
      ...(decision === "approved" && placement ? { placement } : {}),
    });

    revalidateEditorialPaths({
      articleId,
      slugs: [article.slug as string, ...translations.map((t) => t.slug)],
    });

    const confirmedTags: string[] = [];
    if (decision === "approved" && placement) {
      if (placement.isLead) confirmedTags.push("Lead Story");
      if (placement.isSupporting) confirmedTags.push("Supporting Story");
      if (placement.isBreaking) confirmedTags.push("Breaking News");
    }

    return {
      status: "success",
      articleId,
      message:
        decision === "approved"
          ? confirmedTags.length > 0
            ? `Article approved with ${confirmedTags.join(" + ")} placement (ready for explicit publication).`
            : "Article approved (ready for explicit publication)."
          : decision === "changes_requested"
            ? "Changes requested and reporter notified."
            : "Article marked as rejected.",
    };
  } catch (err) {
    console.error("[admin/reviewArticleAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error during editorial review."),
    };
  }
}

export async function publishArticleAction(input: {
  articleId: string;
  mode: "now" | "schedule";
  scheduledFor?: string;
  placement?: {
    isLead: boolean;
    isSupporting: boolean;
    isBreaking: boolean;
  };
}): Promise<AdminActionResult> {
  const { profile } = await requireOwner();

  const parsed = publishArticleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid publication request.",
    };
  }

  const { articleId, mode, scheduledFor, placement } = parsed.data;
  const nowIso = new Date().toISOString();

  try {
    const supabase = await getAdminDbClient();
    const { data: article, error: fetchError } = await supabase
      .from("articles")
      .select(
        `
        id,
        slug,
        author_id,
        status,
        article_translations ( locale, slug, title, subtitle, summary, content )
      `
      )
      .eq("id", articleId)
      .maybeSingle();

    if (fetchError) {
      console.error("[admin/publishArticleAction] Fetch error:", fetchError);
      return {
        status: "error",
        message: formatAdminError(fetchError, "Unable to load article."),
      };
    }

    if (!article) {
      return { status: "error", message: "Article not found." };
    }

    const translations =
      (article.article_translations as Array<{
        locale: string;
        slug: string | null;
        title: string | null;
        subtitle: string | null;
        summary: string | null;
        content: string | null;
      }> | null) ?? [];

    const te = translations.find((t) => t.locale === "te");
    const en = translations.find((t) => t.locale === "en");
    const articleSlugs = [article.slug as string, ...translations.map((t) => t.slug)];

    const hasCompleteTelugu =
      Boolean(te?.title?.trim()) && Boolean(te?.content?.trim());

    if (mode === "now") {
      if (!hasCompleteTelugu) {
        return {
          status: "error",
          message:
            "Telugu edition must have a non-empty headline and content before publishing.",
        };
      }

      // Backfill summary from content/subtitle if missing on existing drafts.
      for (const translation of translations) {
        if (!translation.summary?.trim() && (translation.content?.trim() || translation.subtitle?.trim())) {
          const derivedSummary = deriveArticleSummary(
            translation.content,
            translation.subtitle
          );
          if (derivedSummary) {
            await supabase
              .from("article_translations")
              .update({ summary: derivedSummary })
              .eq("article_id", articleId)
              .eq("locale", translation.locale);
          }
        }
      }

      const { data: publishedRow, error: updateError } = await supabase
        .from("articles")
        .update({
          status: "published",
          published_by: profile.id,
          published_at: nowIso,
          scheduled_for: null,
          ...(placement
            ? {
                is_lead: placement.isLead,
                is_supporting: placement.isSupporting,
                is_breaking: placement.isBreaking,
                is_featured: placement.isLead || placement.isSupporting,
              }
            : {}),
        })
        .eq("id", articleId)
        .select("id")
        .single();

      if (updateError || !publishedRow) {
        return {
          status: "error",
          message: updateError?.message || "Unable to publish article.",
        };
      }

      await insertAdminAuditLog(
        profile.id,
        "article.published",
        "article",
        articleId,
        { mode: "now" }
      );

      await supabase.from("notifications").insert({
        recipient_id: article.author_id as string,
        title: "Article Published",
        message: `Your story "${te?.title || en?.title || article.slug}" is now live on Telangana Coverage.`,
        article_id: articleId,
        is_read: false,
      });

      revalidateEditorialPaths({ articleId, slugs: articleSlugs });

      return {
        status: "success",
        articleId,
        message: "Article published to the public portal.",
      };
    }

    // Schedule mode
    const scheduledIso = new Date(scheduledFor).toISOString();

    const { data: scheduledRow, error: scheduleError } = await supabase
      .from("articles")
      .update({
        status: "approved",
        scheduled_for: scheduledIso,
      })
      .eq("id", articleId)
      .select("id")
      .single();

    if (scheduleError || !scheduledRow) {
      return {
        status: "error",
        message: scheduleError?.message || "Unable to schedule article.",
      };
    }

    await insertAdminAuditLog(
      profile.id,
      "article.scheduled",
      "article",
      articleId,
      { scheduled_for: scheduledIso }
    );

    revalidateEditorialPaths({ articleId, slugs: articleSlugs });

    return {
      status: "success",
      articleId,
      message: `Article approved and scheduled for ${new Date(scheduledIso).toLocaleString()}.`,
    };
  } catch (err) {
    console.error("[admin/publishArticleAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error while publishing article."),
    };
  }
}

export async function updateArticleLifecycleAction(input: {
  articleId: string;
  action:
    | "unpublish"
    | "archive"
    | "delete"
    | "toggle_lead"
    | "toggle_supporting";
}): Promise<AdminActionResult> {
  const { profile } = await requireOwner();

  const parsed = lifecycleSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "Invalid lifecycle action." };
  }

  const { articleId, action } = parsed.data;

  try {
    const supabase = await getAdminDbClient();
    const { data: existing, error: fetchError } = await supabase
      .from("articles")
      .select(
        "id, slug, status, is_lead, is_supporting, featured_media_id, featured_image_url, article_translations ( slug )"
      )
      .eq("id", articleId)
      .maybeSingle();

    if (fetchError) {
      console.error("[admin/updateArticleLifecycleAction] Fetch error:", fetchError);
      return {
        status: "error",
        message: formatAdminError(fetchError, "Unable to load article."),
      };
    }

    if (!existing) {
      return { status: "error", message: "Article not found." };
    }

    const existingSlugs = [
      existing.slug as string,
      ...(((existing.article_translations as Array<{ slug: string | null }> | null) ??
        []).map((t) => t.slug)),
    ];

    if (action === "delete") {
      const candidateMedia = await collectArticleCandidateMedia(
        supabase,
        articleId,
        existing.featured_media_id as string | null | undefined,
        existing.featured_image_url as string | null | undefined
      );

      await insertAdminAuditLog(
        profile.id,
        "article.deleted",
        "article",
        articleId,
        { previous_status: existing.status }
      );

      const { data: deletedRow, error: deleteError } = await supabase
        .from("articles")
        .delete()
        .eq("id", articleId)
        .select("id")
        .single();

      if (deleteError || !deletedRow) {
        return {
          status: "error",
          message: deleteError?.message || "Unable to delete article.",
        };
      }

      await cleanupOrphanedArticleMedia(supabase, articleId, candidateMedia);

      revalidateEditorialPaths({ slugs: existingSlugs });
      return { status: "success", message: "Article deleted." };
    }

    let updatePatch: Record<string, unknown> = {};
    let successMessage = "Article updated.";

    if (action === "unpublish") {
      updatePatch = { status: "approved", scheduled_for: null };
      successMessage = "Article unpublished and moved back to Approved.";
    } else if (action === "archive") {
      updatePatch = { status: "archived" };
      successMessage = "Article archived.";
    } else if (action === "toggle_lead") {
      const nextValue = !Boolean(existing.is_lead);
      updatePatch = {
        is_lead: nextValue,
        is_featured: nextValue || Boolean(existing.is_supporting),
      };
      successMessage = nextValue
        ? "Marked as Lead Story."
        : "Removed from Lead Story slot.";
    } else if (action === "toggle_supporting") {
      const nextValue = !Boolean(existing.is_supporting);
      updatePatch = {
        is_supporting: nextValue,
        is_featured: Boolean(existing.is_lead) || nextValue,
      };
      successMessage = nextValue
        ? "Marked as Supporting Story."
        : "Removed from Supporting Story slot.";
    }

    const { data: updatedRow, error: updateError } = await supabase
      .from("articles")
      .update(updatePatch)
      .eq("id", articleId)
      .select("id")
      .single();

    if (updateError || !updatedRow) {
      return {
        status: "error",
        message: updateError?.message || "Unable to update article.",
      };
    }

    await insertAdminAuditLog(
      profile.id,
      `article.${action}`,
      "article",
      articleId,
      updatePatch
    );

    revalidateEditorialPaths({ articleId, slugs: existingSlugs });

    return {
      status: "success",
      articleId,
      message: successMessage,
    };
  } catch (err) {
    console.error("[admin/updateArticleLifecycleAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error updating article lifecycle."
      ),
    };
  }
}

function isNextRedirectError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const digest = (err as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

async function resolveUniqueArticleSlug(
  supabase: Awaited<ReturnType<typeof getAdminDbClient>>,
  baseCandidate: string,
  excludeArticleId?: string
): Promise<string> {
  const cleanBase = baseCandidate.trim() || `news-${Date.now().toString(36)}`;
  let candidate = cleanBase;

  for (let attempt = 0; attempt < 5; attempt++) {
    let query = supabase
      .from("articles")
      .select("id")
      .eq("slug", candidate);
    if (excludeArticleId) {
      query = query.neq("id", excludeArticleId);
    }
    const { data: clash } = await query.limit(1).maybeSingle();
    if (!clash) {
      return candidate;
    }
    const suffix = Math.random().toString(36).slice(2, 6);
    candidate = `${cleanBase}-${suffix}`;
  }

  return `${cleanBase}-${Date.now().toString(36)}`;
}

async function resolveUniqueTranslationSlug(
  supabase: Awaited<ReturnType<typeof getAdminDbClient>>,
  locale: "te" | "en",
  baseCandidate: string,
  articleId: string
): Promise<string> {
  const cleanBase =
    baseCandidate.trim() || `news-${articleId.slice(0, 8)}-${locale}`;
  let candidate = cleanBase;

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: clash } = await supabase
      .from("article_translations")
      .select("id")
      .eq("locale", locale)
      .eq("slug", candidate)
      .neq("article_id", articleId)
      .limit(1)
      .maybeSingle();

    if (!clash) {
      return candidate;
    }

    const suffix =
      attempt === 0
        ? articleId.slice(0, 6)
        : Math.random().toString(36).slice(2, 6);
    candidate = `${cleanBase}-${suffix}`;
  }

  return `${cleanBase}-${Date.now().toString(36)}`;
}

export async function saveOwnerArticleAction(
  payload: OwnerArticlePayload
): Promise<AdminActionResult> {
  try {
    const { profile } = await requireOwner();

    const parsedBase = ownerArticleBaseSchema.safeParse(payload);
    if (!parsedBase.success) {
      return {
        status: "error",
        message:
          parsedBase.error.issues[0]?.message ||
          "Please check the article fields.",
      };
    }

    const data = parsedBase.data;

    if (data.intent === "published") {
      const teCheck = ownerTranslationStrict.safeParse(data.te);
      if (!teCheck.success) {
        return {
          status: "error",
          message: `Telugu edition: ${teCheck.error.issues[0]?.message}`,
        };
      }
    } else if (
      data.te.title.trim().length < 2 &&
      (data.en?.title.trim().length ?? 0) < 2
    ) {
      return {
        status: "error",
        message:
          "Provide a Telugu headline (minimum 2 characters).",
      };
    }

    const targetStatus: ArticleStatus = data.intent;
    const youtubeVideoId = data.youtubeUrl
      ? extractYouTubeId(data.youtubeUrl)
      : null;
    const nowIso = new Date().toISOString();

    const supabase = await getAdminDbClient();
    let articleId = data.articleId || "";
    let baseSlug = "";
    let existingTeSlug: string | null = null;
    let existingEnSlug: string | null = null;

    const resolvedFeaturedImageUrl = data.featuredImageUrl.trim() || null;
    let resolvedFeaturedMediaId: string | null = resolvedFeaturedImageUrl
      ? data.featuredMediaId.trim() || null
      : null;

    if (resolvedFeaturedImageUrl && !resolvedFeaturedMediaId) {
      const { data: matchedMedia } = await supabase
        .from("media")
        .select("id")
        .eq("public_url", resolvedFeaturedImageUrl)
        .limit(1)
        .maybeSingle();
      if (matchedMedia?.id) {
        resolvedFeaturedMediaId = matchedMedia.id as string;
      }
    }

    if (!articleId) {
      const generatedSlug = generateArticleSlug(
        data.te.title || data.en?.title || ""
      );
      baseSlug = await resolveUniqueArticleSlug(supabase, generatedSlug);

      const { data: inserted, error: insertError } = await supabase
        .from("articles")
        .insert({
          slug: baseSlug,
          author_id: profile.id,
          category_id: data.categoryId,
          district_id: data.districtId || null,
          featured_media_id: resolvedFeaturedMediaId,
          featured_image_url: resolvedFeaturedImageUrl,
          youtube_video_id: youtubeVideoId,
          status: targetStatus,
          is_breaking: data.isBreaking,
          is_lead: data.isLead,
          is_supporting: data.isSupporting,
          is_featured: data.isLead || data.isSupporting,
          reviewed_by:
            targetStatus === "approved" || targetStatus === "published"
              ? profile.id
              : null,
          reviewed_at:
            targetStatus === "approved" || targetStatus === "published"
              ? nowIso
              : null,
          published_by: targetStatus === "published" ? profile.id : null,
          published_at: targetStatus === "published" ? nowIso : null,
        })
        .select("id, slug")
        .single();

      if (insertError || !inserted) {
        return {
          status: "error",
          message: formatAdminError(insertError, "Unable to create article."),
        };
      }

      articleId = inserted.id as string;
      baseSlug = inserted.slug as string;
    } else {
      const { data: existing, error: fetchError } = await supabase
        .from("articles")
        .select(
          `
          id,
          slug,
          published_at,
          article_translations ( locale, slug )
        `
        )
        .eq("id", articleId)
        .maybeSingle();

      if (fetchError || !existing) {
        return {
          status: "error",
          message: formatAdminError(fetchError, "Article not found."),
        };
      }

      baseSlug = existing.slug as string;
      const existingTranslations =
        (existing.article_translations as Array<{
          locale: string;
          slug: string | null;
        }> | null) ?? [];
      existingTeSlug =
        existingTranslations.find((t) => t.locale === "te")?.slug ?? null;
      existingEnSlug =
        existingTranslations.find((t) => t.locale === "en")?.slug ?? null;

      const existingPublishedMs = existing.published_at
        ? new Date(existing.published_at as string).getTime()
        : Number.NaN;
      const resolvedPublishedAt =
        !Number.isNaN(existingPublishedMs) && existingPublishedMs <= Date.now()
          ? (existing.published_at as string)
          : nowIso;

      const { data: updatedArticle, error: updateError } = await supabase
        .from("articles")
        .update({
          category_id: data.categoryId,
          district_id: data.districtId || null,
          featured_media_id: resolvedFeaturedMediaId,
          featured_image_url: resolvedFeaturedImageUrl,
          youtube_video_id: youtubeVideoId,
          status: targetStatus,
          is_breaking: data.isBreaking,
          is_lead: data.isLead,
          is_supporting: data.isSupporting,
          is_featured: data.isLead || data.isSupporting,
          ...(targetStatus === "approved" || targetStatus === "published"
            ? { reviewed_by: profile.id, reviewed_at: nowIso }
            : {}),
          ...(targetStatus === "published"
            ? {
                published_by: profile.id,
                published_at: resolvedPublishedAt,
                scheduled_for: null,
              }
            : {}),
        })
        .eq("id", articleId)
        .select("id, slug")
        .single();

      if (updateError || !updatedArticle) {
        return {
          status: "error",
          message: formatAdminError(
            updateError,
            "Unable to update article. Zero records were modified."
          ),
        };
      }

      baseSlug = updatedArticle.slug as string;
    }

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
      targetStatus === "published" ||
      data.te.title ||
      data.te.subtitle ||
      data.te.summary ||
      data.te.content
    ) {
      const safeTeSlug = await resolveUniqueTranslationSlug(
        supabase,
        "te",
        existingTeSlug || `${baseSlug}-te`,
        articleId
      );
      const derivedTeSummary =
        deriveArticleSummary(data.te.content, data.te.subtitle) || null;
      translationsToUpsert.push({
        article_id: articleId,
        locale: "te",
        slug: safeTeSlug,
        title: data.te.title || data.en?.title || baseSlug,
        subtitle: data.te.subtitle || null,
        summary: derivedTeSummary,
        content: data.te.content || "",
      });
    }

    if (
      data.en &&
      (data.en.title || data.en.subtitle || data.en.summary || data.en.content)
    ) {
      const safeEnSlug = await resolveUniqueTranslationSlug(
        supabase,
        "en",
        existingEnSlug || `${baseSlug}-en`,
        articleId
      );
      const derivedEnSummary =
        deriveArticleSummary(data.en.content, data.en.subtitle) || null;
      translationsToUpsert.push({
        article_id: articleId,
        locale: "en",
        slug: safeEnSlug,
        title: data.en.title || data.te.title,
        subtitle: data.en.subtitle || null,
        summary: derivedEnSummary,
        content: data.en.content || "",
      });
    }

    if (translationsToUpsert.length > 0) {
      const { data: savedTranslations, error: transError } = await supabase
        .from("article_translations")
        .upsert(translationsToUpsert, { onConflict: "article_id,locale" })
        .select("id");

      if (transError || !savedTranslations || savedTranslations.length === 0) {
        return {
          status: "error",
          message: formatAdminError(
            transError,
            "Unable to save article translations."
          ),
        };
      }
    }

    const mediaIds = Array.from(
      new Set([
        ...data.galleryMediaIds,
        ...(resolvedFeaturedMediaId ? [resolvedFeaturedMediaId] : []),
      ])
    );

    if (mediaIds.length > 0) {
      const { error: mediaLinkError } = await supabase
        .from("media")
        .update({ article_id: articleId })
        .in("id", mediaIds);
      if (mediaLinkError) {
        console.error(
          "[admin/saveOwnerArticleAction] Media association warning:",
          mediaLinkError
        );
      }
    }

    // Detach any media rows removed from featured or gallery slots
    const { data: linkedMediaRows } = await supabase
      .from("media")
      .select("id")
      .eq("article_id", articleId);

    const staleMediaIds = (linkedMediaRows ?? [])
      .map((row) => row.id as string)
      .filter((id) => !mediaIds.includes(id));

    if (staleMediaIds.length > 0) {
      await supabase
        .from("media")
        .update({ article_id: null })
        .in("id", staleMediaIds);
    }

    await insertAdminAuditLog(
      profile.id,
      data.articleId ? "owner.article_updated" : "owner.article_created",
      "article",
      articleId,
      {
        status: targetStatus,
        featured_image_url: resolvedFeaturedImageUrl,
      }
    );

    revalidateEditorialPaths({
      articleId,
      slugs: [
        baseSlug,
        existingTeSlug,
        existingEnSlug,
        ...translationsToUpsert.map((t) => t.slug),
      ],
    });

    return {
      status: "success",
      articleId,
      message:
        targetStatus === "published"
          ? "Article saved and published live."
          : targetStatus === "approved"
            ? "Article saved as Approved."
            : "Article draft saved.",
    };
  } catch (err) {
    if (isNextRedirectError(err)) {
      throw err;
    }
    console.error("[admin/saveOwnerArticleAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error saving owner article."),
    };
  }
}
