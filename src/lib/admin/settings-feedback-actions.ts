"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionResult } from "@/lib/admin/actions";
import { formatAdminError } from "@/lib/admin/error-utils";
import { requireOwner } from "@/lib/auth/guards";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FeedbackStatus } from "@/types/database";

const optionalUrl = z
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

const updateFeedbackStatusSchema = z.object({
  feedbackId: z.string().uuid("Invalid feedback ID."),
  status: z.enum(["new", "reviewed", "archived"]),
});

const siteSettingsSchema = z.object({
  brandNameEn: z
    .string()
    .trim()
    .min(2, "English brand name is required.")
    .max(120),
  brandNameTe: z
    .string()
    .trim()
    .min(2, "Telugu brand name is required.")
    .max(120),
  tagline: z.string().trim().max(200).optional().default(""),
  logoUrl: optionalUrl.optional().default(""),
  contactEmail: z
    .string()
    .trim()
    .email("Please enter a valid contact email.")
    .optional()
    .or(z.literal("")),
  contactPhone: z.string().trim().max(30).optional().default(""),
  officeAddress: z.string().trim().max(300).optional().default(""),
  youtubeChannelUrl: optionalUrl.optional().default(""),
  facebookUrl: optionalUrl.optional().default(""),
  twitterUrl: optionalUrl.optional().default(""),
  instagramUrl: optionalUrl.optional().default(""),
  defaultSeoTitleTe: z.string().trim().max(160).optional().default(""),
  defaultSeoTitleEn: z.string().trim().max(160).optional().default(""),
  defaultSeoDescriptionTe: z.string().trim().max(320).optional().default(""),
  defaultSeoDescriptionEn: z.string().trim().max(320).optional().default(""),
  footerAboutTe: z.string().trim().max(600).optional().default(""),
  footerAboutEn: z.string().trim().max(600).optional().default(""),
});

export type SiteSettingsPayload = z.input<typeof siteSettingsSchema>;

const ownerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  fullNameTe: z
    .string()
    .trim()
    .max(120, "Telugu name must be 120 characters or fewer.")
    .optional()
    .default(""),
  designation: z
    .string()
    .trim()
    .max(120, "Designation must be 120 characters or fewer.")
    .optional()
    .default(""),
  avatarUrl: optionalUrl.optional().default(""),
});

export type OwnerProfilePayload = z.input<typeof ownerProfileSchema>;

async function getSettingsDbClient() {
  return isServiceRoleConfigured() ? createAdminClient() : await createClient();
}

async function logSettingsFeedbackAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {}
) {
  try {
    const supabase = await getSettingsDbClient();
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

export async function updateFeedbackStatusAction(input: {
  feedbackId: string;
  status: FeedbackStatus;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = updateFeedbackStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid feedback status request.",
    };
  }

  const { feedbackId, status } = parsed.data;
  const nowIso = new Date().toISOString();

  try {
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("feedback")
      .select("status")
      .eq("id", feedbackId)
      .maybeSingle();

    const { error } = await supabase
      .from("feedback")
      .update({
        status,
        is_resolved: status !== "new",
        resolved_by: status !== "new" ? owner.id : null,
        resolved_at: status !== "new" ? nowIso : null,
      })
      .eq("id", feedbackId);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update feedback status.",
      };
    }

    await logSettingsFeedbackAudit(
      owner.id,
      "feedback.status_updated",
      "feedback",
      feedbackId,
      {
        previous_status: existing?.status ?? "new",
        new_status: status,
      }
    );

    revalidatePath("/admin/feedback");
    revalidatePath("/admin/dashboard");
    return {
      status: "success",
      message: `Feedback marked as ${status}.`,
    };
  } catch (err) {
    console.error("[admin/updateFeedbackStatusAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error updating feedback status."
      ),
    };
  }
}

export async function deleteFeedbackAction(
  feedbackId: string
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  if (!z.string().uuid().safeParse(feedbackId).success) {
    return { status: "error", message: "Invalid feedback ID." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("feedback")
      .delete()
      .eq("id", feedbackId);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to delete feedback.",
      };
    }

    await logSettingsFeedbackAudit(
      owner.id,
      "feedback.deleted",
      "feedback",
      feedbackId
    );

    revalidatePath("/admin/feedback");
    revalidatePath("/admin/dashboard");
    return { status: "success", message: "Feedback entry deleted." };
  } catch (err) {
    console.error("[admin/deleteFeedbackAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error deleting feedback."),
    };
  }
}

