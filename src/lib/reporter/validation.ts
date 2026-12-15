import { z } from "zod";
import { extractYouTubeId } from "@/lib/utils/youtube";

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

const optionalYouTubeUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || extractYouTubeId(val) !== null,
    "Please enter a valid YouTube URL or 11-character video ID."
  );

const draftTranslationSchema = z.object({
  title: z.string().trim().max(240, "Headline must be 240 characters or fewer."),
  subtitle: z
    .string()
    .trim()
    .max(300, "Subheadline must be 300 characters or fewer."),
  summary: z
    .string()
    .trim()
    .max(600, "Short summary must be 600 characters or fewer.")
    .optional()
    .default(""),
  content: z.string().trim().max(50000),
});

const submitTranslationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Headline must be at least 5 characters.")
    .max(240, "Headline must be 240 characters or fewer."),
  subtitle: z
    .string()
    .trim()
    .max(300, "Subheadline must be 300 characters or fewer."),
  summary: z
    .string()
    .trim()
    .max(600, "Short summary must be 600 characters or fewer.")
    .optional()
    .default(""),
  content: z
    .string()
    .trim()
    .min(50, "Full article content must be at least 50 characters.")
    .max(50000),
});

export const suggestedPrioritySchema = z
  .enum(["standard", "supporting", "lead", "breaking"])
  .optional()
  .default("standard");

export const reporterDraftSchema = z
  .object({
    articleId: optionalUuid.optional().default(""),
    intent: z.literal("draft"),
    categoryId: z.string().uuid("Please select a valid category."),
    districtId: optionalUuid.optional().default(""),
    suggestedPriority: suggestedPrioritySchema,
    featuredImageUrl: optionalUrlOrPath.optional().default(""),
    featuredMediaId: optionalUuid.optional().default(""),
    galleryMediaIds: z.array(z.string().uuid()).max(12).default([]),
    youtubeUrl: optionalYouTubeUrl.optional().default(""),
    te: draftTranslationSchema,
    en: draftTranslationSchema.optional(),
  })
  .refine(
    (data) =>
      data.te.title.length >= 2 || (data.en?.title.length ?? 0) >= 2,
    {
      message:
        "Please provide a Telugu headline (minimum 2 characters) to save a draft.",
      path: ["te", "title"],
    }
  );

export const reporterSubmitSchema = z.object({
  articleId: optionalUuid.optional().default(""),
  intent: z.literal("submit"),
  categoryId: z.string().uuid("Please select a valid category."),
  districtId: optionalUuid.optional().default(""),
  suggestedPriority: suggestedPrioritySchema,
  featuredImageUrl: optionalUrlOrPath.optional().default(""),
  featuredMediaId: optionalUuid.optional().default(""),
  galleryMediaIds: z.array(z.string().uuid()).max(12).default([]),
  youtubeUrl: optionalYouTubeUrl.optional().default(""),
  te: submitTranslationSchema,
  en: draftTranslationSchema.optional(),
});

export type ReporterArticlePayload =
  | z.input<typeof reporterDraftSchema>
  | z.input<typeof reporterSubmitSchema>;

export const reporterProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  full_name_te: z
    .string()
    .trim()
    .max(120, "Telugu name must be 120 characters or fewer.")
    .optional()
    .or(z.literal("")),
  avatar_url: optionalUrlOrPath.optional().default(""),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number must be 20 characters or fewer.")
    .optional()
    .or(z.literal("")),
  bio: z
    .string()
    .trim()
    .max(1000, "Bio must be 1000 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

/**
 * Generate a URL-safe, collision-resistant slug from a headline.
 */
export function generateArticleSlug(headline: string): string {
  const base = headline
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72)
    .replace(/^-|-$/g, "");

  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : `story-${Date.now()}-${suffix}`;
}
