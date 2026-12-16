import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { CACHE_TAGS, invalidatePublicTag } from "@/lib/cache/tags";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { deriveArticleSummary } from "@/lib/utils/share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorizedCronRequest(
  authHeader: string | null,
  expectedSecret: string
): boolean {
  if (!authHeader) return false;
  const expectedHeader = `Bearer ${expectedSecret}`;
  const providedBuf = Buffer.from(authHeader, "utf8");
  const expectedBuf = Buffer.from(expectedHeader, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

interface ScheduledTranslationRow {
  locale: string;
  slug: string | null;
  title: string | null;
  subtitle: string | null;
  summary: string | null;
  content: string | null;
}

interface ScheduledArticleRow {
  id: string;
  slug: string;
  author_id: string | null;
  scheduled_for: string | null;
  article_translations: ScheduledTranslationRow[] | null;
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (
    !isAuthorizedCronRequest(request.headers.get("authorization"), cronSecret)
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data: dueRows, error: fetchError } = await supabase
    .from("articles")
    .select(
      `
      id,
      slug,
      author_id,
      scheduled_for,
      article_translations ( locale, slug, title, subtitle, summary, content )
    `
    )
    .eq("status", "approved")
    .not("scheduled_for", "is", null)
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(50);

  if (fetchError) {
    console.error("[cron/publish-scheduled] Query error:", fetchError);
    return NextResponse.json(
      { error: fetchError.message || "Failed to query scheduled articles." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const dueArticles = (dueRows ?? []) as ScheduledArticleRow[];
  const publishedIds: string[] = [];
  const skippedIds: string[] = [];
  const slugsToRevalidate = new Set<string>();

  for (const article of dueArticles) {
    const translations = article.article_translations ?? [];
    const te = translations.find((t) => t.locale === "te");
    const en = translations.find((t) => t.locale === "en");

    if (!te?.title?.trim() || !te?.content?.trim()) {
      skippedIds.push(article.id);
      continue;
    }

    for (const translation of translations) {
      if (
        !translation.summary?.trim() &&
        (translation.content?.trim() || translation.subtitle?.trim())
      ) {
        const derivedSummary = deriveArticleSummary(
          translation.content,
          translation.subtitle
        );
        if (derivedSummary) {
          await supabase
            .from("article_translations")
            .update({ summary: derivedSummary })
            .eq("article_id", article.id)
            .eq("locale", translation.locale);
        }
      }
    }

    const { data: updatedRow, error: updateError } = await supabase
      .from("articles")
      .update({
        status: "published",
        published_at: nowIso,
        scheduled_for: null,
      })
      .eq("id", article.id)
      .eq("status", "approved")
      .select("id")
      .maybeSingle();

    if (updateError || !updatedRow) {
      console.error(
        "[cron/publish-scheduled] Update error:",
        article.id,
        updateError
      );
      skippedIds.push(article.id);
      continue;
    }

    publishedIds.push(article.id);
    if (article.slug) slugsToRevalidate.add(article.slug);
    if (te?.slug) slugsToRevalidate.add(te.slug);
    if (en?.slug) slugsToRevalidate.add(en.slug);

    try {
      await supabase.from("audit_logs").insert({
        actor_id: null,
        action: "article.auto_published",
        entity_type: "article",
        entity_id: article.id,
        metadata: {
          scheduled_for: article.scheduled_for,
          published_at: nowIso,
        },
      });
    } catch {
      // Non-blocking audit insert
    }

    if (article.author_id) {
      try {
        await supabase.from("notifications").insert({
          recipient_id: article.author_id,
          title: "Scheduled Article Published",
          message: `Your scheduled story "${te.title || en?.title || article.slug}" is now live on Telangana Coverage.`,
          article_id: article.id,
          is_read: false,
        });
      } catch {
        // Non-blocking notification insert
      }
    }
  }

  if (publishedIds.length > 0) {
    invalidatePublicTag(CACHE_TAGS.articles);
    revalidatePath("/te", "layout");
    revalidatePath("/te");
    revalidatePath("/[locale]", "page");
    revalidatePath("/te/news");
    revalidatePath("/[locale]/news/[slug]", "page");
    revalidatePath("/[locale]/categories/[slug]", "page");
    revalidatePath("/[locale]/districts/[slug]", "page");
    revalidatePath("/sitemap.xml");
    revalidatePath("/news-sitemap.xml");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/news");
    revalidatePath("/admin/approvals");
    revalidatePath("/reporter/dashboard");
    revalidatePath("/reporter/articles");

    for (const slug of slugsToRevalidate) {
      revalidatePath(`/te/news/${slug}`);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      checked: dueArticles.length,
      publishedCount: publishedIds.length,
      publishedIds,
      skippedIds,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
