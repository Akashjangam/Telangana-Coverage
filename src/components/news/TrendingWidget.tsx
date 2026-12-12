import Link from "next/link";
import { SectionHeader } from "@/components/home/SectionHeader";
import type { PublishedArticle } from "@/data/articles";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";

interface TrendingWidgetProps {
  articles: PublishedArticle[];
  locale: Locale;
  className?: string;
}

export function TrendingWidget({
  articles,
  locale,
  className,
}: TrendingWidgetProps) {
  if (!articles || articles.length === 0) {
    return null;
  }

  const isTelugu = locale === "te";

  return (
    <section
      aria-label={isTelugu ? "ట్రెండింగ్ / అత్యధికంగా చదివినవి" : "Trending / Most Read"}
      className={cn(
        "rounded-md border border-tc-border bg-tc-white p-3.5",
        className
      )}
    >
      <SectionHeader
        title={isTelugu ? "ట్రెండింగ్ వార్తలు" : "Trending / Most Read"}
        href={`/${locale}/news`}
        viewAllLabel={isTelugu ? "అన్నీ →" : "View All →"}
        className="mb-2"
      />

      <ol className="divide-y divide-tc-border">
        {articles.slice(0, 5).map((article, index) => {
          const rank = index + 1;
          const categoryName = isTelugu
            ? article.category.name_te
            : article.category.name_en;
          const districtName = article.district
            ? isTelugu
              ? article.district.name_te
              : article.district.name_en
            : null;
          const timestamp = formatRelativeIstTime(
            article.publishedAt,
            article.locale
          );

          return (
            <li key={article.id} className="flex items-start gap-3 py-2.5 last:pb-0">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-extrabold tabular-nums",
                  rank <= 3
                    ? "bg-tc-red text-tc-white"
                    : "border border-tc-border bg-tc-surface text-tc-black"
                )}
              >
                {rank}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <Link
                    href={`/${article.locale}/categories/${article.category.slug}`}
                    className="text-tc-red hover:underline"
                  >
                    {categoryName}
                  </Link>
                  {districtName && article.district && (
                    <>
                      <span className="text-zinc-400">•</span>
                      <Link
                        href={`/${article.locale}/districts/${article.district.slug}`}
                        className="text-tc-ink-muted hover:text-tc-red"
                      >
                        {districtName}
                      </Link>
                    </>
                  )}
                </div>

                <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-tc-black">
                  <Link
                    href={`/${article.locale}/news/${article.slug}`}
                    className="transition-colors hover:text-tc-red"
                  >
                    {article.title}
                  </Link>
                </h3>

                <time
                  dateTime={article.publishedAt}
                  className="mt-1 block text-[11px] text-zinc-500"
                >
                  {timestamp}
                </time>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
