"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { BreakingTickerItem } from "@/data/breaking-news";
import type { Locale } from "@/i18n/config";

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
  if (!item.href) {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap font-semibold text-tc-black">
        {item.text}
      </span>
    );
  }

  if (item.isExternal) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        className="inline-flex shrink-0 items-center whitespace-nowrap rounded font-semibold text-tc-black transition-colors hover:text-tc-red hover:underline focus-visible:text-tc-red focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red"
      >
        {item.text}
      </a>
    );
  }

  return (
    <Link
      href={item.href}
      tabIndex={tabIndex}
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded font-semibold text-tc-black transition-colors hover:text-tc-red hover:underline focus-visible:text-tc-red focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red"
    >
      {item.text}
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
  const durationSeconds = Math.max(18, items.length * 7);

  const trackStyle = {
    "--tc-ticker-duration": `${durationSeconds}s`,
  } as CSSProperties;

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-4">
      <section
        aria-label={isTelugu ? "బ్రేకింగ్ న్యూస్" : "Breaking news"}
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseLeave={() => setIsHoverPaused(false)}
        onFocus={() => setIsFocusPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusPaused(false);
          }
        }}
        className="flex items-stretch overflow-hidden rounded border border-tc-red/40 bg-tc-white shadow-2xs"
      >
        {/* Bilingual Breaking Badge */}
        <div className="flex shrink-0 items-center gap-1.5 bg-tc-red px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-tc-white sm:px-4 sm:text-xs">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-tc-white animate-pulse"
          />
          <span>{isTelugu ? "బ్రేకింగ్" : "BREAKING"}</span>
        </div>

        {/* Scrolling / Static Ticker Viewport */}
        {hasMultiple ? (
          <div className="tc-ticker-viewport relative flex min-w-0 flex-1 items-center overflow-hidden px-3 py-1.5 text-xs sm:px-4 sm:text-sm no-scrollbar">
            <div
              className="tc-ticker-track flex w-max items-center"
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
                      className="text-xs font-bold text-tc-red/60"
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
                      className="text-xs font-bold text-tc-red/60"
                    >
                      •
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto px-3 py-1.5 text-xs sm:px-4 sm:text-sm no-scrollbar">
            <TickerItemNode item={items[0]} />
          </div>
        )}

        {/* Accessible Pause / Play Toggle when scrolling */}
        {hasMultiple && (
          <button
            type="button"
            onClick={() => setIsUserPaused((prev) => !prev)}
            aria-pressed={isUserPaused}
            aria-label={
              isUserPaused
                ? isTelugu
                  ? "బ్రేకింగ్ న్యూస్ టిక్కర్ కొనసాగించు"
                  : "Play breaking news ticker"
                : isTelugu
                  ? "బ్రేకింగ్ న్యూస్ టిక్కర్ ఆపు"
                  : "Pause breaking news ticker"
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
            className="flex shrink-0 items-center justify-center border-l border-tc-border bg-tc-surface px-2.5 text-tc-ink-muted transition-colors hover:bg-zinc-200 hover:text-tc-black focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tc-red"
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
