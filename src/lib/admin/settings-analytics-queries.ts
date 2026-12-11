import { createClient } from "@/lib/supabase/server";
import type { FeedbackItem, FeedbackStatus, SiteSettings } from "@/types/database";

export interface AdminFeedbackRow extends FeedbackItem {
  districtName: string | null;
}

export interface AnalyticsTopArticle {
  id: string;
  slug: string;
  title: string;
  categoryName: string;
  districtName: string | null;
  viewCount: number;
  publishedAt: string | null;
}

export interface AnalyticsTaxonomyStat {
  id: string;
  nameEn: string;
  nameTe: string;
  articleCount: number;
  totalViews: number;
}

export interface AnalyticsReporterStat {
  id: string;
  fullName: string;
  email: string;
  districtName: string | null;
  submittedCount: number;
  publishedCount: number;
  totalViews: number;
}

export interface AdminAnalyticsData {
  totalViews: number;
  totalArticles: number;
  publishedArticles: number;
  topArticles: AnalyticsTopArticle[];
  topDistricts: AnalyticsTaxonomyStat[];
  categoryBreakdown: AnalyticsTaxonomyStat[];
  reporterProductivity: AnalyticsReporterStat[];
}

function pickSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

export async function getAdminFeedbackList(
  statusFilter = "all"
): Promise<AdminFeedbackRow[]> {
  try {
    const supabase = await createClient();
    let query = supabase
      .from("feedback")
      .select(
        `
        *,
        district:districts!feedback_district_id_fkey ( name_en )
      `
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (
      statusFilter === "new" ||
      statusFilter === "reviewed" ||
      statusFilter === "archived"
    ) {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (error) console.error("[admin/getAdminFeedbackList] Query error:", error);
      return [];
    }

    return (
      data as unknown as Array<
        FeedbackItem & {
          district: { name_en: string } | Array<{ name_en: string }> | null;
        }
      >
    ).map((row) => ({
      ...row,
      status: (row.status ?? (row.is_resolved ? "reviewed" : "new")) as FeedbackStatus,
      districtName: pickSingle(row.district)?.name_en ?? null,
    }));
  } catch {
    return [];
  }
}

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  brand_name_en: "TELANGANA COVERAGE",
  brand_name_te: "తెలంగాణ కవరేజ్",
  tagline: "Independent Digital News Across 33 Districts",
  logo_url: null,
  contact_email: "desk@telanganacoverage.in",
  contact_phone: null,
  office_address: "Hyderabad, Telangana, India",
  youtube_channel_url: null,
  facebook_url: null,
  twitter_url: null,
  instagram_url: null,
  default_seo_title_te:
    "తెలంగాణ కవరేజ్ | Telangana Coverage — తాజా వార్తలు, లైవ్ టీవీ",
  default_seo_title_en:
    "Telangana Coverage | Latest Telangana News & Live TV",
  default_seo_description_te:
    "తెలంగాణ 33 జిల్లాల తాజా వార్తలు, రాజకీయాలు, హైదరాబాద్, వ్యవసాయం, విద్య మరియు లైవ్ టీవీ.",
  default_seo_description_en:
    "Breaking news, politics, Hyderabad updates, and coverage across all 33 districts of Telangana.",
  footer_about_te:
    "తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు, లైవ్ టీవీ మరియు ప్రత్యేక కథనాలు.",
  footer_about_en:
    "Trusted bilingual news portal covering all 33 districts of Telangana with breaking updates and live television.",
  updated_at: new Date(0).toISOString(),
};

