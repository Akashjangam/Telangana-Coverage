import { Eye } from "lucide-react";
import Link from "next/link";
import type { PublishedArticle } from "@/data/articles";
import { ResponsiveNewsImage } from "@/components/shared/ResponsiveNewsImage";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";
import { formatViewsLabel } from "@/lib/utils/views";
import {
  getCloudinaryVideoPosterUrl,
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

  const resolvedTitle = title ?? "TRENDING";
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
          prefetch={true}
          className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-zinc-200 transition-colors hover:text-white hover:underline"
        >
          VIEW ALL
        </Link>
      </div>

      {/* Compact Horizontal Rows: 72x54px Thumbnail Left + 2-Line Bold Headline Right */}
      <ol className="divide-y divide-tc-border">
        {articles.slice(0, maxItems).map((article, index) => {
          const rank = index + 1;
          const href = `/${article.locale}/news/${article.slug}`;
          const categoryName = article.category.name_te;
          const timestamp = formatRelativeIstTime(article.publishedAt, "en");

          return (
            <li key={article.id} className="group flex items-start gap-3 p-3">
              <Link
                href={href}
                prefetch={true}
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

                  if (isVideo && rawUrl && !displaySrc) {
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
                    <ResponsiveNewsImage
                      src={displaySrc}
                      alt={article.title}
                      sizes="72px"
                      isFallback={isFallback}
                      paddedClassName="bg-white p-1.5"
                      imageClassName="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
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
                  <Link href={href} prefetch={true} className="transition-colors hover:text-tc-red">
                    {article.title}
                  </Link>
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-tc-red">{categoryName}</span>
                  <span className="text-zinc-400">•</span>
                  <time dateTime={article.publishedAt} className="text-zinc-500">
                    {timestamp}
                  </time>
                  <span className="text-zinc-400">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-zinc-500">
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>{formatViewsLabel(article.viewCount)}</span>
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
