"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionResult } from "@/lib/admin/actions";
import { formatAdminError } from "@/lib/admin/error-utils";
import { requireOwner } from "@/lib/auth/guards";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import {
  deleteCloudinaryAsset,
  formatUploadError,
  isCloudinarySignedConfigured,
} from "@/lib/cloudinary/server";
import {
  createAdminClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const optionalUuid = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        val
      ),
    "Invalid identifier."
  );

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const createReporterSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(128)
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      "Password must include at least one letter and one number."
    ),
  assignedDistrictId: optionalUuid.optional().default(""),
  phone: z.string().trim().max(20).optional().default(""),
});

const updateReporterSchema = z.object({
  reporterId: z.string().uuid("Invalid reporter ID."),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120),
  fullNameTe: z.string().trim().max(120).optional().default(""),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        val.startsWith("/"),
      "Avatar must be a valid http(s) URL or relative path."
    )
    .optional()
    .default(""),
  assignedDistrictId: optionalUuid.optional().default(""),
  phone: z.string().trim().max(20).optional().default(""),
  isActive: z.boolean(),
});

const toggleReporterActiveSchema = z.object({
  reporterId: z.string().uuid("Invalid reporter ID."),
  isActive: z.boolean(),
});

const saveCategorySchema = z.object({
  id: optionalUuid.optional().default(""),
  nameEn: z.string().trim().min(2, "English name is required.").max(100),
  nameTe: z.string().trim().min(2, "Telugu name is required.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug must use lowercase letters, numbers, and hyphens."),
  displayOrder: z.number().int().min(0).max(999),
  isActive: z.boolean(),
});

const updateDistrictSchema = z.object({
  id: z.string().uuid("Invalid district ID."),
  nameEn: z.string().trim().min(2, "English name is required.").max(100),
  nameTe: z.string().trim().min(2, "Telugu name is required.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug must use lowercase letters, numbers, and hyphens."),
  displayOrder: z.number().int().min(0).max(999),
  isActive: z.boolean(),
});

async function logGovernanceAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    const client = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    await client.from("audit_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch {
    // Non-blocking audit logging
  }
}

function revalidateGovernancePaths() {
  invalidatePublicTag(CACHE_TAGS.taxonomy);
  invalidatePublicTag(CACHE_TAGS.articles);
  invalidatePublicTag(CACHE_TAGS.mediaAds);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/reporters");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/districts");
  revalidatePath("/admin/media");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/te", "layout");
  revalidatePath("/en", "layout");
  revalidatePath("/te/districts");
  revalidatePath("/en/districts");
}

function revalidateReporterPaths() {
  invalidatePublicTag(CACHE_TAGS.articles);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/reporters");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/reporter/profile");
  revalidatePath("/reporter/dashboard");
  revalidatePath("/te", "layout");
  revalidatePath("/en", "layout");
  revalidatePath("/te");
  revalidatePath("/en");
  revalidatePath("/[locale]/news/[slug]", "page");
}

function isEmailAlreadyExistsError(
  error: { status?: number; code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();

  if (code === "email_exists" || code === "user_already_exists") {
    return true;
  }

  if (error.status === 409) {
    return true;
  }

  if (
    message.includes("already registered") ||
    message.includes("already exists") ||
    message.includes("email already")
  ) {
    return true;
  }

  if (error.status === 422 && (code === "conflict" || message.includes("exists"))) {
    return true;
  }

  return false;
}

async function findAuthUserByEmail(
  adminClient: ReturnType<typeof createAdminClient>,
  normalizedEmail: string
) {
  const perPage = 1000;
  const maxPages = 20;

  for (let page = 1; page <= maxPages; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      return { user: null, error };
    }

    const users = data?.users ?? [];
    const matched =
      users.find(
        (candidate) =>
          (candidate.email ?? "").trim().toLowerCase() === normalizedEmail
      ) ?? null;

    if (matched || users.length < perPage) {
      return { user: matched, error: null };
    }
  }

  return { user: null, error: null };
}

