import {
  deriveSuggestedPriorityFromFlags,
  isSuggestedEditorialPriority,
  type SuggestedEditorialPriority,
} from "@/lib/editorial/priority";
import { createClient } from "@/lib/supabase/server";
import type { ArticleStatus, MediaItem } from "@/types/database";

export interface AdminDashboardMetrics {
  totalArticles: number;
  publishedArticles: number;
  pendingApprovals: number;
  draftArticles: number;
  activeReporters: number;
  totalViews: number;
  todaysPublications: number;
}

export interface AdminArticleSummary {
  id: string;
  slug: string;
  status: ArticleStatus;
  isLead: boolean;
  isSupporting: boolean;
  isBreaking: boolean;
  isFeatured: boolean;
  suggestedPriority: SuggestedEditorialPriority;
  viewCount: number;
  submittedAt: string | null;
  publishedAt: string | null;
  scheduledFor: string | null;
  updatedAt: string;
  categoryName: string;
  districtName: string | null;
  reporterName: string;
  reporterEmail: string;
  titleTe: string;
  subtitleTe: string | null;
  summaryTe: string | null;
  titleEn: string;
  teComplete: boolean;
  enComplete: boolean;
}

export interface AdminAuditEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
  actorName: string;
}

export interface AdminApprovalDetail {
  id: string;
  slug: string;
  status: ArticleStatus;
  isLead: boolean;
  isSupporting: boolean;
  isBreaking: boolean;
  isFeatured: boolean;
  suggestedPriority: SuggestedEditorialPriority;
  featuredImageUrl: string | null;
  youtubeVideoId: string | null;
  submittedAt: string | null;
  publishedAt: string | null;
  scheduledFor: string | null;
  categoryName: string;
  districtName: string | null;
  reporter: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  te: {
    title: string;
    subtitle: string | null;
    summary: string | null;
    content: string;
  } | null;
  en: {
    title: string;
    subtitle: string | null;
    summary: string | null;
    content: string;
  } | null;
  galleryMedia: MediaItem[];
  reviews: Array<{
    id: string;
    decision: string;
    comments: string | null;
    created_at: string;
    reviewerName: string;
  }>;
}

interface RawAdminArticleRow {
  id: string;
  slug: string;
  status: ArticleStatus;
  is_lead: boolean;
  is_supporting: boolean;
  is_breaking: boolean;
  is_featured: boolean;
  view_count: number;
  submitted_at: string | null;
  published_at: string | null;
  scheduled_for: string | null;
  updated_at: string;
  category: { name_en: string } | Array<{ name_en: string }> | null;
  district: { name_en: string } | Array<{ name_en: string }> | null;
  author:
    | { full_name: string; email: string }
    | Array<{ full_name: string; email: string }>
    | null;
  article_translations: Array<{
    locale: string;
    title: string | null;
    subtitle: string | null;
    summary: string | null;
    content: string | null;
  }> | null;
}

function pickSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function getIstDayStartIso(): string {
  const istFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const istDateStr = istFormatter.format(new Date()); // YYYY-MM-DD
  return new Date(`${istDateStr}T00:00:00+05:30`).toISOString();
}

function mapAdminArticleSummary(row: RawAdminArticleRow): AdminArticleSummary {
  const category = pickSingle(row.category);
  const district = pickSingle(row.district);
  const author = pickSingle(row.author);
  const te = row.article_translations?.find((t) => t.locale === "te");
  const en = row.article_translations?.find((t) => t.locale === "en");

  const teComplete =
    Boolean(te?.title?.trim()) &&
    Boolean(te?.summary?.trim()) &&
    Boolean(te?.content?.trim());
  const enComplete =
    Boolean(en?.title?.trim()) &&
    Boolean(en?.summary?.trim()) &&
    Boolean(en?.content?.trim());

  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    isLead: row.is_lead,
    isSupporting: row.is_supporting,
    isBreaking: row.is_breaking,
    isFeatured: row.is_featured,
    suggestedPriority: deriveSuggestedPriorityFromFlags({
      isBreaking: row.is_breaking,
      isFeatured: row.is_featured,
      isLead: row.is_lead,
      isSupporting: row.is_supporting,
    }),
    viewCount: row.view_count,
    submittedAt: row.submitted_at,
    publishedAt: row.published_at,
    scheduledFor: row.scheduled_for,
    updatedAt: row.updated_at,
    categoryName: category?.name_en ?? "Uncategorized",
    districtName: district?.name_en ?? null,
    reporterName: author?.full_name ?? "Editorial Desk",
    reporterEmail: author?.email ?? "",
    titleTe: te?.title ?? "",
    subtitleTe: te?.subtitle ?? null,
    summaryTe: te?.summary ?? null,
    titleEn: en?.title ?? "",
    teComplete,
    enComplete,
  };
}

