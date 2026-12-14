import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { AdSlot } from "@/components/shared/AdSlot";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { getActiveDistricts, getDistrictBySlug } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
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

  const [district, result] = await Promise.all([
    getDistrictBySlug(slug),
    getPaginatedArticles({ locale, page: 1, pageSize: 1, districtSlug: slug }),
  ]);

  const fallbackDistrict = TELANGANA_DISTRICTS.find((d) => d.slug === slug);
  const nameEn = district?.name_en ?? fallbackDistrict?.name_en ?? "Telangana";
  const nameTe = district?.name_te ?? fallbackDistrict?.name_te ?? "";
  const title = nameTe
    ? `${nameEn} Latest News in Telugu | ${nameTe} తాజా వార్తలు - Telangana Coverage`
    : `${nameEn} Latest News in Telugu - Telangana Coverage`;
  const description = `Latest ${nameEn}${nameTe ? ` (${nameTe})` : ""} district news in Telugu — local politics, crime, development, agriculture, and civic updates on Telangana Coverage.`;
  const canonicalPath = `/${locale}/districts/${slug}`;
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

export default async function DistrictDetailPage({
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

  const [district, dbDistricts, result] = await Promise.all([
    getDistrictBySlug(slug),
    getActiveDistricts(),
    getPaginatedArticles({
      locale,
      page,
      pageSize: 12,
      districtSlug: slug,
    }),
  ]);

  const fallbackDistrict = TELANGANA_DISTRICTS.find((d) => d.slug === slug);
  if (!district && !fallbackDistrict) {
    notFound();
  }

  const districtTitle = district ? district.name_te : fallbackDistrict!.name_te;
  const districtNameEn = district ? district.name_en : fallbackDistrict!.name_en;

  const districtRegion = district?.region ?? fallbackDistrict?.region ?? null;
  const allDistricts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;

  const siteUrl = resolvePublicSiteUrl();
  const pageUrl = `${siteUrl}/${locale}/districts/${slug}`;
  const collectionJsonLd = buildCollectionPageJsonLd({
    siteUrl,
    locale,
    pageUrl,
    name: `${districtNameEn} Latest News in Telugu | ${districtTitle}`,
    description: `Latest Telugu news dispatches and local coverage from ${districtNameEn} (${districtTitle}) district, Telangana.`,
    articles: result.articles,
    spatialCoverageName: `${districtNameEn}, Telangana, India`,
  });

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: `/${locale}` },
          {
            name: "Districts",
            path: `/${locale}/districts`,
          },
          { name: districtTitle, path: `/${locale}/districts/${slug}` },
        ]}
      />
      <JsonLdScript data={collectionJsonLd} />
      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            Home
          </Link>{" "}
          /{" "}
          <Link href={`/${locale}/districts`} className="hover:text-tc-red">
            33 Districts
          </Link>{" "}
          / <span lang="te">{districtTitle}</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
          <span lang="te">{districtTitle}</span>{" "}
          <span className="text-zinc-500 font-bold text-lg sm:text-xl">
            ({districtNameEn} District News)
          </span>
        </h1>
        {districtRegion && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-tc-red">
            {districtRegion}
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
                basePath={`/${locale}/districts/${slug}`}
                currentPage={result.page}
                totalPages={result.totalPages}
              />
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-8 text-center">
              <p className="text-base font-semibold text-tc-black">
                No published articles found for {districtNameEn} yet.
              </p>
              <p className="mt-1 text-sm text-tc-ink-muted">
                District dispatches will appear here once approved and
                published.
              </p>
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />

          <section className="rounded-lg border border-tc-border bg-tc-white p-4">
            <div className="flex items-center justify-between border-b border-tc-border pb-2">
              <h2 className="text-base font-bold uppercase tracking-tight text-tc-black">
                ALL 33 DISTRICTS
              </h2>
              <Link
                href={`/${locale}/districts`}
                className="text-xs font-semibold text-tc-red hover:underline"
              >
                VIEW ALL →
              </Link>
            </div>
            <ul className="mt-3 grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1 text-xs">
              {allDistricts.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/${locale}/districts/${d.slug}`}
                    lang="te"
                    className="block rounded border border-tc-border bg-tc-surface px-2.5 py-1.5 font-medium text-tc-ink-muted hover:border-tc-red hover:text-tc-red"
                  >
                    {d.name_te}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
