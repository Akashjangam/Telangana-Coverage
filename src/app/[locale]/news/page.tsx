import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { isValidLocale } from "@/i18n/config";
import { buildPublicListingMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return { title: "Latest News | Telangana Coverage" };
  }

  return buildPublicListingMetadata({
    locale,
    path: "/news",
    title:
      "Latest Telangana News in Telugu | తాజా తెలంగాణ వార్తలు - Telangana Coverage",
    description:
      "Chronological feed of verified breaking and latest Telugu news reports across Telangana and all 33 districts.",
  });
}

export default async function LatestNewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const query = (resolvedSearchParams.q ?? "").trim();
  const page = Math.max(
    1,
    Number.parseInt(resolvedSearchParams.page ?? "1", 10) || 1
  );

  const result = await getPaginatedArticles({
    locale,
    page,
    pageSize: 12,
    searchQuery: query || undefined,
  });

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <div className="border-b-2 border-tc-red pb-4">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-tc-black sm:text-3xl">
          Latest News
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Chronological feed of verified Telugu reports across Telangana and
          beyond.
        </p>

        <form
          action={`/${locale}/news`}
          method="get"
          className="mt-4 flex flex-col gap-2 sm:max-w-xl sm:flex-row"
        >
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search news in Telugu..."
            className="min-h-[40px] min-w-0 flex-1 rounded border border-tc-border bg-tc-white px-4 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[40px] shrink-0 rounded bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
          >
            Search
          </button>
        </form>

        {query && (
          <p className="mt-3 text-sm text-tc-ink-muted">
            {result.totalCount} result(s) for &ldquo;{query}&rdquo;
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
                basePath={`/${locale}/news`}
                currentPage={result.page}
                totalPages={result.totalPages}
                searchParams={{ q: query || undefined }}
              />
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-8 text-center">
              <p className="text-base font-semibold text-tc-black">
                {query
                  ? `No published articles matched "${query}".`
                  : "No published articles are available yet."}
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
