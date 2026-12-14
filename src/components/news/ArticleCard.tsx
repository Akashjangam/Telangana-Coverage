import { Eye } from "lucide-react";
import Link from "next/link";
import type { PublishedArticle } from "@/data/articles";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { ResponsiveNewsImage } from "@/components/shared/ResponsiveNewsImage";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { resolveArticleByline } from "@/lib/utils/author";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";
import { formatViewCount, formatViewsLabel } from "@/lib/utils/views";
import {
  getCloudinaryVideoPosterUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";

interface ArticleCardProps {
  article: PublishedArticle;
  variant?: "featured" | "horizontal" | "compact" | "grid";
  showShare?: boolean;
  className?: string;
}

export function ArticleCard({
  article,
  variant = "horizontal",
  showShare,
  className,
}: ArticleCardProps) {
  const href = `/${article.locale}/news/${article.slug}`;
  const shareUrl = href;
  const shouldShowShare = showShare ?? variant === "featured";
  const categoryName = article.category.name_te;
  const districtName = article.district ? article.district.name_te : null;
  const byline = resolveArticleByline(
    article.author,
    article.district,
    article.locale
  );
  const reporterName = byline.displayName;
  const rawMediaUrl = article.featuredImageUrl;
  const isVideoFeature = isVideoMediaUrl(rawMediaUrl);
  const featureThumbUrl = isVideoFeature
    ? getCloudinaryVideoPosterUrl(rawMediaUrl)
    : rawMediaUrl;
  const isFallback =
    Boolean(article.isFallbackImage) ||
    (!isVideoFeature &&
      (!featureThumbUrl || isFallbackLogoUrl(featureThumbUrl)));
  const hasRealPhoto = !isFallback && Boolean(featureThumbUrl);

  const timestamp = formatRelativeIstTime(article.publishedAt, "en");

  if (variant === "featured") {
    return (
      <article
        className={cn(
          "group overflow-hidden rounded border border-zinc-200 bg-white transition-colors hover:border-zinc-300",
          className
        )}
      >
        <Link href={href} prefetch={true} className="block">
          <div
            className={cn(
              "relative aspect-video w-full overflow-hidden border-b border-tc-border",
              hasRealPhoto || (isVideoFeature && rawMediaUrl)
                ? "bg-tc-surface"
                : "bg-white"
            )}
          >
            {isVideoFeature && rawMediaUrl && !featureThumbUrl ? (
              <video
                muted
                playsInline
                preload="metadata"
                src={rawMediaUrl}
                className="h-full w-full object-cover"
              />
            ) : (
              <ResponsiveNewsImage
                src={featureThumbUrl}
                alt={article.title}
                sizes="(max-width: 1024px) 100vw, 66vw"
                priority
                isFallback={isFallback}
                paddedClassName="bg-white p-4 sm:p-8"
                imageClassName="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
              />
            )}
            {article.isBreaking && (
              <span className="absolute left-3 top-3 rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase text-tc-white">
                BREAKING
              </span>
            )}
          </div>
        </Link>

        <div className="p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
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

          <h1 className="mt-2 break-words text-xl font-extrabold leading-snug tracking-tight text-tc-black sm:text-2xl lg:text-[28px]">
            <Link href={href} prefetch={true} className="transition-colors hover:text-tc-red">
              {article.title}
            </Link>
          </h1>

          {article.summary && (
            <p className="mt-2 line-clamp-2 text-sm text-tc-ink-muted sm:line-clamp-3">
              {article.summary}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-tc-border/70 pt-2.5 text-xs text-zinc-600">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-tc-ink-muted">
                <AuthorAvatar
                  name={reporterName}
                  avatarUrl={byline.avatarUrl}
                  initials={byline.initials}
                  size="xs"
                />
                <span className="truncate">{reporterName}</span>
              </span>
              <span>•</span>
              <time dateTime={article.publishedAt} className="shrink-0">
                {timestamp}
              </time>
              <span>•</span>
              <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-zinc-500">
                <Eye className="h-3 w-3" aria-hidden="true" />
                <span>{formatViewsLabel(article.viewCount)}</span>
              </span>
            </div>
            {shouldShowShare && (
              <ShareButtons
                title={article.title}
                url={shareUrl}
                locale={article.locale}
                variant="compact"
              />
            )}
          </div>
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article
        className={cn(
          "group flex items-start gap-2.5 border-b border-tc-border py-2.5 last:border-b-0",
          className
        )}
      >
        {(featureThumbUrl || (isVideoFeature && rawMediaUrl)) && (
          <Link
            href={href}
            prefetch={true}
            className={cn(
              "relative h-14 w-20 shrink-0 overflow-hidden rounded border border-tc-border",
              hasRealPhoto || (isVideoFeature && rawMediaUrl)
                ? "bg-tc-surface"
                : "bg-white"
            )}
          >
            {isVideoFeature && rawMediaUrl && !featureThumbUrl ? (
              <video
                muted
                playsInline
                preload="metadata"
                src={rawMediaUrl}
                className="h-full w-full object-cover"
              />
            ) : (
              <ResponsiveNewsImage
                src={featureThumbUrl}
                alt={article.title}
                sizes="80px"
                isFallback={isFallback}
                paddedClassName="bg-white p-1.5"
                imageClassName="object-cover object-top transition-transform duration-300 group-hover:scale-105"
              />
            )}
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="text-tc-red">{categoryName}</span>
            {districtName && (
              <>
                <span className="text-zinc-400">•</span>
                <span className="text-tc-ink-muted">{districtName}</span>
              </>
            )}
          </div>
          <h3 className="mt-0.5 line-clamp-2 break-words text-sm font-bold leading-snug text-tc-black">
            <Link href={href} prefetch={true} className="transition-colors hover:text-tc-red">
              {article.title}
            </Link>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
            <time dateTime={article.publishedAt} className="shrink-0">
              {timestamp}
            </time>
            <span>•</span>
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{formatViewsLabel(article.viewCount)}</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "grid") {
    return (
      <article
        className={cn(
          "group flex flex-col overflow-hidden rounded border border-zinc-200 bg-white transition-colors hover:border-zinc-300",
          className
        )}
      >
        <Link
          href={href}
          prefetch={true}
          className={cn(
            "relative aspect-video w-full overflow-hidden border-b border-zinc-200",
            hasRealPhoto || (isVideoFeature && rawMediaUrl)
              ? "bg-[#F4F4F5]"
              : "bg-white"
          )}
        >
          {isVideoFeature && rawMediaUrl && !featureThumbUrl ? (
            <video
              muted
              playsInline
              preload="metadata"
              src={rawMediaUrl}
              className="h-full w-full object-cover"
            />
          ) : (
            <ResponsiveNewsImage
              src={featureThumbUrl}
              alt={article.title}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
              isFallback={isFallback}
              paddedClassName="bg-white p-2.5 sm:p-4"
              imageClassName="object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          )}
          {article.isBreaking && (
            <span className="absolute left-2 top-2 rounded bg-[#C8102E] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              BREAKING
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <h3 className="line-clamp-2 break-words text-sm font-bold leading-snug text-tc-black">
            <Link href={href} prefetch={true} className="transition-colors hover:text-tc-red">
              {article.title}
            </Link>
          </h3>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-tc-border/60 pt-2 text-[11px]">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 font-bold">
              <Link
                href={`/${article.locale}/categories/${article.category.slug}`}
                className="rounded bg-tc-red/10 px-1.5 py-0.5 text-tc-red hover:bg-tc-red/20"
              >
                {categoryName}
              </Link>
              {districtName && article.district && (
                <Link
                  href={`/${article.locale}/districts/${article.district.slug}`}
                  className="truncate rounded bg-tc-surface px-1.5 py-0.5 text-tc-ink-muted hover:text-tc-red"
                >
                  {districtName}
                </Link>
              )}
            </div>
            <time
              dateTime={article.publishedAt}
              className="shrink-0 text-zinc-500"
            >
              {timestamp}
            </time>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-500">
            <div className="flex min-w-0 items-center gap-1.5">
              <AuthorAvatar
                name={reporterName}
                avatarUrl={byline.avatarUrl}
                initials={byline.initials}
                size="xs"
                className="h-4 w-4 text-[8px]"
              />
              <span className="truncate font-medium text-tc-ink-muted">
                {reporterName}
              </span>
            </div>
            <span
              className="inline-flex shrink-0 items-center gap-1 tabular-nums text-zinc-500"
              title={formatViewsLabel(article.viewCount)}
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{formatViewCount(article.viewCount)}</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  // Horizontal card: Thumbnail-left / Headline-right on all viewports (mobile 390px+ through desktop)
  return (
    <article
      className={cn(
        "group flex flex-row items-stretch overflow-hidden rounded border border-zinc-200 bg-white transition-colors hover:border-zinc-300",
        className
      )}
    >
      <Link
        href={href}
        prefetch={true}
        className={cn(
          "relative m-2 h-20 w-28 shrink-0 overflow-hidden rounded border border-tc-border sm:m-0 sm:h-auto sm:min-h-[112px] sm:w-44 sm:rounded-none sm:border-0 sm:border-r",
          hasRealPhoto || (isVideoFeature && rawMediaUrl)
            ? "bg-tc-surface"
            : "bg-white"
        )}
      >
        {isVideoFeature && rawMediaUrl && !featureThumbUrl ? (
          <video
            muted
            playsInline
            preload="metadata"
            src={rawMediaUrl}
            className="h-full w-full object-cover"
          />
        ) : (
          <ResponsiveNewsImage
            src={featureThumbUrl}
            alt={article.title}
            sizes="(max-width: 640px) 112px, 176px"
            isFallback={isFallback}
            paddedClassName="bg-white p-2 sm:p-4"
            innerClassName="min-h-[64px] sm:min-h-[80px]"
            imageClassName="object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-2 pr-2.5 sm:p-3">
        <div>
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

          <h2 className="mt-1 line-clamp-2 break-words text-sm font-bold leading-snug text-tc-black sm:text-base">
            <Link href={href} prefetch={true} className="transition-colors hover:text-tc-red">
              {article.title}
            </Link>
          </h2>

          {article.summary && (
            <p className="mt-1 hidden line-clamp-2 text-xs text-tc-ink-muted sm:block">
              {article.summary}
            </p>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-tc-ink-muted">
              <AuthorAvatar
                name={reporterName}
                avatarUrl={byline.avatarUrl}
                initials={byline.initials}
                size="xs"
              />
              <span className="truncate">{reporterName}</span>
            </span>
            <span>•</span>
            <time dateTime={article.publishedAt} className="shrink-0">
              {timestamp}
            </time>
            <span>•</span>
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{formatViewsLabel(article.viewCount)}</span>
            </span>
          </div>
          {shouldShowShare && (
            <ShareButtons
              title={article.title}
              url={shareUrl}
              locale={article.locale}
              variant="compact"
            />
          )}
        </div>
      </div>
    </article>
  );
}
