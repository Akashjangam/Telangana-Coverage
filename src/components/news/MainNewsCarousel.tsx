"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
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

interface MainNewsCarouselProps {
  articles: PublishedArticle[];
  locale: Locale;
  className?: string;
}

export function MainNewsCarousel({
  articles,
  locale,
  className,
}: MainNewsCarouselProps) {
  const isTelugu = locale === "te";
  const slides = articles.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [ultraWideSlideIds, setUltraWideSlideIds] = useState<
    Record<string, boolean>
  >({});

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] ?? null;

  function goPrev() {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext() {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  }

  return (
    <section
      aria-label={isTelugu ? "ప్రధాన వార్తలు" : "Main News Carousel"}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={cn(
        "space-y-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red",
        className
      )}
    >
      {/* Carousel Header Bar */}
      <div className="flex items-center justify-between border-b-2 border-[#C8102E] pb-1.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-5 w-1.5 rounded-xs bg-[#C8102E]"
          />
          <h2 className="text-base font-extrabold uppercase tracking-tight text-[#121212] sm:text-lg">
            {isTelugu ? "ప్రధాన వార్తలు" : "MAIN NEWS"}
          </h2>
        </div>

        {slides.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label={isTelugu ? "మునుపటి వార్త" : "Previous slide"}
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-zinc-200 bg-white text-[#121212] transition-colors hover:border-[#C8102E] hover:bg-[#C8102E] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C8102E] sm:h-8 sm:w-8"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isTelugu ? "తదుపరి వార్త" : "Next slide"}
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-zinc-200 bg-white text-[#121212] transition-colors hover:border-[#C8102E] hover:bg-[#C8102E] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C8102E] sm:h-8 sm:w-8"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Main Feature Frame */}
      {activeSlide ? (
        <article className="group relative overflow-hidden rounded border border-zinc-200 bg-[#121212]">
          <Link
            href={`/${activeSlide.locale}/news/${activeSlide.slug}`}
            className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-[#121212]">
              {(() => {
                const rawUrl = activeSlide.featuredImageUrl;
                const isVideo = isVideoMediaUrl(rawUrl);
                const displaySrc = isVideo
                  ? getCloudinaryVideoPosterUrl(rawUrl)
                  : rawUrl;
                const isFallback =
                  Boolean(activeSlide.isFallbackImage) ||
                  (!isVideo &&
                    (!displaySrc || isFallbackLogoUrl(displaySrc))) ||
                  Boolean(ultraWideSlideIds[activeSlide.id]);

                if (isVideo && rawUrl && !isFallback) {
                  return (
                    <>
                      <video
                        muted
                        playsInline
                        preload="metadata"
                        src={rawUrl}
                        className="h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10"
                      />
                    </>
                  );
                }
                if (!isFallback && displaySrc) {
                  return (
                    <>
                      <Image
                        src={displaySrc}
                        alt={activeSlide.title}
                        fill
                        unoptimized={isExternalHttpUrl(displaySrc)}
                        sizes="(max-width: 1024px) 100vw, 66vw"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (
                            img.naturalHeight > 0 &&
                            img.naturalWidth / img.naturalHeight > 2.3
                          ) {
                            setUltraWideSlideIds((prev) => ({
                              ...prev,
                              [activeSlide.id]: true,
                            }));
                          }
                        }}
                        className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                        priority={safeIndex === 0}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10"
                      />
                    </>
                  );
                }

                const fallbackSrc =
                  !activeSlide.isFallbackImage &&
                  displaySrc &&
                  !isFallbackLogoUrl(displaySrc)
                    ? displaySrc
                    : BRAND_FALLBACK_LOGO_SRC;

                return (
                  <>
                    <div className="absolute inset-x-0 top-0 bottom-28 flex items-center justify-center bg-white px-8 py-6 sm:bottom-32 sm:px-16 sm:py-8">
                      <div className="relative h-full w-full">
                        <Image
                          src={fallbackSrc}
                          alt={activeSlide.title}
                          fill
                          unoptimized
                          sizes="(max-width: 1024px) 100vw, 66vw"
                          priority={safeIndex === 0}
                          className="object-contain"
                        />
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[#121212] sm:h-32"
                    />
                  </>
                );
              })()}

              {/* Overlaid Meta + Headline + 2-Line Summary */}
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <span className="rounded bg-[#C8102E] px-2 py-0.5 text-white">
                    {isTelugu
                      ? activeSlide.category.name_te
                      : activeSlide.category.name_en}
                  </span>
                  {activeSlide.district && (
                    <span className="rounded bg-white/95 px-2 py-0.5 text-[#121212]">
                      {isTelugu
                        ? activeSlide.district.name_te
                        : activeSlide.district.name_en}
                    </span>
                  )}
                  <time
                    dateTime={activeSlide.publishedAt}
                    className="ml-auto text-zinc-200"
                  >
                    {formatRelativeIstTime(
                      activeSlide.publishedAt,
                      activeSlide.locale
                    )}
                  </time>
                </div>

                <h1 className="mt-2 line-clamp-2 break-words text-lg font-extrabold leading-snug tracking-tight text-white sm:text-2xl lg:text-[26px]">
                  {activeSlide.title}
                </h1>

                {activeSlide.summary && (
                  <p className="mt-1.5 hidden line-clamp-2 text-xs text-zinc-200 sm:block sm:text-sm">
                    {activeSlide.summary}
                  </p>
                )}
              </div>
            </div>
          </Link>
        </article>
      ) : (
        <div className="relative flex aspect-video w-full items-end overflow-hidden rounded border border-zinc-200 bg-gradient-to-br from-zinc-800 via-[#121212] to-black p-5 text-white">
          <div>
            <span className="inline-block rounded bg-[#C8102E] px-2.5 py-0.5 text-xs font-bold uppercase">
              {isTelugu ? "ప్రధాన వార్త" : "MAIN NEWS"}
            </span>
            <h1 className="mt-2 text-xl font-extrabold leading-snug sm:text-2xl">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల సమగ్ర డిజిటల్ వార్తా వేదిక"
                : "Comprehensive District-Level Journalism Across Telangana"}
            </h1>
            <p className="mt-1 text-xs text-zinc-200 sm:text-sm">
              {isTelugu
                ? "ఎడిటోరియల్ డెస్క్ నుండి కథనాలు ప్రచురించబడిన వెంటనే ఇక్కడ కనిపిస్తాయి."
                : "Lead stories and breaking dispatches will appear here once published."}
            </p>
          </div>
        </div>
      )}

      {/* Slide Indicator Dots */}
      {slides.length > 1 && (
        <div
          role="tablist"
          aria-label={isTelugu ? "ప్రధాన వార్తల స్లైడ్‌లు" : "Featured slides"}
          className="flex items-center justify-center gap-2 pt-0.5"
        >
          {slides.map((slide, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={
                  isTelugu
                    ? `స్లైడ్ ${index + 1}: ${slide.title}`
                    : `Slide ${index + 1}: ${slide.title}`
                }
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]",
                  isActive
                    ? "w-7 bg-[#C8102E]"
                    : "w-2.5 bg-zinc-300 hover:bg-zinc-400"
                )}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