export async function createReporterAccountAction(input: {
  fullName: string;
  email: string;
  password: string;
  assignedDistrictId?: string;
  phone?: string;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = createReporterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please check the reporter provisioning fields.",
    };
  }

  const { fullName, email, password, assignedDistrictId, phone } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();
  const resolvedDistrictId = assignedDistrictId ? assignedDistrictId : null;
  const resolvedPhone = phone ? phone : null;

  if (!isServiceRoleConfigured()) {
    return {
      status: "error",
      message:
        "Server configuration error: SUPABASE_SERVICE_ROLE_KEY is missing or placeholder. Set it in your environment variables before provisioning reporters.",
    };
  }

  try {
    const adminClient = createAdminClient();

    if (resolvedDistrictId) {
      const { data: districtRow, error: districtError } = await adminClient
        .from("districts")
        .select("id")
        .eq("id", resolvedDistrictId)
        .maybeSingle();

      if (districtError) {
        console.error(
          "[admin/createReporterAccountAction] District validation failed:",
          districtError
        );
        return {
          status: "error",
          message:
            districtError.message || "Unable to verify selected district.",
        };
      }

      if (!districtRow) {
        return {
          status: "error",
          message: "Selected district does not exist.",
        };
      }
    }

    const { data: existingByEmail, error: emailLookupError } = await adminClient
      .from("profiles")
      .select("id, role, is_active")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (emailLookupError) {
      console.error(
        "[admin/createReporterAccountAction] Email profile lookup failed:",
        emailLookupError
      );
      return {
        status: "error",
        message:
          emailLookupError.message || "Unable to check existing user profiles.",
      };
    }

    if (existingByEmail) {
      if (existingByEmail.role === "owner") {
        return {
          status: "error",
          message: "Cannot overwrite an owner account as a reporter.",
        };
      }
      return {
        status: "error",
        message: existingByEmail.is_active
          ? "A user with this email already exists."
          : "A user with this email already exists (currently deactivated). Use Edit in the Reporters table to reactivate them.",
      };
    }

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, role: "reporter" },
      });

    let userId: string;
    let isExistingAuthUser = false;

    if (createError || !created.user) {
      if (
        createError &&
        (createError.status === 401 ||
          createError.status === 403 ||
          createError.code === "not_admin")
      ) {
        console.error(
          "[admin/createReporterAccountAction] Service role permission error:",
          createError
        );
        return {
          status: "error",
          message:
            "Supabase Auth admin permission denied. Verify SUPABASE_SERVICE_ROLE_KEY is set to the service_role key (not the anon key).",
        };
      }

      if (!isEmailAlreadyExistsError(createError)) {
        console.error(
          "[admin/createReporterAccountAction] Auth user error:",
          createError
        );
        return {
          status: "error",
          message:
            createError?.message ||
            "Unable to create Supabase Auth user. Verify SUPABASE_SERVICE_ROLE_KEY.",
        };
      }

      const { user: existingUser, error: listError } =
        await findAuthUserByEmail(adminClient, normalizedEmail);

      if (listError) {
        console.error(
          "[admin/createReporterAccountAction] Failed to list auth users:",
          listError
        );
        return {
          status: "error",
          message:
            listError.message ||
            "Unable to look up existing user in Supabase Auth.",
        };
      }

      if (!existingUser) {
        return {
          status: "error",
          message: "A user with this email already exists.",
        };
      }

      const { data: existingProfile, error: profileLookupError } =
        await adminClient
          .from("profiles")
          .select("id, role, is_active")
          .eq("id", existingUser.id)
          .maybeSingle();

      if (profileLookupError) {
        console.error(
          "[admin/createReporterAccountAction] Profile lookup failed:",
          profileLookupError
        );
        return {
          status: "error",
          message:
            profileLookupError.message ||
            "Unable to verify existing user profile.",
        };
      }

      if (existingProfile?.role === "owner") {
        return {
          status: "error",
          message: "Cannot overwrite an owner account as a reporter.",
        };
      }

      if (existingProfile) {
        return {
          status: "error",
          message: existingProfile.is_active
            ? "A user with this email already exists."
            : "A user with this email already exists (currently deactivated). Use Edit in the Reporters table to reactivate them.",
        };
      }

      // Link orphaned auth user (auth.users row exists with no public.profiles row)
      const { error: updateAuthError } =
        await adminClient.auth.admin.updateUserById(existingUser.id, {
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName, role: "reporter" },
        });

      if (updateAuthError) {
        console.error(
          "[admin/createReporterAccountAction] Existing auth user update failed:",
          updateAuthError
        );
        return {
          status: "error",
          message:
            updateAuthError.message ||
            "Unable to update credentials for existing user.",
        };
      }

      userId = existingUser.id;
      isExistingAuthUser = true;
    } else {
      userId = created.user.id;
    }

    // Upsert handles both fresh auth users (including on_auth_user_created trigger) and orphaned auth users
    const { error: profileError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: userId,
          email: normalizedEmail,
          full_name: fullName,
          role: "reporter",
          assigned_district_id: resolvedDistrictId,
          phone: resolvedPhone,
          is_active: true,
        },
        { onConflict: "id" }
      );

    if (profileError) {
      console.error(
        "[admin/createReporterAccountAction] Profile upsert failed:",
        profileError
      );
      if (!isExistingAuthUser) {
        try {
          await adminClient.auth.admin.deleteUser(userId);
        } catch (cleanupErr) {
          console.error(
            "[admin/createReporterAccountAction] Orphaned auth user cleanup failed:",
            cleanupErr
          );
        }
      }
      return {
        status: "error",
        message:
          profileError.code === "23505"
            ? "A user with this email already exists."
            : profileError.message ||
              (isExistingAuthUser
                ? "Unable to link existing user profile as reporter."
                : "Auth user creation rolled back because profile insert failed."),
      };
    }

    await logGovernanceAudit(
      owner.id,
      isExistingAuthUser ? "reporter.provisioned_existing" : "reporter.created",
      "profile",
      userId,
      {
        email: normalizedEmail,
        full_name: fullName,
        assigned_district_id: resolvedDistrictId,
        new_status: "active",
        existing_auth_user: isExistingAuthUser,
      }
    );

    revalidateReporterPaths();

    return {
      status: "success",
      message: isExistingAuthUser
        ? `Existing user ${fullName} (${normalizedEmail}) linked and provisioned as a reporter.`
        : `Reporter account provisioned for ${fullName} (${normalizedEmail}).`,
    };
  } catch (err) {
    console.error("[admin/createReporterAccountAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error provisioning reporter account."
      ),
    };
  }
}

