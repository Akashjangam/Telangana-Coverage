import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArticleEditorForm,
  type ArticleEditorInitialData,
} from "@/components/reporter/ArticleEditorForm";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { requireActiveReporter } from "@/lib/auth/guards";
import { deriveSuggestedPriorityFromFlags } from "@/lib/editorial/priority";
import { createClient } from "@/lib/supabase/server";
import type { ArticleStatus, MediaItem } from "@/types/database";

export default async function EditReporterArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await requireActiveReporter();
  const { id } = await params;

  const supabase = await createClient();

  const { data: article, error } = await supabase
    .from("articles")
    .select(
      `
      id,
      author_id,
      category_id,
      district_id,
      featured_media_id,
      featured_image_url,
      youtube_video_id,
      status,
      is_breaking,
      is_featured,
      is_lead,
      is_supporting
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !article || article.author_id !== profile.id) {
    notFound();
  }

  const [districts, categories, translationsRes, mediaRes, reviewsRes] =
    await Promise.all([
      getActiveDistricts(),
      getActiveCategories(),
      supabase
        .from("article_translations")
        .select("locale, title, subtitle, summary, content")
        .eq("article_id", article.id),
      supabase
        .from("media")
        .select("*")
        .eq("article_id", article.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("article_reviews")
        .select("decision, comments, created_at")
        .eq("article_id", article.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const teRow = translationsRes.data?.find((t) => t.locale === "te");
  const enRow = translationsRes.data?.find((t) => t.locale === "en");

  const galleryMedia = ((mediaRes.data as MediaItem[] | null) ?? [])
    .filter((m) => m.id !== article.featured_media_id)
    .map((m) => ({
      id: m.id,
      url: m.public_url,
      fileName: m.file_name,
    }));

  const initialData: ArticleEditorInitialData = {
    id: article.id as string,
    status: article.status as ArticleStatus,
    categoryId: article.category_id as string,
    districtId: (article.district_id as string | null) ?? "",
    featuredImageUrl: (article.featured_image_url as string | null) ?? "",
    featuredMediaId: (article.featured_media_id as string | null) ?? "",
    galleryMedia,
    youtubeUrl: (article.youtube_video_id as string | null) ?? "",
    suggestedPriority: deriveSuggestedPriorityFromFlags({
      isBreaking: Boolean(article.is_breaking),
      isFeatured: Boolean(article.is_featured),
      isLead: Boolean(article.is_lead),
      isSupporting: Boolean(article.is_supporting),
    }),
    te: {
      title: (teRow?.title as string | undefined) ?? "",
      subtitle: (teRow?.subtitle as string | null | undefined) ?? "",
      summary: (teRow?.summary as string | null | undefined) ?? "",
      content: (teRow?.content as string | undefined) ?? "",
    },
    en: {
      title: (enRow?.title as string | undefined) ?? "",
      subtitle: (enRow?.subtitle as string | null | undefined) ?? "",
      summary: (enRow?.summary as string | null | undefined) ?? "",
      content: (enRow?.content as string | undefined) ?? "",
    },
    latestReview: reviewsRes.data
      ? {
          decision: reviewsRes.data.decision as string,
          comments: (reviewsRes.data.comments as string | null) ?? null,
          createdAt: reviewsRes.data.created_at as string,
        }
      : null,
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <Link
          href="/reporter/articles"
          className="text-xs font-bold text-[#C8102E] hover:underline"
        >
          ← Back to My Articles
        </Link>
        <div className="mt-2 border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#121212] sm:text-2xl">
            {article.status === "published" || article.status === "approved"
              ? "Inspect Article"
              : "Edit Dispatch"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Status:{" "}
            <span className="font-bold uppercase text-[#121212]">
              {article.status}
            </span>
          </p>
        </div>
      </div>

      <ArticleEditorForm
        mode="edit"
        districts={districts}
        categories={categories}
        defaultDistrictId={profile.assigned_district_id}
        initialData={initialData}
      />
    </div>
  );
}
