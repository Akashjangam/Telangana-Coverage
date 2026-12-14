import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { AdSlot } from "@/components/shared/AdSlot";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { getCategoryBySlug, resolveCategorySlugAlias } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { CATEGORY_FALLBACK_LABELS } from "@/lib/constants/telangana";
import { buildCollectionPageJsonLd } from "@/lib/seo/collection-schema";
import { PUBLIC_INDEX_ROBOTS } from "@/lib/seo/metadata";
import {
  buildSocialOpenGraphImage,
  resolvePublicSiteUrl,
} from "@/lib/utils/og-image";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const siteUrl = resolvePublicSiteUrl();

  if (!isValidLocale(locale)) {
    return { metadataBase: new URL(siteUrl), title: "Telangana Coverage" };
  }

  const [category, result] = await Promise.all([
    getCategoryBySlug(slug),
    getPaginatedArticles({ locale, page: 1, pageSize: 1, categorySlug: slug }),
  ]);

  const fallbackLabel =
    CATEGORY_FALLBACK_LABELS[slug] ??
    CATEGORY_FALLBACK_LABELS[resolveCategorySlugAlias(slug)];
  const categoryName = category?.name_en ?? fallbackLabel?.en ?? "News";
  const categoryTe = category?.name_te ?? fallbackLabel?.te ?? "";
  const title = categoryTe
    ? `${categoryName} Latest News in Telugu | ${categoryTe} తాజా వార్తలు - Telangana Coverage`
    : `${categoryName} Latest News in Telugu - Telangana Coverage`;
  const description =
    category?.description_en ||
    `Latest ${categoryName}${categoryTe ? ` (${categoryTe})` : ""} breaking news, ground reports, and updates in Telugu from Telangana Coverage.`;
  const canonicalPath = `/${locale}/categories/${slug}`;
  const ogImage = buildSocialOpenGraphImage(
    result.articles[0]?.featuredImageUrl ?? null,
    title,
    siteUrl
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: PUBLIC_INDEX_ROBOTS,
    alternates: {
      canonical: canonicalPath,
      languages: { "te-IN": canonicalPath },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}${canonicalPath}`,
      siteName: "Telangana Coverage",
      locale: "te_IN",
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: ogImage.url, alt: title }],
    },
  };
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedSearchParams = await searchParams;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const page = Math.max(
    1,
    Number.parseInt(resolvedSearchParams.page ?? "1", 10) || 1
  );

  const [category, result] = await Promise.all([
    getCategoryBySlug(slug),
    getPaginatedArticles({
      locale,
      page,
      pageSize: 12,
      categorySlug: slug,
    }),
  ]);

  const fallbackLabel =
    CATEGORY_FALLBACK_LABELS[slug] ??
    CATEGORY_FALLBACK_LABELS[resolveCategorySlugAlias(slug)];
  if (!category && !fallbackLabel) {
    notFound();
  }

  const categoryNameEn = category ? category.name_en : fallbackLabel.en;
  const categoryNameTe = category ? category.name_te : fallbackLabel.te;
  const categoryTitle = categoryNameEn.toUpperCase();
  const categoryDescription = category ? category.description_en : null;

  const siteUrl = resolvePublicSiteUrl();
  const pageUrl = `${siteUrl}/${locale}/categories/${slug}`;
  const collectionJsonLd = buildCollectionPageJsonLd({
    siteUrl,
    locale,
    pageUrl,
    name: `${categoryNameEn} Latest News in Telugu | ${categoryNameTe}`,
    description:
      categoryDescription ||
      `Latest ${categoryNameEn} (${categoryNameTe}) news updates in Telugu from Telangana Coverage.`,
    articles: result.articles,
  });

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: `/${locale}` },
          { name: categoryTitle, path: `/${locale}/categories/${slug}` },
        ]}
      />
      <JsonLdScript data={collectionJsonLd} />
      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            Home
          </Link>{" "}
          / <span>{categoryTitle}</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
          {categoryTitle}
        </h1>
        {categoryDescription && (
          <p className="mt-1 text-sm text-tc-ink-muted">
            {categoryDescription}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 lg:col-span-8">
          {result.articles.length > 0 ? (
            <>
              <div className="space-y-4">
                {result.articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant="horizontal"
                  />
                ))}
              </div>
              <Pagination
                locale={locale}
                basePath={`/${locale}/categories/${slug}`}
                currentPage={result.page}
                totalPages={result.totalPages}
              />
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-8 text-center">
              <p className="text-base font-semibold text-tc-black">
                No published articles found in {categoryTitle} yet.
              </p>
              <p className="mt-1 text-sm text-tc-ink-muted">
                New verified reports will appear here as soon as they are
                published.
              </p>
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />
          <AdSlot placement="sidebar_bottom" locale={locale} />
        </aside>
      </div>
    </div>
  );
}
