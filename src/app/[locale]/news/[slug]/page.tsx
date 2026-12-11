import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ShareButtons } from "@/components/news/ShareButtons";
import { AdSlot } from "@/components/shared/AdSlot";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import {
  LanguageSwitcher,
  RegisterAlternateRoute,
} from "@/components/shared/LanguageSwitcher";
import { getArticleBySlug, incrementArticleViews } from "@/data/articles";
import { isValidLocale } from "@/i18n/config";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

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
      images: article.featuredImageUrl ? [article.featuredImageUrl] : undefined,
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

  const detail = await getArticleBySlug(locale, slug);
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

  // Increment view count via Supabase RPC without blocking render failures
  await incrementArticleViews(article.id);

  const isTelugu = locale === "te";
  const categoryName = isTelugu
    ? article.category.name_te
    : article.category.name_en;
  const districtName = article.district
    ? isTelugu
      ? article.district.name_te
      : article.district.name_en
    : null;
  const reporterName = article.author
    ? isTelugu && article.author.full_name_te
      ? article.author.full_name_te
      : article.author.full_name
    : isTelugu
      ? "తెలంగాణ కవరేజ్ డెస్క్"
      : "Telangana Coverage Desk";

  const alternateHref = alternateSlug
    ? `/${alternateLocale}/news/${alternateSlug}`
    : null;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const shareUrl = `${siteUrl}/${locale}/news/${article.slug}`;
  const youtubeEmbedUrl = getYouTubeEmbedUrl(article.youtubeVideoId);

  const paragraphs = article.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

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
    <div className="mx-auto max-w-7xl px-4 py-6">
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
        className="mb-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500"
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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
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

            <LanguageSwitcher
              locale={locale}
              alternateLocale={alternateLocale}
              alternateHref={alternateHref}
              variant="inline"
            />
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-tc-black sm:text-4xl">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="mt-3 text-lg font-medium text-tc-ink-muted">
              {article.subtitle}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-y border-tc-border py-3 text-xs text-zinc-600">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-tc-black">
                {reporterName}
              </span>
              <span>•</span>
              <time dateTime={article.publishedAt}>
                {formatIstDateTime(article.publishedAt, locale)}
              </time>
            </div>

            <ShareButtons
              title={article.title}
              url={shareUrl}
              locale={locale}
            />
          </div>

          {article.featuredImageUrl && (
            <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-lg border border-tc-border bg-tc-surface">
              <Image
                src={article.featuredImageUrl}
                alt={article.title}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover"
                priority
              />
            </div>
          )}

          {youtubeEmbedUrl && (
            <div className="mt-6 overflow-hidden rounded-lg border border-tc-border bg-tc-black">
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

          {article.summary && (
            <div className="mt-6 rounded-r-lg border-l-4 border-tc-red bg-tc-surface p-4 text-base font-medium text-tc-black">
              {article.summary}
            </div>
          )}

          <div className="mt-6 space-y-5 text-base text-tc-ink-muted sm:text-lg">
            {paragraphs.map((paragraph, idx) => (
              <div key={idx} className="space-y-5">
                <p className="whitespace-pre-line">{paragraph}</p>
                {idx === 1 && (
                  <AdSlot placement="in_article" locale={locale} />
                )}
              </div>
            ))}
            {paragraphs.length <= 1 && (
              <AdSlot placement="in_article" locale={locale} />
            )}
          </div>

          {/* Article Media Gallery */}
          {galleryMedia.length > 0 && (
            <section className="mt-8 space-y-3 border-t border-tc-border pt-6">
              <h2 className="text-lg font-bold text-tc-black">
                {isTelugu ? "ఫోటో గ్యాలరీ" : "Photo Gallery"}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {galleryMedia.map((media) => {
                  const caption = isTelugu
                    ? media.caption_te || media.caption_en
                    : media.caption_en || media.caption_te;
                  const alt =
                    (isTelugu ? media.alt_text_te : media.alt_text_en) ||
                    media.file_name;

                  return (
                    <figure
                      key={media.id}
                      className="overflow-hidden rounded-lg border border-tc-border bg-tc-surface"
                    >
                      <div className="relative aspect-video w-full">
                        <Image
                          src={media.public_url}
                          alt={alt}
                          fill
                          sizes="(max-width: 640px) 100vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                      {caption && (
                        <figcaption className="px-3 py-2 text-xs text-tc-ink-muted">
                          {caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                })}
              </div>
            </section>
          )}

          <div className="mt-8 border-t border-tc-border pt-4">
            <ShareButtons
              title={article.title}
              url={shareUrl}
              locale={locale}
            />
          </div>
        </article>

        {/* Sidebar: Related & Same-District Articles */}
        <aside className="space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />

          {relatedArticles.length > 0 && (
            <section className="rounded-lg border border-tc-border bg-tc-white p-4">
              <h2 className="border-b-2 border-tc-red pb-2 text-base font-bold text-tc-black">
                {isTelugu ? "సంబంధిత వార్తలు" : "Related Stories"}
              </h2>
              <div className="mt-2">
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

          {districtArticles.length > 0 && districtName && (
            <section className="rounded-lg border border-tc-border bg-tc-white p-4">
              <h2 className="border-b-2 border-tc-red pb-2 text-base font-bold text-tc-black">
                {isTelugu
                  ? `${districtName} మరిన్ని వార్తలు`
                  : `More from ${districtName}`}
              </h2>
              <div className="mt-2">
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
