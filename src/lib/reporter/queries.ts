import { createClient } from "@/lib/supabase/server";
import type { ArticleStatus } from "@/types/database";

export interface ReporterArticleListItem {
  id: string;
  slug: string;
  status: ArticleStatus;
  updated_at: string;
  published_at: string | null;
  categoryName: string;
  districtName: string | null;
  headlineEn: string;
  headlineTe: string;
}

export interface ReporterReviewItem {
  id: string;
  article_id: string;
  decision: string;
  comments: string | null;
  created_at: string;
  articleTitle: string;
}

export interface ReporterNotificationItem {
  id: string;
  title: string;
  message: string;
  article_id: string | null;
  is_read: boolean;
  created_at: string;
}

export const STATUS_BADGE_STYLES: Record<
  ArticleStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "border border-zinc-200 bg-[#F4F4F5] text-zinc-700",
  },
  pending_review: {
    label: "Pending Review",
    className: "bg-[#121212] text-white",
  },
  changes_requested: {
    label: "Changes Requested",
    className: "border border-amber-300 bg-amber-50 text-amber-900",
  },
  approved: {
    label: "Approved",
    className: "border border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  published: {
    label: "Published",
    className: "bg-emerald-600 text-white",
  },
  rejected: {
    label: "Rejected",
    className: "border border-[#C8102E]/30 bg-[#C8102E]/10 text-[#C8102E]",
  },
  archived: {
    label: "Archived",
    className: "border border-zinc-200 bg-zinc-100 text-zinc-600",
  },
};

interface RawReporterArticleRow {
  id: string;
  slug: string;
  status: ArticleStatus;
  updated_at: string;
  published_at: string | null;
  category: { name_en: string } | Array<{ name_en: string }> | null;
  district: { name_en: string } | Array<{ name_en: string }> | null;
  article_translations: Array<{ locale: string; title: string }> | null;
}

function pickName(
  rel: { name_en: string } | Array<{ name_en: string }> | null
): string | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0]?.name_en ?? null) : rel.name_en;
}

export async function getReporterArticles(
  authorId: string,
  statusFilter?: string
): Promise<ReporterArticleListItem[]> {
  try {
    const supabase = await createClient();
    let query = supabase
      .from("articles")
      .select(
        `
        id,
        slug,
        status,
        updated_at,
        published_at,
        category:categories!articles_category_id_fkey ( name_en ),
        district:districts!articles_district_id_fkey ( name_en ),
        article_translations ( locale, title )
      `
      )
      .eq("author_id", authorId)
      .order("updated_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error || !data) {
      return [];
    }

    return (data as unknown as RawReporterArticleRow[]).map((row) => {
      const enTitle =
        row.article_translations?.find((t) => t.locale === "en")?.title ?? "";
      const teTitle =
        row.article_translations?.find((t) => t.locale === "te")?.title ?? "";

      return {
        id: row.id,
        slug: row.slug,
        status: row.status,
        updated_at: row.updated_at,
        published_at: row.published_at,
        categoryName: pickName(row.category) ?? "Uncategorized",
        districtName: pickName(row.district),
        headlineEn: enTitle,
        headlineTe: teTitle,
      };
    });
  } catch {
    return [];
  }
}

export async function getReporterRecentReviews(
  authorId: string,
  limit = 6
): Promise<ReporterReviewItem[]> {
  try {
    const supabase = await createClient();
    const { data: ownArticles } = await supabase
      .from("articles")
      .select("id, slug, article_translations ( locale, title )")
      .eq("author_id", authorId);

    if (!ownArticles || ownArticles.length === 0) {
      return [];
    }

    const articleMap = new Map<string, string>();
    for (const art of ownArticles as Array<{
      id: string;
      slug: string;
      article_translations: Array<{ locale: string; title: string }> | null;
    }>) {
      const title =
        art.article_translations?.find((t) => t.locale === "en")?.title ||
        art.article_translations?.find((t) => t.locale === "te")?.title ||
        art.slug;
      articleMap.set(art.id, title);
    }

    const { data: reviews, error } = await supabase
      .from("article_reviews")
      .select("id, article_id, decision, comments, created_at")
      .in("article_id", Array.from(articleMap.keys()))
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !reviews) {
      return [];
    }

    return reviews.map((rev) => ({
      id: rev.id as string,
      article_id: rev.article_id as string,
      decision: rev.decision as string,
      comments: (rev.comments as string | null) ?? null,
      created_at: rev.created_at as string,
      articleTitle: articleMap.get(rev.article_id as string) ?? "Article",
    }));
  } catch {
    return [];
  }
}

export async function getReporterNotifications(
  userId: string
): Promise<ReporterNotificationItem[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("id, title, message, article_id, is_read, created_at")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !data) {
      return [];
    }

    return data as ReporterNotificationItem[];
  } catch {
    return [];
  }
}
