import { Clock, Eye } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/home/SectionHeader";
import {
  ArticleBodyRenderer,
  type InArticleMediaItem,
} from "@/components/news/ArticleBodyRenderer";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ArticleCopyProtection } from "@/components/news/ArticleCopyProtection";
import { ArticleReaderControls } from "@/components/news/ArticleReaderControls";
import { ArticleViewTracker } from "@/components/news/ArticleViewTracker";
import { AuthorAttributionCard } from "@/components/news/AuthorAttributionCard";
import { TrendingWidget } from "@/components/news/TrendingWidget";
import { AdSlot } from "@/components/shared/AdSlot";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { BRAND_SCHEMA_LOGO_PATH } from "@/components/seo/PortalStructuredData";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import {
  getArticleBySlug,
  getHomepageData,
  getTrendingArticles,
} from "@/data/articles";
import { getPublicSiteSettings } from "@/data/site-settings";
import { isValidLocale } from "@/i18n/config";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import { PUBLIC_INDEX_ROBOTS } from "@/lib/seo/metadata";
import { resolveArticleByline } from "@/lib/utils/author";
import { formatIstDateTime } from "@/lib/utils/date";
import {
  BRAND_FALLBACK_LOGO_SRC,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
  optimizeCloudinaryImageUrl,
} from "@/lib/utils/media";
import {
  buildSocialOpenGraphImage,
  resolvePublicSiteUrl,
} from "@/lib/utils/og-image";
import { estimateReadingTimeMinutes } from "@/lib/utils/reading-time";
import { formatViewsLabel } from "@/lib/utils/views";
import {
  buildSocialShareDescription,
  deriveArticleSummary,
  stripArticleFormatting,
} from "@/lib/utils/share";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const siteUrl = resolvePublicSiteUrl();

  if (!isValidLocale(locale)) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Telangana Coverage",
    };
  }

  const detail = await getArticleBySlug(locale, slug);
  if (!detail) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Article Not Found | Telangana Coverage",
    };
  }

  const { article } = detail;
  const canonicalPath = `/${locale}/news/${article.slug}`;
  const ogTitle = stripArticleFormatting(article.seoTitle || article.title);
  const ogDescription = buildSocialShareDescription(
    article.seoDescription,
    article.summary,
    article.content
  );
  const shareSourceUrl =
    article.featuredImageUrl ||
    getYouTubeThumbnailUrl(article.youtubeVideoId, "hqdefault");
  const ogImage = buildSocialOpenGraphImage(shareSourceUrl, ogTitle, siteUrl);

  return {
    metadataBase: new URL(siteUrl),
    title: `${ogTitle} | Telangana Coverage`,
    description: ogDescription,
    robots: PUBLIC_INDEX_ROBOTS,
    alternates: {
      canonical: canonicalPath,
      languages: {
        "te-IN": canonicalPath,
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: `${siteUrl}${canonicalPath}`,
      siteName: "Telangana Coverage",
      locale: "te_IN",
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt || article.publishedAt,
      section: article.category.name_en,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [
        {
          url: ogImage.url,
          alt: ogTitle,
        },
      ],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [detail, homepageData, trendingArticles, siteSettings] =
    await Promise.all([
      getArticleBySlug(locale, slug),
      getHomepageData(locale),
      getTrendingArticles(locale, 6),
      getPublicSiteSettings(),
    ]);

  const whatsappChannelUrl =
    siteSettings.whatsappChannelUrl || DEFAULT_WHATSAPP_CHANNEL_URL;

  if (!detail) {
    notFound();
  }

  const {
    article,
    galleryMedia,
    relatedArticles,
    districtArticles,
  } = detail;

  const categoryName = article.category.name_te;
  const districtName = article.district ? article.district.name_te : null;
  const byline = resolveArticleByline(
    article.author,
    article.district,
    locale
  );
  const reporterName = byline.displayName;

  const siteUrl = resolvePublicSiteUrl();
  const shareUrl = `${siteUrl}/${locale}/news/${article.slug}`;
  const youtubeEmbedUrl = getYouTubeEmbedUrl(article.youtubeVideoId);
  const readingMinutes = estimateReadingTimeMinutes(article.content, locale);

  const autoEmbedMedia: InArticleMediaItem[] = galleryMedia.map((media) => ({
    id: media.id,
    publicUrl: media.public_url,
    alt: media.alt_text_te || media.alt_text_en || media.file_name,
    caption: media.caption_te || media.caption_en,
  }));

  const continuousLatestPool = [
    ...(homepageData.leadStory ? [homepageData.leadStory] : []),
    ...homepageData.supportingStories,
    ...homepageData.latestStories,
  ];
  const seenIds = new Set<string>([
    article.id,
    ...districtArticles.map((d) => d.id),
  ]);
  const moreLatestNews = continuousLatestPool
    .filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .slice(0, 6);

  const trendingSidebarArticles = trendingArticles
    .filter((item) => item.id !== article.id)
    .slice(0, 5);

  const shareSourceUrl =
    article.featuredImageUrl ||
    getYouTubeThumbnailUrl(article.youtubeVideoId, "hqdefault");
  const schemaImage = buildSocialOpenGraphImage(
    shareSourceUrl,
    article.title,
    siteUrl
  );
  const schemaDescription = buildSocialShareDescription(
    article.seoDescription,
    article.summary,
    article.content
  );
  const shareSummary =
    article.summary?.trim() ||
    deriveArticleSummary(article.content, article.subtitle) ||
    null;
  const paperClipFeaturedImage =
    article.featuredImageUrl &&
    !article.isFallbackImage &&
    !isFallbackLogoUrl(article.featuredImageUrl) &&
    !isVideoMediaUrl(article.featuredImageUrl)
      ? article.featuredImageUrl
      : getYouTubeThumbnailUrl(article.youtubeVideoId, "hqdefault");
  const paperClipData = {
    slug: article.slug,
    title: article.title,
    subheadline: article.subtitle,
    content: article.content,
    featuredImageUrl: paperClipFeaturedImage,
    isFallbackImage: false,
    categoryName,
    districtName,
    publishedAt: article.publishedAt,
    authorName: reporterName,
    articleUrl: shareUrl,
    logoUrl: siteSettings.logoUrl,
  };
  const authorProfileUrl = article.district
    ? `${siteUrl}/${locale}/districts/${article.district.slug}`
    : `${siteUrl}/${locale}/about`;
  const publisherLogoUrl = `${siteUrl}${BRAND_SCHEMA_LOGO_PATH}`;

  const newsArticleJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: stripArticleFormatting(article.title),
    ...(article.subtitle
      ? { alternativeHeadline: stripArticleFormatting(article.subtitle) }
      : {}),
    ...(schemaDescription ? { description: schemaDescription } : {}),
    image: [
      {
        "@type": "ImageObject",
        url: schemaImage.url,
        width: schemaImage.width,
        height: schemaImage.height,
      },
    ],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    inLanguage: "te",
    articleSection: categoryName,
    keywords: [
      categoryName,
      article.category.name_en,
      ...(article.district
        ? [article.district.name_te, article.district.name_en]
        : []),
      "Telangana News",
    ],
    contentLocation: article.district
      ? {
          "@type": "Place",
          name: `${article.district.name_en}, Telangana`,
          address: {
            "@type": "PostalAddress",
            addressLocality: article.district.name_en,
            addressRegion: "Telangana",
            addressCountry: "IN",
          },
        }
      : {
          "@type": "Place",
          name: "Telangana, India",
          address: {
            "@type": "PostalAddress",
            addressRegion: "Telangana",
            addressCountry: "IN",
          },
        },
    isAccessibleForFree: true,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": shareUrl,
    },
    author: {
      "@type": "Person",
      name: reporterName,
      url: authorProfileUrl,
      ...(byline.roleLine ? { jobTitle: byline.roleLine } : {}),
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": `${siteUrl}/#organization`,
      name: "Telangana Coverage",
      url: `${siteUrl}/${locale}`,
      logo: {
        "@type": "ImageObject",
        url: publisherLogoUrl,
      },
    },
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: `/${locale}` },
          {
            name: categoryName,
            path: `/${locale}/categories/${article.category.slug}`,
          },
          ...(districtName && article.district
            ? [
                {
                  name: districtName,
                  path: `/${locale}/districts/${article.district.slug}`,
                },
              ]
            : []),
          { name: article.title, path: `/${locale}/news/${article.slug}` },
        ]}
      />
      <JsonLdScript data={newsArticleJsonLd} />
      <ArticleViewTracker articleId={article.id} />

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
      >
        <Link href={`/${locale}`} className="hover:text-tc-red">
          Home
        </Link>
        <span>/</span>
        <Link
          href={`/${locale}/categories/${article.category.slug}`}
          lang="te"
          className="font-semibold text-tc-red hover:underline"
        >
          {categoryName}
        </Link>
        {districtName && article.district && (
          <>
            <span>/</span>
            <Link
              href={`/${locale}/districts/${article.district.slug}`}
              lang="te"
              className="hover:text-tc-red"
            >
              {districtName}
            </Link>
          </>
        )}
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <article className="min-w-0 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span lang="te" className="rounded bg-tc-red px-2.5 py-0.5 text-tc-white">
              {categoryName}
            </span>
            {districtName && (
              <span lang="te" className="rounded bg-tc-surface px-2.5 py-0.5 text-tc-ink-muted">
                {districtName}
              </span>
            )}
            {article.isBreaking && (
              <span className="rounded bg-tc-black px-2.5 py-0.5 text-tc-white">
                BREAKING
              </span>
            )}
          </div>

          <ArticleCopyProtection>
            <h1 className="mt-3 break-words text-2xl font-extrabold leading-snug tracking-tight text-tc-black sm:text-3xl lg:text-4xl">
              {article.title}
            </h1>

            {article.subtitle && (
              <p className="mt-2.5 text-base font-medium leading-relaxed text-tc-ink-muted sm:text-lg">
                {article.subtitle}
              </p>
            )}
          </ArticleCopyProtection>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-2 font-semibold text-tc-black">
              <AuthorAvatar
                name={reporterName}
                avatarUrl={byline.avatarUrl}
                initials={byline.initials}
                size="sm"
              />
              <span>{reporterName}</span>
            </span>
            <span>•</span>
            <time dateTime={article.publishedAt}>
              Published: {formatIstDateTime(article.publishedAt, "en")}
            </time>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-medium text-tc-ink-muted">
              <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>{readingMinutes} min read</span>
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-medium text-tc-ink-muted tabular-nums">
              <Eye className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>{formatViewsLabel(article.viewCount)}</span>
            </span>
          </div>

          {article.featuredImageUrl && (
            isVideoMediaUrl(article.featuredImageUrl) ? (
              <div className="mt-4 overflow-hidden rounded-md border border-tc-border bg-black">
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={article.featuredImageUrl}
                  className="aspect-video w-full"
                />
              </div>
            ) : article.isFallbackImage || isFallbackLogoUrl(article.featuredImageUrl) ? (
              <div className="mt-4 flex items-center justify-center overflow-hidden rounded-md border border-tc-border bg-white p-6 sm:p-10">
                <Image
                  src={BRAND_FALLBACK_LOGO_SRC}
                  alt={article.title}
                  width={480}
                  height={160}
                  unoptimized
                  className="mx-auto h-auto max-h-[180px] w-auto max-w-full object-contain"
                  priority
                />
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-md border border-tc-border bg-[#F8F9FA]">
                <Image
                  src={optimizeCloudinaryImageUrl(article.featuredImageUrl, {
                    width: 1400,
                  })}
                  alt={article.title}
                  width={1200}
                  height={800}
                  unoptimized={isExternalHttpUrl(article.featuredImageUrl)}
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="mx-auto h-auto max-h-[580px] w-full bg-[#F8F9FA] object-contain"
                  priority
                />
              </div>
            )
          )}

          {/* High-Visibility Top Share, Font Controls & Language Switcher Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-tc-border bg-tc-surface px-3.5 py-2.5">
            <ShareButtons
              title={article.title}
              subheadline={article.subtitle}
              summary={shareSummary}
              url={shareUrl}
              whatsappChannelUrl={whatsappChannelUrl}
              locale={locale}
              variant="bar"
              paperClip={paperClipData}
            />
            <div className="flex flex-wrap items-center gap-2">
              <ArticleReaderControls
                targetId="article-body-content"
                locale={locale}
              />
            </div>
          </div>

          {youtubeEmbedUrl && (
            <div className="mt-5 overflow-hidden rounded-md border border-tc-border bg-tc-black">
              <div className="aspect-video w-full">
                <iframe
                  src={youtubeEmbedUrl}
                  title={article.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          <ArticleCopyProtection>
            <ArticleBodyRenderer
              content={article.content}
              locale={locale}
              bodyId="article-body-content"
              inArticleAd={<AdSlot placement="in_article" locale={locale} />}
              autoEmbedMedia={autoEmbedMedia}
            />
          </ArticleCopyProtection>

          {/* Author / Reporter Attribution Card */}
          <AuthorAttributionCard
            name={reporterName}
            avatarUrl={byline.avatarUrl}
            initials={byline.initials}
            roleLine={byline.roleLine}
            bio={article.author?.bio ?? null}
            locale={locale}
          />

          {/* Bottom Share Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-tc-border bg-tc-surface px-3.5 py-2.5">
            <ShareButtons
              title={article.title}
              subheadline={article.subtitle}
              summary={shareSummary}
              url={shareUrl}
              whatsappChannelUrl={whatsappChannelUrl}
              locale={locale}
              variant="bar"
              paperClip={paperClipData}
            />
          </div>

          {/* WhatsApp Channel Follow Strip */}
          <a
            href={whatsappChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50/70 px-4 py-3 transition-colors hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
                <WhatsAppLineIcon className="h-5 w-5" />
              </span>
              <p className="text-sm font-bold text-[#121212]">
                Follow Telangana Coverage on WhatsApp for instant district alerts
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded bg-[#16A34A] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors group-hover:bg-[#15803D]">
              Join WhatsApp
            </span>
          </a>

          {/* Continuous Reading Feed directly below the article */}
          {(districtArticles.length > 0 || moreLatestNews.length > 0) && (
            <section className="mt-8 space-y-6 border-t border-tc-border pt-6">
              {districtArticles.length > 0 && districtName && article.district && (
                <div className="space-y-3">
                  <SectionHeader
                    title={`MORE ${article.district.name_en.toUpperCase()} DISTRICT NEWS`}
                    href={`/${locale}/districts/${article.district.slug}`}
                    viewAllLabel="VIEW ALL"
                  />
                  <div className="space-y-2.5">
                    {districtArticles.map((item) => (
                      <ArticleCard
                        key={item.id}
                        article={item}
                        variant="horizontal"
                      />
                    ))}
                  </div>
                </div>
              )}

              {moreLatestNews.length > 0 && (
                <div className="space-y-3">
                  <SectionHeader
                    title="MORE LATEST NEWS"
                    href={`/${locale}/news`}
                    viewAllLabel="VIEW ALL"
                  />
                  <div className="space-y-2.5">
                    {moreLatestNews.map((item) => (
                      <ArticleCard
                        key={item.id}
                        article={item}
                        variant="horizontal"
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </article>

        {/* Sidebar: Related & Same-District Articles */}
        <aside className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />

          <TrendingWidget articles={trendingSidebarArticles} locale={locale} />

          {relatedArticles.length > 0 && (
            <section className="rounded-md border border-tc-border bg-tc-white p-3.5">
              <SectionHeader
                title="RELATED NEWS"
                href={`/${locale}/categories/${article.category.slug}`}
                viewAllLabel="VIEW ALL"
                className="mb-2"
              />
              <div>
                {relatedArticles.map((item) => (
                  <ArticleCard
                    key={item.id}
                    article={item}
                    variant="compact"
                  />
                ))}
              </div>
            </section>
          )}

          {districtArticles.length > 0 && districtName && article.district && (
            <section className="rounded-md border border-tc-border bg-tc-white p-3.5">
              <SectionHeader
                title={`MORE FROM ${article.district.name_en.toUpperCase()}`}
                href={`/${locale}/districts/${article.district.slug}`}
                viewAllLabel="VIEW ALL"
                className="mb-2"
              />
              <div>
                {districtArticles.map((item) => (
                  <ArticleCard
                    key={item.id}
                    article={item}
                    variant="compact"
                  />
                ))}
              </div>
            </section>
          )}

          <AdSlot placement="sidebar_bottom" locale={locale} />
        </aside>
      </div>
    </div>
  );
}