export async function getAdminSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      if (error) console.error("[admin/getAdminSiteSettings] Query error:", error);
      return DEFAULT_SITE_SETTINGS;
    }

    return data as SiteSettings;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getAdminAnalyticsData(): Promise<AdminAnalyticsData> {
  const empty: AdminAnalyticsData = {
    totalViews: 0,
    totalArticles: 0,
    publishedArticles: 0,
    topArticles: [],
    topDistricts: [],
    categoryBreakdown: [],
    reporterProductivity: [],
  };

  try {
    const supabase = await createClient();
    const [articlesRes, categoriesRes, districtsRes, reportersRes] =
      await Promise.all([
        supabase
          .from("articles")
          .select(
            `
            id,
            slug,
            status,
            view_count,
            published_at,
            author_id,
            category_id,
            district_id,
            article_translations ( locale, title )
          `
          )
          .order("view_count", { ascending: false }),
        supabase
          .from("categories")
          .select("id, name_en, name_te")
          .order("display_order", { ascending: true }),
        supabase
          .from("districts")
          .select("id, name_en, name_te")
          .order("display_order", { ascending: true }),
        supabase
          .from("profiles")
          .select("id, full_name, email, assigned_district_id")
          .eq("role", "reporter")
          .order("full_name", { ascending: true }),
      ]);

    const articles =
      (articlesRes.data as unknown as Array<{
        id: string;
        slug: string;
        status: string;
        view_count: number;
        published_at: string | null;
        author_id: string;
        category_id: string;
        district_id: string | null;
        article_translations: Array<{ locale: string; title: string }> | null;
      }> | null) ?? [];

    const categories =
      (categoriesRes.data as Array<{
        id: string;
        name_en: string;
        name_te: string;
      }> | null) ?? [];
    const districts =
      (districtsRes.data as Array<{
        id: string;
        name_en: string;
        name_te: string;
      }> | null) ?? [];
    const reporters =
      (reportersRes.data as Array<{
        id: string;
        full_name: string;
        email: string;
        assigned_district_id: string | null;
      }> | null) ?? [];

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const districtMap = new Map(districts.map((d) => [d.id, d]));

    let totalViews = 0;
    let publishedArticles = 0;

    const districtStatsMap = new Map<
      string,
      { articleCount: number; totalViews: number }
    >();
    const categoryStatsMap = new Map<
      string,
      { articleCount: number; totalViews: number }
    >();
    const reporterStatsMap = new Map<
      string,
      { submittedCount: number; publishedCount: number; totalViews: number }
    >();

    const publishedList: AnalyticsTopArticle[] = [];

    for (const art of articles) {
      const views = art.view_count || 0;
      totalViews += views;

      if (art.status === "published") {
        publishedArticles += 1;
        const title =
          art.article_translations?.find((t) => t.locale === "en")?.title ||
          art.article_translations?.find((t) => t.locale === "te")?.title ||
          art.slug;

        publishedList.push({
          id: art.id,
          slug: art.slug,
          title,
          categoryName: categoryMap.get(art.category_id)?.name_en ?? "General",
          districtName: art.district_id
            ? (districtMap.get(art.district_id)?.name_en ?? null)
            : null,
          viewCount: views,
          publishedAt: art.published_at,
        });
      }

      if (art.district_id) {
        const cur = districtStatsMap.get(art.district_id) ?? {
          articleCount: 0,
          totalViews: 0,
        };
        cur.articleCount += 1;
        cur.totalViews += views;
        districtStatsMap.set(art.district_id, cur);
      }

      const catCur = categoryStatsMap.get(art.category_id) ?? {
        articleCount: 0,
        totalViews: 0,
      };
      catCur.articleCount += 1;
      catCur.totalViews += views;
      categoryStatsMap.set(art.category_id, catCur);

      const repCur = reporterStatsMap.get(art.author_id) ?? {
        submittedCount: 0,
        publishedCount: 0,
        totalViews: 0,
      };
      if (art.status !== "draft") {
        repCur.submittedCount += 1;
      }
      if (art.status === "published") {
        repCur.publishedCount += 1;
      }
      repCur.totalViews += views;
      reporterStatsMap.set(art.author_id, repCur);
    }

    const topArticles = publishedList
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 10);

    const topDistricts: AnalyticsTaxonomyStat[] = districts
      .map((d) => {
        const stat = districtStatsMap.get(d.id) ?? {
          articleCount: 0,
          totalViews: 0,
        };
        return {
          id: d.id,
          nameEn: d.name_en,
          nameTe: d.name_te,
          articleCount: stat.articleCount,
          totalViews: stat.totalViews,
        };
      })
      .sort(
        (a, b) =>
          b.articleCount - a.articleCount || b.totalViews - a.totalViews
      )
      .slice(0, 15);

    const categoryBreakdown: AnalyticsTaxonomyStat[] = categories
      .map((c) => {
        const stat = categoryStatsMap.get(c.id) ?? {
          articleCount: 0,
          totalViews: 0,
        };
        return {
          id: c.id,
          nameEn: c.name_en,
          nameTe: c.name_te,
          articleCount: stat.articleCount,
          totalViews: stat.totalViews,
        };
      })
      .sort(
        (a, b) =>
          b.articleCount - a.articleCount || b.totalViews - a.totalViews
      );

    const reporterProductivity: AnalyticsReporterStat[] = reporters
      .map((r) => {
        const stat = reporterStatsMap.get(r.id) ?? {
          submittedCount: 0,
          publishedCount: 0,
          totalViews: 0,
        };
        return {
          id: r.id,
          fullName: r.full_name,
          email: r.email,
          districtName: r.assigned_district_id
            ? (districtMap.get(r.assigned_district_id)?.name_en ?? null)
            : null,
          submittedCount: stat.submittedCount,
          publishedCount: stat.publishedCount,
          totalViews: stat.totalViews,
        };
      })
      .sort(
        (a, b) =>
          b.publishedCount - a.publishedCount ||
          b.submittedCount - a.submittedCount
      );

    return {
      totalViews,
      totalArticles: articles.length,
      publishedArticles,
      topArticles,
      topDistricts,
      categoryBreakdown,
      reporterProductivity,
    };
  } catch (err) {
    console.error("[admin/getAdminAnalyticsData] Unexpected error:", err);
    return empty;
  }
}