const ADMIN_SUMMARY_SELECT = `
  id,
  slug,
  status,
  is_lead,
  is_supporting,
  is_breaking,
  is_featured,
  view_count,
  submitted_at,
  published_at,
  scheduled_for,
  updated_at,
  category:categories!articles_category_id_fkey ( name_en ),
  district:districts!articles_district_id_fkey ( name_en ),
  author:profiles!articles_author_id_fkey ( full_name, email ),
  article_translations ( locale, title, subtitle, summary, content )
`;

export async function getAdminDashboardData(): Promise<{
  metrics: AdminDashboardMetrics;
  pendingQueue: AdminArticleSummary[];
  recentAuditLogs: AdminAuditEntry[];
}> {
  const emptyMetrics: AdminDashboardMetrics = {
    totalArticles: 0,
    publishedArticles: 0,
    pendingApprovals: 0,
    draftArticles: 0,
    activeReporters: 0,
    totalViews: 0,
    todaysPublications: 0,
  };

  try {
    const supabase = await createClient();
    const istStartIso = getIstDayStartIso();

    const [
      totalRes,
      publishedRes,
      pendingRes,
      draftsRes,
      reportersRes,
      todaysRes,
      viewsRes,
      queueRes,
      auditRes,
    ] = await Promise.all([
      supabase.from("articles").select("id", { count: "exact", head: true }),
      supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "draft"),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "reporter")
        .eq("is_active", true),
      supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .gte("published_at", istStartIso),
      supabase.from("articles").select("view_count"),
      supabase
        .from("articles")
        .select(ADMIN_SUMMARY_SELECT)
        .in("status", ["pending_review", "changes_requested"])
        .order("submitted_at", { ascending: false, nullsFirst: false })
        .limit(6),
      supabase
        .from("audit_logs")
        .select(
          `
          id,
          action,
          entity_type,
          entity_id,
          created_at,
          actor:profiles!audit_logs_actor_id_fkey ( full_name )
        `
        )
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

    if (
      totalRes.error ||
      publishedRes.error ||
      pendingRes.error ||
      draftsRes.error ||
      reportersRes.error ||
      todaysRes.error ||
      viewsRes.error ||
      queueRes.error ||
      auditRes.error
    ) {
      console.error("[admin/getAdminDashboardData] Query error:", {
        total: totalRes.error?.message,
        queue: queueRes.error?.message,
        audit: auditRes.error?.message,
      });
    }

    const totalViews = (
      (viewsRes.data as Array<{ view_count: number }> | null) ?? []
    ).reduce((sum, row) => sum + (row.view_count || 0), 0);

    const pendingQueue = (
      (queueRes.data as unknown as RawAdminArticleRow[] | null) ?? []
    ).map(mapAdminArticleSummary);

    const recentAuditLogs: AdminAuditEntry[] = (
      (auditRes.data as unknown as Array<{
        id: string;
        action: string;
        entity_type: string;
        entity_id: string | null;
        created_at: string;
        actor: { full_name: string } | Array<{ full_name: string }> | null;
      }> | null) ?? []
    ).map((row) => ({
      id: row.id,
      action: row.action,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      created_at: row.created_at,
      actorName: pickSingle(row.actor)?.full_name ?? "System",
    }));

    return {
      metrics: {
        totalArticles: totalRes.count ?? 0,
        publishedArticles: publishedRes.count ?? 0,
        pendingApprovals: pendingRes.count ?? 0,
        draftArticles: draftsRes.count ?? 0,
        activeReporters: reportersRes.count ?? 0,
        totalViews,
        todaysPublications: todaysRes.count ?? 0,
      },
      pendingQueue,
      recentAuditLogs,
    };
  } catch (err) {
    console.error("[admin/getAdminDashboardData] Unexpected error:", err);
    return {
      metrics: emptyMetrics,
      pendingQueue: [],
      recentAuditLogs: [],
    };
  }
}

export async function getAdminApprovalQueue(): Promise<AdminArticleSummary[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("articles")
      .select(ADMIN_SUMMARY_SELECT)
      .in("status", ["pending_review", "changes_requested"])
      .order("submitted_at", { ascending: false, nullsFirst: false });

    if (error || !data) {
      if (error) console.error("[admin/getAdminApprovalQueue] Query error:", error);
      return [];
    }

    return (data as unknown as RawAdminArticleRow[]).map(mapAdminArticleSummary);
  } catch (err) {
    console.error("[admin/getAdminApprovalQueue] Unexpected error:", err);
    return [];
  }
}

export async function getAdminNewsList(
  statusFilter = "all"
): Promise<AdminArticleSummary[]> {
  try {
    const supabase = await createClient();
    let query = supabase
      .from("articles")
      .select(ADMIN_SUMMARY_SELECT)
      .order("updated_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (error) console.error("[admin/getAdminNewsList] Query error:", error);
      return [];
    }

    return (data as unknown as RawAdminArticleRow[]).map(mapAdminArticleSummary);
  } catch (err) {
    console.error("[admin/getAdminNewsList] Unexpected error:", err);
    return [];
  }
}

