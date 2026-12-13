import Image from "next/image";
import Link from "next/link";
import type { PublishedArticle } from "@/data/articles";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { cn } from "@/lib/utils/cn";
import { formatRelativeIstTime } from "@/lib/utils/date";
import {
  BRAND_FALLBACK_LOGO_SRC,
  getCloudinaryVideoPosterUrl,
  isExternalHttpUrl,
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
  const isTelugu = article.locale === "te";
  const href = `/${article.locale}/news/${article.slug}`;
  const shareUrl = href;
  const shouldShowShare = showShare ?? variant === "featured";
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

  const timestamp = formatRelativeIstTime(article.publishedAt, article.locale);

  if (variant === "featured") {
    return (
      <article
        className={cn(
          "group overflow-hidden rounded border border-zinc-200 bg-white transition-colors hover:border-zinc-300",
          className
        )}
      >
        <Link href={href} className="block">
          <div
            className={cn(
              "relative aspect-video w-full overflow-hidden border-b border-tc-border",
              hasRealPhoto || (isVideoFeature && rawMediaUrl)
                ? "bg-tc-surface"
                : "bg-white"
            )}
          >
            {hasRealPhoto && featureThumbUrl ? (
              <Image
                src={featureThumbUrl}
                alt={article.title}
                fill
                unoptimized={isExternalHttpUrl(featureThumbUrl)}
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                priority
              />
            ) : isVideoFeature && rawMediaUrl ? (
              <video
                muted
                playsInline
                preload="metadata"
                src={rawMediaUrl}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white p-6 sm:p-10">
                <div className="relative h-full w-full">
                  <Image
                    src={BRAND_FALLBACK_LOGO_SRC}
                    alt={article.title}
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    className="object-contain"
                    priority
                  />
                </div>
              </div>
            )}
            {article.isBreaking && (
              <span className="absolute left-3 top-3 rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase text-tc-white">
                {isTelugu ? "బ్రేకింగ్" : "BREAKING"}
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
            <Link href={href} className="transition-colors hover:text-tc-red">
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
              <span className="truncate font-semibold text-tc-ink-muted">
                {reporterName}
              </span>
              <span>•</span>
              <time dateTime={article.publishedAt} className="shrink-0">
                {timestamp}
              </time>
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
            className={cn(
              "relative h-14 w-20 shrink-0 overflow-hidden rounded border border-tc-border",
              hasRealPhoto || (isVideoFeature && rawMediaUrl)
                ? "bg-tc-surface"
                : "bg-white"
            )}
          >
            {hasRealPhoto && featureThumbUrl ? (
              <Image
                src={featureThumbUrl}
                alt={article.title}
                fill
                unoptimized={isExternalHttpUrl(featureThumbUrl)}
                sizes="80px"
                className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
              />
            ) : isVideoFeature && rawMediaUrl ? (
              <video
                muted
                playsInline
                preload="metadata"
                src={rawMediaUrl}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white p-1.5">
                <div className="relative h-full w-full">
                  <Image
                    src={BRAND_FALLBACK_LOGO_SRC}
                    alt={article.title}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-contain"
                  />
                </div>
              </div>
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
            <Link href={href} className="transition-colors hover:text-tc-red">
              {article.title}
            </Link>
          </h3>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
            <time dateTime={article.publishedAt} className="shrink-0">
              {timestamp}
            </time>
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
          className={cn(
            "relative aspect-video w-full overflow-hidden border-b border-zinc-200",
            hasRealPhoto || (isVideoFeature && rawMediaUrl)
              ? "bg-[#F4F4F5]"
              : "bg-white"
          )}
        >
          {hasRealPhoto && featureThumbUrl ? (
            <Image
              src={featureThumbUrl}
              alt={article.title}
              fill
              unoptimized={isExternalHttpUrl(featureThumbUrl)}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : isVideoFeature && rawMediaUrl ? (
            <video
              muted
              playsInline
              preload="metadata"
              src={rawMediaUrl}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-white p-3 sm:p-5">
              <div className="relative h-full w-full">
                <Image
                  src={BRAND_FALLBACK_LOGO_SRC}
                  alt={article.title}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                  className="object-contain"
                />
              </div>
            </div>
          )}
          {article.isBreaking && (
            <span className="absolute left-2 top-2 rounded bg-[#C8102E] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              {isTelugu ? "బ్రేకింగ్" : "BREAKING"}
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <h3 className="line-clamp-2 break-words text-sm font-bold leading-snug text-tc-black">
            <Link href={href} className="transition-colors hover:text-tc-red">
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
        className={cn(
          "relative m-2 h-20 w-28 shrink-0 overflow-hidden rounded border border-tc-border sm:m-0 sm:h-auto sm:min-h-[112px] sm:w-44 sm:rounded-none sm:border-0 sm:border-r",
          hasRealPhoto || (isVideoFeature && rawMediaUrl)
            ? "bg-tc-surface"
            : "bg-white"
        )}
      >
        {hasRealPhoto && featureThumbUrl ? (
          <Image
            src={featureThumbUrl}
            alt={article.title}
            fill
            unoptimized={isExternalHttpUrl(featureThumbUrl)}
            sizes="(max-width: 640px) 112px, 176px"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : isVideoFeature && rawMediaUrl ? (
          <video
            muted
            playsInline
            preload="metadata"
            src={rawMediaUrl}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-white p-2.5 sm:p-4">
            <div className="relative h-full w-full">
              <Image
                src={BRAND_FALLBACK_LOGO_SRC}
                alt={article.title}
                fill
                unoptimized
                sizes="(max-width: 640px) 112px, 176px"
                className="object-contain"
              />
            </div>
          </div>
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
            <Link href={href} className="transition-colors hover:text-tc-red">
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
            <span className="truncate font-medium text-tc-ink-muted">
              {reporterName}
            </span>
            <span>•</span>
            <time dateTime={article.publishedAt} className="shrink-0">
              {timestamp}
            </time>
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
