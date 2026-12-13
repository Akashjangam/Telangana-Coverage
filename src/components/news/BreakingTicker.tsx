"use client";

import { Flame, Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { BreakingTickerItem } from "@/data/breaking-news";
import type { Locale } from "@/i18n/config";
import {
  BRAND_FALLBACK_LOGO_SRC,
  getCloudinaryVideoPosterUrl,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";

interface BreakingTickerProps {
  items: BreakingTickerItem[];
  locale: Locale;
}

function TickerItemNode({
  item,
  tabIndex,
}: {
  item: BreakingTickerItem;
  tabIndex?: number;
}) {
  const thumbSrc = isVideoMediaUrl(item.thumbnailUrl)
    ? getCloudinaryVideoPosterUrl(item.thumbnailUrl)
    : item.thumbnailUrl;
  const isFallbackThumb = isFallbackLogoUrl(thumbSrc);

  const inner = (
    <>
      {thumbSrc && !isFallbackThumb ? (
        <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-xs border border-zinc-200 bg-zinc-100">
          <Image
            src={thumbSrc}
            alt=""
            fill
            unoptimized={isExternalHttpUrl(thumbSrc)}
            sizes="28px"
            className="object-cover object-top"
          />
        </span>
      ) : thumbSrc ? (
        <span className="flex h-7 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xs border border-zinc-200 bg-white p-0.5">
          <span className="relative block h-full w-full">
            <Image
              src={BRAND_FALLBACK_LOGO_SRC}
              alt=""
              fill
              unoptimized
              sizes="40px"
              className="object-contain"
            />
          </span>
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-red-200 bg-red-50 text-[#C8102E]"
        >
          <Flame className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="whitespace-nowrap text-sm font-semibold text-[#121212] transition-colors group-hover/ticker:text-[#C8102E]">
        {item.text}
      </span>
    </>
  );

  const linkClass =
    "group/ticker inline-flex shrink-0 items-center gap-2.5 rounded py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]";

  if (!item.href) {
    return <span className={linkClass}>{inner}</span>;
  }

  if (item.isExternal) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        className={linkClass}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={item.href} tabIndex={tabIndex} className={linkClass}>
      {inner}
    </Link>
  );
}

export function BreakingTicker({ items, locale }: BreakingTickerProps) {
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);

  if (!items || items.length === 0) {
    return null;
  }

  const isTelugu = locale === "te";
  const hasMultiple = items.length > 1;
  const isPaused = isUserPaused || isHoverPaused || isFocusPaused;
  const durationSeconds = Math.max(22, items.length * 7);

  const trackStyle = {
    "--tc-ticker-duration": `${durationSeconds}s`,
  } as CSSProperties;

  return (
    <div className="w-full border-y border-zinc-200 bg-white text-[#121212]">
      <section
        aria-label={isTelugu ? "స్పాట్ న్యూస్" : "Spot News"}
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseLeave={() => setIsHoverPaused(false)}
        onFocus={() => setIsFocusPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusPaused(false);
          }
        }}
        className="mx-auto flex w-full max-w-[1320px] items-stretch overflow-hidden px-4 sm:px-6 lg:px-8"
      >
        {/* Broadcast Crimson Spot News Badge */}
        <div className="flex min-h-[40px] shrink-0 items-center gap-2 bg-[#C8102E] px-3 py-2 text-xs font-bold uppercase tracking-wide text-white sm:px-4 sm:py-2.5 sm:text-sm">
          <Flame
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-white"
          />
          <span>{isTelugu ? "స్పాట్ న్యూస్" : "SPOT NEWS"}</span>
        </div>

        {/* Crisp White Scrolling Marquee Track */}
        {hasMultiple ? (
          <div className="tc-ticker-viewport relative flex min-w-0 flex-1 items-center overflow-hidden bg-white px-3 py-1.5 sm:px-4 no-scrollbar">
            <div
              className="tc-ticker-track animate-marquee flex w-max items-center"
              data-paused={isPaused ? "true" : "false"}
              style={trackStyle}
            >
              <div className="flex shrink-0 items-center gap-4 pr-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex shrink-0 items-center gap-4"
                  >
                    <TickerItemNode item={item} />
                    <span
                      aria-hidden="true"
                      className="text-xs font-bold text-zinc-300"
                    >
                      •
                    </span>
                  </div>
                ))}
              </div>

              <div
                aria-hidden="true"
                className="tc-ticker-duplicate flex shrink-0 items-center gap-4 pr-4"
              >
                {items.map((item) => (
                  <div
                    key={`dup-${item.id}`}
                    className="flex shrink-0 items-center gap-4"
                  >
                    <TickerItemNode item={item} tabIndex={-1} />
                    <span
                      aria-hidden="true"
                      className="text-xs font-bold text-zinc-300"
                    >
                      •
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto bg-white px-3 py-1.5 sm:px-4 no-scrollbar">
            <TickerItemNode item={items[0]} />
          </div>
        )}

        {/* Compact Accessible Pause / Play Toggle */}
        {hasMultiple && (
          <button
            type="button"
            onClick={() => setIsUserPaused((prev) => !prev)}
            aria-pressed={isUserPaused}
            aria-label={
              isUserPaused
                ? isTelugu
                  ? "స్పాట్ న్యూస్ టిక్కర్ కొనసాగించు"
                  : "Play spot news ticker"
                : isTelugu
                  ? "స్పాట్ న్యూస్ టిక్కర్ ఆపు"
                  : "Pause spot news ticker"
            }
            title={
              isUserPaused
                ? isTelugu
                  ? "కొనసాగించు"
                  : "Play"
                : isTelugu
                  ? "ఆపు"
                  : "Pause"
            }
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border-l border-zinc-200 bg-zinc-50 px-3 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8102E]"
          >
            {isUserPaused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </section>
    </div>
  );
}
