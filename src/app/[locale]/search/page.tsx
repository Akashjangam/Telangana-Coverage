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
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  const query = (resolvedSearch.q ?? "").trim();
  const siteUrl = resolvePublicSiteUrl();
  const canonicalPath = isValidLocale(locale) ? `/${locale}/search` : "/te/search";

  return {
    metadataBase: new URL(siteUrl),
    title: query
      ? `Search: "${query}" | Telangana Coverage`
      : "Search News | Telangana Coverage",
    description:
      "Search published Telugu news articles across categories and all 33 Telangana districts.",
    alternates: {
      canonical: canonicalPath,
    },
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
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-tc-black sm:text-3xl">
          Search News
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Filter published Telugu reports by keyword, category, and any of the
          33 Telangana districts.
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
              aria-label="Search keyword"
              placeholder="Search news in Telugu..."
              className="min-w-0 flex-1 rounded border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] shrink-0 rounded bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="search-category"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                Category
              </label>
              <select
                id="search-category"
                name="category"
                defaultValue={category}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories
                  .filter((c) => c.slug !== "districts")
                  .map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name_en}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="search-district"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                District (33)
              </label>
              <select
                id="search-district"
                name="district"
                defaultValue={district}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="">All 33 Districts</option>
                {districts.map((dist) => (
                  <option key={dist.slug} value={dist.slug}>
                    {dist.name_te}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="search-sort"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-tc-ink-muted"
              >
                Sort By
              </label>
              <select
                id="search-sort"
                name="sort"
                defaultValue={sort}
                className="w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              >
                <option value="latest">Latest First</option>
                <option value="most_viewed">Most Viewed</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <p className="font-semibold text-tc-ink-muted">
              {result.totalCount} matching article(s) found
              {query ? ` for "${query}"` : ""}
            </p>

            {hasActiveFilters && (
              <Link
                href={`/${locale}/search`}
                className="font-bold text-tc-red hover:underline"
              >
                Clear filters ×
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
                  ? "No published articles matched your search filters."
                  : "No published articles are available yet."}
              </p>
              {hasActiveFilters && (
                <Link
                  href={`/${locale}/search`}
                  className="mt-3 inline-block rounded bg-tc-red px-4 py-1.5 text-xs font-semibold text-tc-white hover:bg-tc-red-dark"
                >
                  Clear filters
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
