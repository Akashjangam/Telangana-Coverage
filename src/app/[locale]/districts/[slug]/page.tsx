import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { getActiveDistricts, getDistrictBySlug } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";

export const revalidate = 60;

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
  const isTelugu = locale === "te";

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

  const districtTitle = district
    ? isTelugu
      ? district.name_te
      : district.name_en
    : isTelugu
      ? fallbackDistrict!.name_te
      : fallbackDistrict!.name_en;

  const districtRegion = district?.region ?? fallbackDistrict?.region ?? null;
  const allDistricts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
          {
            name: isTelugu ? "జిల్లాలు" : "Districts",
            path: `/${locale}/districts`,
          },
          { name: districtTitle, path: `/${locale}/districts/${slug}` },
        ]}
      />
      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            {isTelugu ? "హోమ్" : "Home"}
          </Link>{" "}
          /{" "}
          <Link href={`/${locale}/districts`} className="hover:text-tc-red">
            {isTelugu ? "జిల్లాలు" : "Districts"}
          </Link>{" "}
          / <span>{districtTitle}</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
          {isTelugu
            ? `${districtTitle} జిల్లా వార్తలు`
            : `${districtTitle} District News`}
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
                {isTelugu
                  ? `${districtTitle} జిల్లాలో ప్రస్తుతం ప్రచురితమైన వార్తలు లేవు.`
                  : `No published articles found for ${districtTitle} yet.`}
              </p>
              <p className="mt-1 text-sm text-tc-ink-muted">
                {isTelugu
                  ? "జిల్లా ప్రతినిధుల నుండి వార్తలు ప్రచురించబడిన వెంటనే ఇక్కడ కనిపిస్తాయి."
                  : "District dispatches will appear here once approved and published."}
              </p>
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />

          <section className="rounded-lg border border-tc-border bg-tc-white p-4">
            <div className="flex items-center justify-between border-b border-tc-border pb-2">
              <h2 className="text-base font-bold text-tc-black">
                {isTelugu ? "ఇతర జిల్లాలు" : "All 33 Districts"}
              </h2>
              <Link
                href={`/${locale}/districts`}
                className="text-xs font-semibold text-tc-red hover:underline"
              >
                {isTelugu ? "అన్నీ →" : "Directory →"}
              </Link>
            </div>
            <ul className="mt-3 grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1 text-xs">
              {allDistricts.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/${locale}/districts/${d.slug}`}
                    className="block rounded border border-tc-border bg-tc-surface px-2.5 py-1.5 font-medium text-tc-ink-muted hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? d.name_te : d.name_en}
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