export async function updateReporterAccountAction(input: {
  reporterId: string;
  fullName: string;
  fullNameTe?: string;
  avatarUrl?: string;
  assignedDistrictId?: string;
  phone?: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = updateReporterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid reporter update fields.",
    };
  }

  const {
    reporterId,
    fullName,
    fullNameTe,
    avatarUrl,
    assignedDistrictId,
    phone,
    isActive,
  } = parsed.data;
  const resolvedDistrictId = assignedDistrictId ? assignedDistrictId : null;
  const resolvedPhone = phone ? phone : null;
  const resolvedFullNameTe = fullNameTe ? fullNameTe : null;
  const resolvedAvatarUrl = avatarUrl ? avatarUrl : null;

  if (!isServiceRoleConfigured()) {
    return {
      status: "error",
      message:
        "Server configuration error: SUPABASE_SERVICE_ROLE_KEY is missing or placeholder. Set it in your environment variables before updating reporters.",
    };
  }

  try {
    const adminClient = createAdminClient();

    if (resolvedDistrictId) {
      const { data: districtRow, error: districtError } = await adminClient
        .from("districts")
        .select("id")
        .eq("id", resolvedDistrictId)
        .maybeSingle();

      if (districtError) {
        console.error(
          "[admin/updateReporterAccountAction] District validation failed:",
          districtError
        );
        return {
          status: "error",
          message:
            districtError.message || "Unable to verify selected district.",
        };
      }

      if (!districtRow) {
        return {
          status: "error",
          message: "Selected district does not exist.",
        };
      }
    }

    const { data: target, error: fetchError } = await adminClient
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", reporterId)
      .maybeSingle();

    if (fetchError) {
      console.error(
        "[admin/updateReporterAccountAction] Profile fetch failed:",
        fetchError
      );
      return {
        status: "error",
        message: fetchError.message || "Unable to load reporter profile.",
      };
    }

    if (!target) {
      return { status: "error", message: "Reporter profile not found." };
    }

    if (target.role === "owner") {
      return {
        status: "error",
        message: "Guardrail: Owner accounts cannot be modified here.",
      };
    }

    const { data: updatedProfile, error: updateError } = await adminClient
      .from("profiles")
      .update({
        full_name: fullName,
        full_name_te: resolvedFullNameTe,
        avatar_url: resolvedAvatarUrl,
        assigned_district_id: resolvedDistrictId,
        phone: resolvedPhone,
        is_active: isActive,
      })
      .eq("id", reporterId)
      .eq("role", "reporter")
      .select("id")
      .single();

    if (updateError || !updatedProfile) {
      console.error(
        "[admin/updateReporterAccountAction] Profile update failed:",
        updateError
      );
      return {
        status: "error",
        message: updateError?.message || "Unable to update reporter profile.",
      };
    }

    await logGovernanceAudit(
      owner.id,
      "reporter.updated",
      "profile",
      reporterId,
      {
        previous_status: target.is_active ? "active" : "deactivated",
        new_status: isActive ? "active" : "deactivated",
        assigned_district_id: resolvedDistrictId,
      }
    );

    revalidateReporterPaths();

    return {
      status: "success",
      message: `Updated ${fullName} (${isActive ? "Active" : "Deactivated"}).`,
    };
  } catch (err) {
    console.error("[admin/updateReporterAccountAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error updating reporter account."
      ),
    };
  }
}