export async function updateSiteSettingsAction(
  payload: SiteSettingsPayload
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = siteSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please check the website settings fields.",
    };
  }

  const data = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("site_settings").upsert(
      {
        id: 1,
        brand_name_en: data.brandNameEn,
        brand_name_te: data.brandNameTe,
        tagline: data.tagline || "",
        logo_url: data.logoUrl || null,
        contact_email: data.contactEmail || null,
        contact_phone: data.contactPhone || null,
        office_address: data.officeAddress || null,
        youtube_channel_url: data.youtubeChannelUrl || null,
        facebook_url: data.facebookUrl || null,
        twitter_url: data.twitterUrl || null,
        instagram_url: data.instagramUrl || null,
        default_seo_title_te: data.defaultSeoTitleTe || null,
        default_seo_title_en: data.defaultSeoTitleEn || null,
        default_seo_description_te: data.defaultSeoDescriptionTe || null,
        default_seo_description_en: data.defaultSeoDescriptionEn || null,
        footer_about_te: data.footerAboutTe || null,
        footer_about_en: data.footerAboutEn || null,
      },
      { onConflict: "id" }
    );

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update site settings.",
      };
    }

    await logSettingsFeedbackAudit(
      owner.id,
      "settings.updated",
      "site_settings",
      null,
      { brand_name_en: data.brandNameEn }
    );

    invalidatePublicTag(CACHE_TAGS.siteSettings);
    revalidatePath("/admin/settings");
    revalidatePath("/te", "layout");
    revalidatePath("/en", "layout");

    return {
      status: "success",
      message: "Website settings saved successfully.",
    };
  } catch (err) {
    console.error("[admin/updateSiteSettingsAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error updating website settings."
      ),
    };
  }
}

export async function updateOwnerProfileAction(
  payload: OwnerProfilePayload
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = ownerProfileSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please review the Editor-in-Chief profile fields.",
    };
  }

  const data = parsed.data;
  const resolvedAvatarUrl = data.avatarUrl.trim() || null;
  const resolvedFullNameTe = data.fullNameTe.trim() || null;
  const resolvedDesignation = data.designation.trim() || null;

  try {
    const supabase = await getSettingsDbClient();
    let designationWarning = false;

    const { data: updatedRow, error } = await supabase
      .from("profiles")
      .update({
        full_name: data.fullName,
        full_name_te: resolvedFullNameTe,
        designation: resolvedDesignation,
        avatar_url: resolvedAvatarUrl,
      })
      .eq("id", owner.id)
      .select("id")
      .single();

    if (error) {
      const msgLower = (error.message ?? "").toLowerCase();
      if (
        error.code === "42703" ||
        error.code === "PGRST204" ||
        msgLower.includes("designation")
      ) {
        const { data: fallbackRow, error: fallbackError } = await supabase
          .from("profiles")
          .update({
            full_name: data.fullName,
            full_name_te: resolvedFullNameTe,
            avatar_url: resolvedAvatarUrl,
          })
          .eq("id", owner.id)
          .select("id")
          .single();

        if (fallbackError || !fallbackRow) {
          return {
            status: "error",
            message: formatAdminError(
              fallbackError,
              "Unable to update Editor-in-Chief profile."
            ),
          };
        }

        designationWarning = true;
      } else {
        return {
          status: "error",
          message: formatAdminError(
            error,
            "Unable to update Editor-in-Chief profile."
          ),
        };
      }
    } else if (!updatedRow) {
      return {
        status: "error",
        message: "Unable to update Editor-in-Chief profile.",
      };
    }

    await logSettingsFeedbackAudit(
      owner.id,
      "owner_profile.updated",
      "profile",
      owner.id,
      {
        full_name: data.fullName,
        full_name_te: resolvedFullNameTe,
        designation: resolvedDesignation,
        avatar_url: resolvedAvatarUrl,
      }
    );

    invalidatePublicTag(CACHE_TAGS.articles);
    revalidatePath("/admin", "layout");
    revalidatePath("/admin/settings");
    revalidatePath("/te", "layout");
    revalidatePath("/en", "layout");
    revalidatePath("/te");
    revalidatePath("/en");
    revalidatePath("/[locale]/news/[slug]", "page");

    return {
      status: "success",
      message: designationWarning
        ? "Name and photo updated! (Run migration 000015 on Supabase to persist Designation.)"
        : "Editor-in-Chief profile updated successfully.",
    };
  } catch (err) {
    console.error("[admin/updateOwnerProfileAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error updating Editor-in-Chief profile."
      ),
    };
  }
}
