import { createClient } from "@/lib/supabase/server";
import type {
  Advertisement,
  BreakingNewsItem,
  Category,
  LiveStream,
  Video,
} from "@/types/database";

export async function getAdminVideosData(): Promise<{
  videos: Video[];
  categories: Category[];
}> {
  try {
    const supabase = await createClient();
    const [videosRes, categoriesRes] = await Promise.all([
      supabase
        .from("videos")
        .select("*")
        .order("display_order", { ascending: true })
        .order("published_at", { ascending: false }),
      supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true }),
    ]);

    if (videosRes.error || categoriesRes.error) {
      console.error("[admin/getAdminVideosData] Query error:", {
        videos: videosRes.error?.message,
        categories: categoriesRes.error?.message,
      });
    }

    return {
      videos: (videosRes.data as Video[] | null) ?? [],
      categories: (categoriesRes.data as Category[] | null) ?? [],
    };
  } catch (err) {
    console.error("[admin/getAdminVideosData] Unexpected error:", err);
    return { videos: [], categories: [] };
  }
}

export async function getAdminLiveStream(): Promise<LiveStream | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("live_streams")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) console.error("[admin/getAdminLiveStream] Query error:", error);
    return (data as LiveStream | null) ?? null;
  } catch (err) {
    console.error("[admin/getAdminLiveStream] Unexpected error:", err);
    return null;
  }
}

export async function getAdminBreakingNewsData(): Promise<{
  items: BreakingNewsItem[];
  publishedArticles: Array<{ id: string; slug: string; title: string }>;
}> {
  try {
    const supabase = await createClient();
    const [breakingRes, articlesRes] = await Promise.all([
      supabase
        .from("breaking_news")
        .select("*")
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("articles")
        .select("id, slug, article_translations ( locale, title )")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(40),
    ]);

    const publishedArticles = (
      (articlesRes.data as unknown as Array<{
        id: string;
        slug: string;
        article_translations: Array<{ locale: string; title: string }> | null;
      }> | null) ?? []
    ).map((a) => ({
      id: a.id,
      slug: a.slug,
      title:
        a.article_translations?.find((t) => t.locale === "en")?.title ||
        a.article_translations?.find((t) => t.locale === "te")?.title ||
        a.slug,
    }));

    return {
      items: (breakingRes.data as BreakingNewsItem[] | null) ?? [],
      publishedArticles,
    };
  } catch {
    return { items: [], publishedArticles: [] };
  }
}

export async function getAdminAdvertisements(): Promise<Advertisement[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("advertisements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) console.error("[admin/getAdminAdvertisements] Query error:", error);
    return (data as Advertisement[] | null) ?? [];
  } catch (err) {
    console.error("[admin/getAdminAdvertisements] Unexpected error:", err);
    return [];
  }
}
