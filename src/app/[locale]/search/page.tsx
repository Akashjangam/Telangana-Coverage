import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import {
  DEFAULT_ACTIVE_CATEGORIES,
  TELANGANA_DISTRICTS,
} from "@/lib/constants/telangana";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  const query = (resolvedSearch.q ?? "").trim();
  const isTelugu = locale === "te";

  return {
    title: query
      ? isTelugu
        ? `శోధన: "${query}" | తెలంగాణ కవరేజ్`
        : `Search: "${query}" | Telangana Coverage`
      : isTelugu
        ? "వార్తల శోధన | తెలంగాణ కవరేజ్"
        : "Search News | Telangana Coverage",
    description: isTelugu
      ? "తెలంగాణ కవరేజ్‌లో వార్తలు, జిల్లాలు మరియు విభాగాలను వెతకండి."
      : "Search published articles across categories and all 33 Telangana districts.",
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    district?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const [{ locale }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  if (!isValidLocale(locale)) {
    notFound();
  }

  const query = (resolvedSearchParams.q ?? "").trim();
  const category = (resolvedSearchParams.category ?? "").trim();
  const district = (resolvedSearchParams.district ?? "").trim();
  const sort: "latest" | "most_viewed" =
    resolvedSearchParams.sort === "most_viewed" ? "most_viewed" : "latest";
  const page = Math.max(
    1,
    Number.parseInt(resolvedSearchParams.page ?? "1", 10) || 1
  );
  const isTelugu = locale === "te";

  const [dbCategories, dbDistricts, result] = await Promise.all([
    getActiveCategories(),
    getActiveDistricts(),
    getPaginatedArticles({
      locale,
      page,
      pageSize: 12,
      categorySlug: category || undefined,
      districtSlug: district || undefined,
      searchQuery: query || undefined,
      sort,
    }),
  ]);

  const categories =
    dbCategories.length > 0 ? dbCategories : DEFAULT_ACTIVE_CATEGORIES;
  const districts = dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;

  const hasActiveFilters = Boolean(
    query || category || district || sort !== "latest"
  );

  const paginationSearchParams: Record<string, string | undefined> = {
    q: query || undefined,
    category: category || undefined,
    district: district || undefined,
    sort: sort !== "latest" ? sort : undefined,
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <div className="border-b-2 border-tc-red pb-5">
        <h1 className="text-2xl font-extrabold text-tc-black sm:text-3xl">
          {isTelugu ? "వార్తల శోధన" : "Search News"}
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          {isTelugu
            ? "కీవర్డ్, వార్తా విభాగం మరియు 33 జిల్లాల వారీగా వార్తలను వడపోయండి."
            : "Filter published reports by keyword, category, and any of the 33 Telangana districts."}
        </p>

        <form
          action={`/${locale}/search`}
          method="get"
          className="mt-4 space-y-3 rounded-lg border border-tc-border bg-tc-surface p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              name="q"
              defaultValue={query}
              aria-label={isTelugu ? "వార్తల కీవర్డ్" : "Search keyword"}
              placeholder={
                isTelugu
                  ? "వార్తలు, జిల్లాలు లేదా అంశాలను వెతకండి..."
                  : "Search headlines, topics, or keywords..."
              }
              className="min-w-0 flex-1 rounded border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] shrink-0 rounded bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              {isTelugu ? "వెతకండి" : "Search"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="search-category"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                {isTelugu ? "విభాగం" : "Category"}
              </label>
              <select
                id="search-category"
                name="category"
                defaultValue={category}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="">
                  {isTelugu ? "అన్ని విభాగాలు" : "All Categories"}
                </option>
                {categories
                  .filter((c) => c.slug !== "districts")
                  .map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {isTelugu ? cat.name_te : cat.name_en}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="search-district"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                {isTelugu ? "జిల్లా (33)" : "District (33)"}
              </label>
              <select
                id="search-district"
                name="district"
                defaultValue={district}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="">
                  {isTelugu ? "అన్ని జిల్లాలు" : "All 33 Districts"}
                </option>
                {districts.map((dist) => (
                  <option key={dist.slug} value={dist.slug}>
                    {isTelugu ? dist.name_te : dist.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="search-sort"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                {isTelugu ? "క్రమం" : "Sort By"}
              </label>
              <select
                id="search-sort"
                name="sort"
                defaultValue={sort}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="latest">
                  {isTelugu ? "తాజా వార్తలు (Latest)" : "Latest First"}
                </option>
                <option value="most_viewed">
                  {isTelugu ? "అత్యధికంగా చదివినవి (Most Viewed)" : "Most Viewed"}
                </option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <p className="font-semibold text-tc-ink-muted">
              {isTelugu
                ? `మొత్తం ${result.totalCount} ఫలితాలు లభించాయి`
                : `${result.totalCount} matching article(s) found`}
              {query ? (isTelugu ? ` — "${query}"` : ` for "${query}"`) : ""}
            </p>

            {hasActiveFilters && (
              <Link
                href={`/${locale}/search`}
                className="font-bold text-tc-red hover:underline"
              >
                {isTelugu ? "ఫిల్టర్లను క్లియర్ చేయండి ×" : "Clear filters ×"}
              </Link>
            )}
          </div>
        </form>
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
                basePath={`/${locale}/search`}
                currentPage={result.page}
                totalPages={result.totalPages}
                searchParams={paginationSearchParams}
              />
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-8 text-center">
              <p className="text-base font-semibold text-tc-black">
                {hasActiveFilters
                  ? isTelugu
                    ? "మీ ఎంచుకున్న ఫిల్టర్లకు సరిపోయే వార్తలు లభించలేదు."
                    : "No published articles matched your search filters."
                  : isTelugu
                    ? "ప్రస్తుతం ప్రచురితమైన వార్తలు లేవు."
                    : "No published articles are available yet."}
              </p>
              {hasActiveFilters && (
                <Link
                  href={`/${locale}/search`}
                  className="mt-3 inline-block rounded bg-tc-red px-4 py-1.5 text-xs font-semibold text-tc-white hover:bg-tc-red-dark"
                >
                  {isTelugu ? "ఫిల్టర్లను తొలగించండి" : "Clear filters"}
                </Link>
              )}
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />
        </aside>
      </div>
    </div>
  );
}
