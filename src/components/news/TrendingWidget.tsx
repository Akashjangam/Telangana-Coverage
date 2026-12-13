import Image from "next/image";
import Link from "next/link";
import type { PublishedArticle } from "@/data/articles";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";
import {
  BRAND_FALLBACK_LOGO_SRC,
  getCloudinaryVideoPosterUrl,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";

interface TrendingWidgetProps {
  articles: PublishedArticle[];
  locale: Locale;
  title?: string;
  viewAllHref?: string;
  maxItems?: number;
  showRank?: boolean;
  className?: string;
}

export function TrendingWidget({
  articles,
  locale,
  title,
  viewAllHref,
  maxItems = 6,
  showRank = true,
  className,
}: TrendingWidgetProps) {
  if (!articles || articles.length === 0) {
    return null;
  }

  const isTelugu = locale === "te";
  const resolvedTitle = title ?? (isTelugu ? "ట్రెండింగ్" : "TRENDING");
  const resolvedHref = viewAllHref ?? `/${locale}/news`;

  return (
    <section
      aria-label={resolvedTitle}
      className={cn(
        "overflow-hidden rounded border border-zinc-200 bg-white",
        className
      )}
    >
      {/* Solid Charcoal + Broadcast Crimson Accent Header Bar */}
      <div className="flex items-center justify-between border-b-2 border-[#C8102E] bg-[#121212] px-3.5 py-2 text-white">
        <h2 className="text-xs font-extrabold uppercase tracking-wider sm:text-sm">
          {resolvedTitle}
        </h2>
        <Link
          href={resolvedHref}
          className="shrink-0 text-[11px] font-bold text-zinc-200 transition-colors hover:text-white hover:underline"
        >
          {isTelugu ? "అన్నీ →" : "View All →"}
        </Link>
      </div>

      {/* Compact Horizontal Rows: 72x54px Thumbnail Left + 2-Line Bold Headline Right */}
      <ol className="divide-y divide-tc-border">
        {articles.slice(0, maxItems).map((article, index) => {
          const rank = index + 1;
          const href = `/${article.locale}/news/${article.slug}`;
          const categoryName = isTelugu
            ? article.category.name_te
            : article.category.name_en;
          const timestamp = formatRelativeIstTime(
            article.publishedAt,
            article.locale
          );

          return (
            <li key={article.id} className="group flex items-start gap-3 p-3">
              <Link
                href={href}
                className="relative h-[54px] w-[72px] shrink-0 overflow-hidden rounded border border-tc-border bg-white"
              >
                {(() => {
                  const rawUrl = article.featuredImageUrl;
                  const isVideo = isVideoMediaUrl(rawUrl);
                  const displaySrc = isVideo
                    ? getCloudinaryVideoPosterUrl(rawUrl)
                    : rawUrl;
                  const isFallback =
                    Boolean(article.isFallbackImage) ||
                    (!isVideo && (!displaySrc || isFallbackLogoUrl(displaySrc)));

                  if (!isFallback && displaySrc) {
                    return (
                      <Image
                        src={displaySrc}
                        alt={article.title}
                        fill
                        unoptimized={isExternalHttpUrl(displaySrc)}
                        sizes="72px"
                        className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                    );
                  }
                  if (isVideo && rawUrl) {
                    return (
                      <video
                        muted
                        playsInline
                        preload="metadata"
                        src={rawUrl}
                        className="h-full w-full object-cover"
                      />
                    );
                  }
                  return (
                    <div className="flex h-full w-full items-center justify-center bg-white p-1.5">
                      <div className="relative h-full w-full">
                        <Image
                          src={BRAND_FALLBACK_LOGO_SRC}
                          alt={article.title}
                          fill
                          unoptimized
                          sizes="72px"
                          className="object-contain"
                        />
                      </div>
                    </div>
                  );
                })()}

                {showRank && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-xs text-[10px] font-extrabold tabular-nums text-white",
                      rank <= 3 ? "bg-[#C8102E]" : "bg-[#121212]/85"
                    )}
                  >
                    {rank}
                  </span>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-xs font-bold leading-snug text-tc-black sm:text-sm">
                  <Link href={href} className="transition-colors hover:text-tc-red">
                    {article.title}
                  </Link>
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-tc-red">{categoryName}</span>
                  <span className="text-zinc-400">•</span>
                  <time dateTime={article.publishedAt} className="text-zinc-500">
                    {timestamp}
                  </time>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
