import { Clock } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { SectionHeader } from "@/components/home/SectionHeader";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ArticleCopyProtection } from "@/components/news/ArticleCopyProtection";
import {
  ArticleGalleryLightbox,
  type GalleryLightboxItem,
} from "@/components/news/ArticleGalleryLightbox";
import { ArticleReaderControls } from "@/components/news/ArticleReaderControls";
import { AuthorAttributionCard } from "@/components/news/AuthorAttributionCard";
import { TrendingWidget } from "@/components/news/TrendingWidget";
import { AdSlot } from "@/components/shared/AdSlot";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import {
  LanguageSwitcher,
  RegisterAlternateRoute,
} from "@/components/shared/LanguageSwitcher";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import {
  getArticleBySlug,
  getHomepageData,
  getTrendingArticles,
  incrementArticleViews,
} from "@/data/articles";
import { getPublicSiteSettings } from "@/data/site-settings";
import { isValidLocale } from "@/i18n/config";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import { resolveArticleByline } from "@/lib/utils/author";
import { extractEmbeddedMediaUrls } from "@/lib/utils/article-media";
import { formatIstDateTime } from "@/lib/utils/date";
import {
  BRAND_FALLBACK_LOGO_SRC,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";
import { estimateReadingTimeMinutes } from "@/lib/utils/reading-time";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");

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

  const { article, alternateLocale, alternateSlug } = detail;
  const canonicalPath = `/${locale}/news/${article.slug}`;
  const currentLangTag = locale === "te" ? "te-IN" : "en-IN";
  const alternateLangTag = alternateLocale === "te" ? "te-IN" : "en-IN";

  return {
    metadataBase: new URL(siteUrl),
    title: `${article.seoTitle || article.title} | Telangana Coverage`,
    description: article.seoDescription || article.summary || undefined,
    alternates: {
      canonical: canonicalPath,
      languages: {
        [currentLangTag]: canonicalPath,
        ...(alternateSlug
          ? { [alternateLangTag]: `/${alternateLocale}/news/${alternateSlug}` }
          : {}),
      },
    },
    openGraph: {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.summary || undefined,
      images: article.featuredImageUrl
        ? [article.featuredImageUrl]
        : ["/images/telangana-coverage-logo.png"],
      type: "article",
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
    alternateLocale,
    alternateSlug,
    galleryMedia,
    relatedArticles,
    districtArticles,
  } = detail;

  // Schedule view count increment after response so SSR/ISR is never blocked
  after(() => incrementArticleViews(article.id));

  const isTelugu = locale === "te";
  const categoryName = isTelugu
    ? article.category.name_te
    : article.category.name_en;
  const districtName = article.district
    ? isTelugu
      ? article.district.name_te
      : article.district.name_en
    : null;
  const byline = resolveArticleByline(
    article.author,
    article.district,
    locale
  );
  const reporterName = byline.displayName;

  const alternateHref = alternateSlug
    ? `/${alternateLocale}/news/${alternateSlug}`
    : null;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  const shareUrl = `${siteUrl}/${locale}/news/${article.slug}`;
  const youtubeEmbedUrl = getYouTubeEmbedUrl(article.youtubeVideoId);
  const readingMinutes = estimateReadingTimeMinutes(article.content, locale);

  const embeddedMediaUrls = extractEmbeddedMediaUrls(article.content);
  const lightboxItems: GalleryLightboxItem[] = galleryMedia
    .filter((media) => !embeddedMediaUrls.has(media.public_url.trim()))
    .map((media) => ({
      id: media.id,
      publicUrl: media.public_url,
      alt:
        (isTelugu ? media.alt_text_te : media.alt_text_en) || media.file_name,
      caption: isTelugu
        ? media.caption_te || media.caption_en
        : media.caption_en || media.caption_te,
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

  const newsArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.summary || article.seoDescription || undefined,
    image: article.featuredImageUrl ? [article.featuredImageUrl] : undefined,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    inLanguage: locale === "te" ? "te-IN" : "en-IN",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": shareUrl,
    },
    author: {
      "@type": "Person",
      name: reporterName,
    },
    publisher: {
      "@type": "Organization",
      name: "Telangana Coverage",
    },
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(newsArticleJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <RegisterAlternateRoute
        alternateLocale={alternateLocale}
        alternateHref={alternateHref}
      />

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
      >
        <Link href={`/${locale}`} className="hover:text-tc-red">
          {isTelugu ? "హోమ్" : "Home"}
        </Link>
        <span>/</span>
        <Link
          href={`/${locale}/categories/${article.category.slug}`}
          className="font-semibold text-tc-red hover:underline"
        >
          {categoryName}
        </Link>
        {districtName && article.district && (
          <>
            <span>/</span>
            <Link
              href={`/${locale}/districts/${article.district.slug}`}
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
            <span className="rounded bg-tc-red px-2.5 py-0.5 text-tc-white">
              {categoryName}
            </span>
            {districtName && (
              <span className="rounded bg-tc-surface px-2.5 py-0.5 text-tc-ink-muted">
                {districtName}
              </span>
            )}
            {article.isBreaking && (
              <span className="rounded bg-tc-black px-2.5 py-0.5 text-tc-white">
                {isTelugu ? "బ్రేకింగ్" : "BREAKING"}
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
              {formatIstDateTime(article.publishedAt, locale)}
            </time>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-medium text-tc-ink-muted">
              <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>
                {isTelugu
                  ? `${readingMinutes} నిమిషాల చదువు`
                  : `${readingMinutes} min read`}
              </span>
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
                  src={article.featuredImageUrl}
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
              url={shareUrl}
              locale={locale}
              variant="bar"
            />
            <div className="flex flex-wrap items-center gap-2">
              <ArticleReaderControls
                targetId="article-body-content"
                locale={locale}
              />
              <LanguageSwitcher
                locale={locale}
                alternateLocale={alternateLocale}
                alternateHref={alternateHref}
                variant="inline"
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
            {article.summary && (
              <div className="mt-5 rounded-r-md border-l-4 border-tc-red bg-tc-surface p-3.5 text-sm font-semibold text-tc-black sm:text-base">
                {article.summary}
              </div>
            )}

            <ArticleBodyRenderer
              content={article.content}
              locale={locale}
              bodyId="article-body-content"
              inArticleAd={<AdSlot placement="in_article" locale={locale} />}
            />
          </ArticleCopyProtection>

          {/* Article Media Gallery with Accessible Lightbox */}
          {lightboxItems.length > 0 && (
            <section className="mt-6 space-y-3 border-t border-tc-border pt-5">
              <SectionHeader
                title={isTelugu ? "ఫోటో గ్యాలరీ" : "Photo Gallery"}
              />
              <ArticleGalleryLightbox items={lightboxItems} locale={locale} />
            </section>
          )}

          {/* Author / Reporter Attribution Card */}
          <AuthorAttributionCard
            name={reporterName}
            avatarUrl={byline.avatarUrl}
            initials={byline.initials}
            roleLine={byline.roleLine}
            bio={article.author?.bio ?? null}
            locale={locale}
          />

          {/* Bottom Share & Language Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-tc-border bg-tc-surface px-3.5 py-2.5">
            <ShareButtons
              title={article.title}
              url={shareUrl}
              locale={locale}
              variant="bar"
            />
            <LanguageSwitcher
              locale={locale}
              alternateLocale={alternateLocale}
              alternateHref={alternateHref}
              variant="inline"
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
                {isTelugu
                  ? "తక్షణ వార్తల కోసం తెలంగాణ కవరేజ్ వాట్సాప్ ఛానల్‌లో చేరండి"
                  : "Follow Telangana Coverage on WhatsApp for instant district alerts"}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded bg-[#16A34A] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors group-hover:bg-[#15803D]">
              <span>{isTelugu ? "వాట్సాప్ ఛానల్" : "Join WhatsApp"}</span>
              <span aria-hidden="true">→</span>
            </span>
          </a>

          {/* Continuous Reading Feed directly below the article */}
          {(districtArticles.length > 0 || moreLatestNews.length > 0) && (
            <section className="mt-8 space-y-6 border-t border-tc-border pt-6">
              {districtArticles.length > 0 && districtName && article.district && (
                <div className="space-y-3">
                  <SectionHeader
                    title={
                      isTelugu
                        ? `${districtName} మరిన్ని వార్తలు`
                        : `More ${districtName} District News`
                    }
                    href={`/${locale}/districts/${article.district.slug}`}
                    viewAllLabel={isTelugu ? "అన్నీ →" : "View All →"}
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
                    title={
                      isTelugu ? "మరిన్ని తాజా వార్తలు" : "More Latest News"
                    }
                    href={`/${locale}/news`}
                    viewAllLabel={isTelugu ? "అన్నీ చూడండి →" : "View All →"}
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
                title={isTelugu ? "సంబంధిత వార్తలు" : "Related Stories"}
                href={`/${locale}/categories/${article.category.slug}`}
                viewAllLabel={isTelugu ? "మరిన్ని →" : "View All →"}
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
                title={
                  isTelugu
                    ? `${districtName} వార్తలు`
                    : `More from ${districtName}`
                }
                href={`/${locale}/districts/${article.district.slug}`}
                viewAllLabel={isTelugu ? "అన్నీ →" : "View All →"}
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
