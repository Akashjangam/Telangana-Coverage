import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import { Pagination } from "@/components/shared/Pagination";
import { getPaginatedArticles } from "@/data/articles";
import { isValidLocale } from "@/i18n/config";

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
  const isTelugu = locale === "te";

  const result = await getPaginatedArticles({
    locale,
    page,
    pageSize: 12,
    searchQuery: query || undefined,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 border-b-2 border-tc-red pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black sm:text-3xl">
          {isTelugu ? "తాజా వార్తలు" : "Latest News"}
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          {isTelugu
            ? "తెలంగాణ, జాతీయ మరియు అంతర్జాతీయ తాజా వార్తల క్రమబద్ధమైన జాబితా."
            : "Chronological feed of verified reports across Telangana and beyond."}
        </p>

        <form
          action={`/${locale}/news`}
          method="get"
          className="mt-4 flex max-w-xl gap-2"
        >
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder={
              isTelugu
                ? "వార్తలు, జిల్లాలు లేదా అంశాలను వెతకండి..."
                : "Search headlines, topics, or districts..."
            }
            className="flex-1 rounded border border-tc-border bg-tc-white px-4 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
          >
            {isTelugu ? "వెతకండి" : "Search"}
          </button>
        </form>

        {query && (
          <p className="mt-3 text-sm text-tc-ink-muted">
            {isTelugu
              ? `"${query}" కోసం ${result.totalCount} ఫలితాలు`
              : `${result.totalCount} result(s) for "${query}"`}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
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
                  ? isTelugu
                    ? `"${query}" కోసం వార్తలు లభించలేదు.`
                    : `No published articles matched "${query}".`
                  : isTelugu
                    ? "ప్రస్తుతం ప్రచురితమైన వార్తలు లేవు."
                    : "No published articles are available yet."}
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />
          <AdSlot placement="sidebar_bottom" locale={locale} />
        </aside>
      </div>
    </div>
  );
}
