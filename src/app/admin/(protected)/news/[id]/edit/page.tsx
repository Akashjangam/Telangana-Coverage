import Link from "next/link";
import { notFound } from "next/navigation";
import {
  OwnerArticleEditorForm,
  type OwnerArticleInitialData,
} from "@/components/admin/OwnerArticleEditorForm";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { requireOwner } from "@/lib/auth/guards";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ArticleStatus, MediaItem } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminEditNewsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;

  const supabase = isServiceRoleConfigured()
    ? createAdminClient()
    : await createClient();
  const { data: article, error } = await supabase
    .from("articles")
    .select(
      `
      id,
      category_id,
      district_id,
      featured_media_id,
      featured_image_url,
      youtube_video_id,
      status,
      is_breaking,
      is_lead,
      is_supporting
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !article) {
    notFound();
  }

  const [districts, categories, translationsRes, mediaRes] = await Promise.all([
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
  ]);

  const teRow = translationsRes.data?.find((t) => t.locale === "te");
  const enRow = translationsRes.data?.find((t) => t.locale === "en");

  const mediaRows = (mediaRes.data as MediaItem[] | null) ?? [];
  const featuredMediaRow = article.featured_media_id
    ? mediaRows.find((m) => m.id === article.featured_media_id)
    : undefined;
  const resolvedFeaturedImageUrl =
    (article.featured_image_url as string | null)?.trim() ||
    featuredMediaRow?.public_url ||
    "";

  const galleryMedia = mediaRows
    .filter(
      (m) =>
        m.id !== article.featured_media_id &&
        m.public_url !== resolvedFeaturedImageUrl
    )
    .map((m) => ({
      id: m.id,
      url: m.public_url,
      fileName: m.file_name,
    }));

  const initialData: OwnerArticleInitialData = {
    id: article.id as string,
    status: article.status as ArticleStatus,
    categoryId: article.category_id as string,
    districtId: (article.district_id as string | null) ?? "",
    featuredImageUrl: resolvedFeaturedImageUrl,
    featuredMediaId: (article.featured_media_id as string | null) ?? "",
    galleryMedia,
    youtubeUrl: (article.youtube_video_id as string | null) ?? "",
    isBreaking: Boolean(article.is_breaking),
    isLead: Boolean(article.is_lead),
    isSupporting: Boolean(article.is_supporting),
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
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <Link
          href="/admin/news"
          className="text-xs font-bold text-[#C8102E] hover:underline"
        >
          ← Back to News Management
        </Link>
        <div className="mt-2 border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Edit Bilingual Article (Owner)
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Current Status:{" "}
            <span className="font-bold uppercase text-[#121212]">
              {article.status}
            </span>
          </p>
        </div>
      </div>

      <OwnerArticleEditorForm
        key={initialData.id}
        mode="edit"
        districts={districts}
        categories={categories}
        initialData={initialData}
      />
    </div>
  );
}