export async function toggleReporterActiveAction(input: {
  reporterId: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = toggleReporterActiveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Invalid reporter status toggle.",
    };
  }

  const { reporterId, isActive } = parsed.data;

  if (!isServiceRoleConfigured()) {
    return {
      status: "error",
      message:
        "Server configuration error: SUPABASE_SERVICE_ROLE_KEY is missing or placeholder. Set it in your environment variables before updating reporters.",
    };
  }

  try {
    const adminClient = createAdminClient();
    const { data: target, error: fetchError } = await adminClient
      .from("profiles")
      .select("id, full_name, role, is_active")
      .eq("id", reporterId)
      .maybeSingle();

    if (fetchError) {
      console.error(
        "[admin/toggleReporterActiveAction] Profile fetch failed:",
        fetchError
      );
      return {
        status: "error",
        message: fetchError.message || "Unable to load reporter profile.",
      };
    }

    if (!target) {
      return { status: "error", message: "Reporter profile not found." };
    }

    if (target.role === "owner") {
      return {
        status: "error",
        message: "Guardrail: Owner accounts cannot be modified here.",
      };
    }

    const { error: updateError } = await adminClient
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", reporterId)
      .eq("role", "reporter");

    if (updateError) {
      console.error(
        "[admin/toggleReporterActiveAction] Profile toggle failed:",
        updateError
      );
      return {
        status: "error",
        message: updateError.message || "Unable to update reporter status.",
      };
    }

    await logGovernanceAudit(
      owner.id,
      "reporter.status_toggled",
      "profile",
      reporterId,
      {
        previous_status: target.is_active ? "active" : "deactivated",
        new_status: isActive ? "active" : "deactivated",
      }
    );

    revalidateReporterPaths();

    return {
      status: "success",
      message: `${target.full_name} is now ${isActive ? "Active" : "Deactivated"}.`,
    };
  } catch (err) {
    console.error("[admin/toggleReporterActiveAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(
        err,
        "Unexpected error toggling reporter status."
      ),
    };
  }
}

export async function saveCategoryAction(input: {
  id?: string;
  nameEn: string;
  nameTe: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = saveCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Please check the category fields.",
    };
  }

  const { id, nameEn, nameTe, slug, displayOrder, isActive } = parsed.data;

  try {
    const supabase = await createClient();

    if (!id) {
      const { data: inserted, error } = await supabase
        .from("categories")
        .insert({
          name_en: nameEn,
          name_te: nameTe,
          slug,
          display_order: displayOrder,
          is_active: isActive,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          status: "error",
          message: error?.message || "Unable to create category.",
        };
      }

      await logGovernanceAudit(
        owner.id,
        "category.created",
        "category",
        inserted.id as string,
        { slug, new_status: isActive ? "active" : "disabled" }
      );

      revalidateGovernancePaths();
      return { status: "success", message: `Category "${nameEn}" created.` };
    }

    const { error } = await supabase
      .from("categories")
      .update({
        name_en: nameEn,
        name_te: nameTe,
        slug,
        display_order: displayOrder,
        is_active: isActive,
      })
      .eq("id", id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update category.",
      };
    }

    await logGovernanceAudit(owner.id, "category.updated", "category", id, {
      slug,
      new_status: isActive ? "active" : "disabled",
    });

    revalidateGovernancePaths();
    return { status: "success", message: `Category "${nameEn}" updated.` };
  } catch (err) {
    console.error("[admin/saveCategoryAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error saving category."),
    };
  }
}

export async function deleteCategoryAction(
  id: string
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  if (!z.string().uuid().safeParse(id).success) {
    return { status: "error", message: "Invalid category ID." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);

    if (error) {
      console.error("[admin/deleteCategoryAction] Delete error:", error);
      return {
        status: "error",
        message:
          error.code === "23503"
            ? "Cannot delete category while articles are assigned to it. Deactivate it instead."
            : formatAdminError(error, "Unable to delete category."),
      };
    }

    await logGovernanceAudit(owner.id, "category.deleted", "category", id);
    revalidateGovernancePaths();
    return { status: "success", message: "Category deleted." };
  } catch (err) {
    console.error("[admin/deleteCategoryAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error deleting category."),
    };
  }
}

