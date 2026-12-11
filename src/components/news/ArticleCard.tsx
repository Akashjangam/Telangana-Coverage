import Image from "next/image";
import Link from "next/link";
import type { PublishedArticle } from "@/data/articles";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";

interface ArticleCardProps {
  article: PublishedArticle;
  variant?: "featured" | "horizontal" | "compact";
  className?: string;
}

export function ArticleCard({
  article,
  variant = "horizontal",
  className,
}: ArticleCardProps) {
  const isTelugu = article.locale === "te";
  const href = `/${article.locale}/news/${article.slug}`;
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
  const timestamp = formatRelativeIstTime(article.publishedAt, article.locale);

  if (variant === "featured") {
    return (
      <article
        className={cn(
          "group overflow-hidden rounded-lg border border-tc-border bg-tc-white shadow-xs transition-shadow hover:shadow-md",
          className
        )}
      >
        <Link href={href} className="block">
          <div className="relative aspect-video w-full overflow-hidden bg-tc-surface border-b border-tc-border">
            {article.featuredImageUrl ? (
              <Image
                src={article.featuredImageUrl}
                alt={article.title}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                priority
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-medium text-tc-ink-muted">
                {isTelugu ? "తెలంగాణ కవరేజ్" : "TELANGANA COVERAGE"}
              </div>
            )}
            {article.isBreaking && (
              <span className="absolute left-3 top-3 rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase text-tc-white">
                {isTelugu ? "బ్రేకింగ్" : "BREAKING"}
              </span>
            )}
          </div>
        </Link>

        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link
              href={`/${article.locale}/categories/${article.category.slug}`}
              className="rounded bg-tc-red/10 px-2 py-0.5 text-tc-red hover:bg-tc-red/20"
            >
              {categoryName}
            </Link>
            {districtName && article.district && (
              <Link
                href={`/${article.locale}/districts/${article.district.slug}`}
                className="rounded bg-tc-surface px-2 py-0.5 text-tc-ink-muted hover:text-tc-red"
              >
                {districtName}
              </Link>
            )}
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-tc-black sm:text-3xl">
            <Link href={href} className="hover:text-tc-red transition-colors">
              {article.title}
            </Link>
          </h1>

          {article.summary && (
            <p className="mt-2.5 line-clamp-3 text-sm text-tc-ink-muted sm:text-base">
              {article.summary}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-zinc-600">
            <span className="font-medium text-tc-ink-muted">{reporterName}</span>
            <span>•</span>
            <time dateTime={article.publishedAt}>{timestamp}</time>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article
        className={cn(
          "group flex items-start gap-3 border-b border-tc-border py-3 last:border-b-0",
          className
        )}
      >
        {article.featuredImageUrl && (
          <Link
            href={href}
            className="relative h-16 w-24 shrink-0 overflow-hidden rounded border border-tc-border bg-tc-surface"
          >
            <Image
              src={article.featuredImageUrl}
              alt={article.title}
              fill
              sizes="96px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="text-tc-red">{categoryName}</span>
            {districtName && (
              <>
                <span className="text-zinc-400">•</span>
                <span className="text-tc-ink-muted">{districtName}</span>
              </>
            )}
          </div>
          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-tc-black">
            <Link href={href} className="hover:text-tc-red transition-colors">
              {article.title}
            </Link>
          </h3>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
            <span className="truncate">{reporterName}</span>
            <span>•</span>
            <time dateTime={article.publishedAt} className="shrink-0">
              {timestamp}
            </time>
          </div>
        </div>
      </article>
    );
  }

  // Horizontal / Standard card
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white transition-shadow hover:shadow-sm sm:flex-row",
        className
      )}
    >
      <Link
        href={href}
        className="relative aspect-video w-full shrink-0 overflow-hidden bg-tc-surface sm:aspect-auto sm:w-48 md:w-56"
      >
        {article.featuredImageUrl ? (
          <Image
            src={article.featuredImageUrl}
            alt={article.title}
            fill
            sizes="(max-width: 640px) 100vw, 224px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full min-h-[120px] w-full items-center justify-center text-xs font-medium text-tc-ink-muted">
            {isTelugu ? "తెలంగాణ కవరేజ్" : "TELANGANA COVERAGE"}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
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

          <h2 className="mt-1.5 line-clamp-2 text-base font-bold text-tc-black sm:text-lg">
            <Link href={href} className="hover:text-tc-red transition-colors">
              {article.title}
            </Link>
          </h2>

          {article.summary && (
            <p className="mt-1.5 line-clamp-2 text-xs text-tc-ink-muted sm:text-sm">
              {article.summary}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span className="font-medium text-tc-ink-muted">{reporterName}</span>
          <span>•</span>
          <time dateTime={article.publishedAt}>{timestamp}</time>
        </div>
      </div>
    </article>
  );
}