export async function getAdminApprovalDetail(
  articleId: string
): Promise<AdminApprovalDetail | null> {
  try {
    const supabase = await createClient();
    const { data: article, error } = await supabase
      .from("articles")
      .select(
        `
        id,
        slug,
        status,
        is_lead,
        is_supporting,
        is_breaking,
        is_featured,
        featured_media_id,
        featured_image_url,
        youtube_video_id,
        submitted_at,
        published_at,
        scheduled_for,
        category:categories!articles_category_id_fkey ( name_en ),
        district:districts!articles_district_id_fkey ( name_en ),
        author:profiles!articles_author_id_fkey ( id, full_name, email, phone ),
        article_translations ( locale, title, subtitle, summary, content )
      `
      )
      .eq("id", articleId)
      .maybeSingle();

    if (error || !article) {
      return null;
    }

    const [mediaRes, reviewsRes, auditRes] = await Promise.all([
      supabase
        .from("media")
        .select("*")
        .eq("article_id", articleId)
        .order("created_at", { ascending: true }),
      supabase
        .from("article_reviews")
        .select(
          `
          id,
          decision,
          comments,
          created_at,
          reviewer:profiles!article_reviews_reviewer_id_fkey ( full_name )
        `
        )
        .eq("article_id", articleId)
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("metadata")
        .eq("entity_type", "article")
        .eq("entity_id", articleId)
        .eq("action", "article.submitted")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const category = pickSingle(
      article.category as
        | { name_en: string }
        | Array<{ name_en: string }>
        | null
    );
    const district = pickSingle(
      article.district as
        | { name_en: string }
        | Array<{ name_en: string }>
        | null
    );
    const author = pickSingle(
      article.author as
        | { id: string; full_name: string; email: string; phone: string | null }
        | Array<{
            id: string;
            full_name: string;
            email: string;
            phone: string | null;
          }>
        | null
    );

    const translations =
      (article.article_translations as Array<{
        locale: string;
        title: string;
        subtitle: string | null;
        summary: string | null;
        content: string;
      }> | null) ?? [];

    const teRow = translations.find((t) => t.locale === "te");
    const enRow = translations.find((t) => t.locale === "en");

    const galleryMedia = ((mediaRes.data as MediaItem[] | null) ?? []).filter(
      (m) => m.id !== article.featured_media_id
    );

    const reviews = (
      (reviewsRes.data as unknown as Array<{
        id: string;
        decision: string;
        comments: string | null;
        created_at: string;
        reviewer: { full_name: string } | Array<{ full_name: string }> | null;
      }> | null) ?? []
    ).map((r) => ({
      id: r.id,
      decision: r.decision,
      comments: r.comments,
      created_at: r.created_at,
      reviewerName: pickSingle(r.reviewer)?.full_name ?? "Editorial Owner",
    }));

    const submittedMetadata = auditRes.data?.metadata as
      | Record<string, unknown>
      | null
      | undefined;
    const rawAuditPriority = submittedMetadata?.suggested_priority;
    const suggestedPriority: SuggestedEditorialPriority =
      isSuggestedEditorialPriority(rawAuditPriority)
        ? rawAuditPriority
        : deriveSuggestedPriorityFromFlags({
            isBreaking: Boolean(article.is_breaking),
            isFeatured: Boolean(article.is_featured),
            isLead: Boolean(article.is_lead),
            isSupporting: Boolean(article.is_supporting),
          });

    return {
      id: article.id as string,
      slug: article.slug as string,
      status: article.status as ArticleStatus,
      isLead: Boolean(article.is_lead),
      isSupporting: Boolean(article.is_supporting),
      isBreaking: Boolean(article.is_breaking),
      isFeatured: Boolean(article.is_featured),
      suggestedPriority,
      featuredImageUrl: (article.featured_image_url as string | null) ?? null,
      youtubeVideoId: (article.youtube_video_id as string | null) ?? null,
      submittedAt: (article.submitted_at as string | null) ?? null,
      publishedAt: (article.published_at as string | null) ?? null,
      scheduledFor: (article.scheduled_for as string | null) ?? null,
      categoryName: category?.name_en ?? "Uncategorized",
      districtName: district?.name_en ?? null,
      reporter: {
        id: author?.id ?? "",
        fullName: author?.full_name ?? "Editorial Desk",
        email: author?.email ?? "",
        phone: author?.phone ?? null,
      },
      te: teRow
        ? {
            title: teRow.title,
            subtitle: teRow.subtitle,
            summary: teRow.summary,
            content: teRow.content,
          }
        : null,
      en: enRow
        ? {
            title: enRow.title,
            subtitle: enRow.subtitle,
            summary: enRow.summary,
            content: enRow.content,
          }
        : null,
      galleryMedia,
      reviews,
    };
  } catch {
    return null;
  }
}