export async function updateDistrictAction(input: {
  id: string;
  nameEn: string;
  nameTe: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  const parsed = updateDistrictSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message || "Please check the district fields.",
    };
  }

  const { id, nameEn, nameTe, slug, displayOrder, isActive } = parsed.data;

  try {
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("districts")
      .select("is_active")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase
      .from("districts")
      .update({
        name_en: nameEn,
        name_te: nameTe,
        slug,
        display_order: displayOrder,
        is_active: isActive,
      })
      .eq("id", id);

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update district.",
      };
    }

    await logGovernanceAudit(owner.id, "district.updated", "district", id, {
      slug,
      previous_status: existing?.is_active ? "active" : "disabled",
      new_status: isActive ? "active" : "disabled",
    });

    revalidateGovernancePaths();
    return { status: "success", message: `District "${nameEn}" updated.` };
  } catch (err) {
    console.error("[admin/updateDistrictAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error updating district."),
    };
  }
}

export async function deleteMediaAction(
  mediaId: string
): Promise<AdminActionResult> {
  const { profile: owner } = await requireOwner();

  if (!z.string().uuid().safeParse(mediaId).success) {
    return { status: "error", message: "Invalid media ID." };
  }

  try {
    const supabase = await createClient();
    const { data: mediaRow, error: fetchError } = await supabase
      .from("media")
      .select("id, file_name, storage_path, public_url, mime_type")
      .eq("id", mediaId)
      .maybeSingle();

    if (fetchError) {
      console.error("[admin/deleteMediaAction] Fetch error:", fetchError);
      return {
        status: "error",
        message: formatAdminError(fetchError, "Unable to look up media asset."),
      };
    }

    if (!mediaRow) {
      return { status: "error", message: "Media asset not found." };
    }

    const storagePath = mediaRow.storage_path as string;
    const publicUrl = mediaRow.public_url as string;
    const mimeType = String(mediaRow.mime_type ?? "");
    const isCloudinaryVideo =
      publicUrl.includes("/video/upload/") || mimeType.startsWith("video/");
    const isCloudinaryAsset =
      publicUrl.includes("res.cloudinary.com") ||
      storagePath.startsWith("telangana-coverage/");

    let remoteWarning = "";

    if (isCloudinaryAsset) {
      if (isCloudinarySignedConfigured()) {
        try {
          await deleteCloudinaryAsset(
            storagePath,
            isCloudinaryVideo ? "video" : "image"
          );
        } catch (cloudErr) {
          const reason = formatUploadError(cloudErr);
          console.error("[admin/deleteMediaAction] Cloudinary destroy warning:", reason);
          remoteWarning = ` (Cloudinary cleanup note: ${reason})`;
        }
      }
    } else {
      const bucket =
        publicUrl.includes("/ad-banners/") ||
        storagePath.startsWith("ad-banners/")
          ? "ad-banners"
          : "news-media";
      const cleanStoragePath = storagePath.replace(
        /^(news-media|ad-banners)\//,
        ""
      );
      const storageClient = isServiceRoleConfigured()
        ? createAdminClient()
        : supabase;
      const { error: removeError } = await storageClient.storage
        .from(bucket)
        .remove([cleanStoragePath]);
      if (removeError) {
        console.error("[admin/deleteMediaAction] Storage remove warning:", {
          bucket,
          cleanStoragePath,
          error: removeError,
        });
        remoteWarning = ` (Storage cleanup note: ${removeError.message})`;
      }
    }

    const { error: deleteError } = await supabase
      .from("media")
      .delete()
      .eq("id", mediaId);

    if (deleteError) {
      console.error("[admin/deleteMediaAction] DB delete error:", deleteError);
      return {
        status: "error",
        message: formatAdminError(deleteError, "Unable to delete media record."),
      };
    }

    await logGovernanceAudit(owner.id, "media.deleted", "media", mediaId, {
      file_name: mediaRow.file_name,
      provider: isCloudinaryAsset ? "cloudinary" : "supabase_storage",
    });

    revalidateGovernancePaths();
    return {
      status: "success",
      message: `Deleted "${mediaRow.file_name}"${remoteWarning}.`,
    };
  } catch (err) {
    console.error("[admin/deleteMediaAction] Unexpected error:", err);
    return {
      status: "error",
      message: formatAdminError(err, "Unexpected error deleting media asset."),
    };
  }
}
