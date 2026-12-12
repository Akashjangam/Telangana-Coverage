"use client";

import { Pause, Play, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { BreakingTickerItem } from "@/data/breaking-news";
import type { Locale } from "@/i18n/config";

interface BreakingTickerProps {
  items: BreakingTickerItem[];
  locale: Locale;
}

function TickerItemChip({
  item,
  tabIndex,
}: {
  item: BreakingTickerItem;
  tabIndex?: number;
}) {
  const inner = (
    <>
      {item.thumbnailUrl ? (
        <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-xs border border-white/15 bg-zinc-800">
          <Image
            src={item.thumbnailUrl}
            alt=""
            fill
            sizes="24px"
            className="object-cover"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs bg-[#DC2626]/20 text-[#DC2626]"
        >
          <Zap className="h-3 w-3" />
        </span>
      )}
      <span className="whitespace-nowrap font-bold">{item.text}</span>
    </>
  );

  const chipClass =
    "inline-flex shrink-0 items-center gap-2 rounded border border-slate-700 bg-slate-800/95 px-2.5 py-1 text-xs text-white transition-colors hover:border-[#DC2626] hover:text-red-200 focus-visible:border-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm";

  if (!item.href) {
    return <span className={chipClass}>{inner}</span>;
  }

  if (item.isExternal) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        className={chipClass}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={item.href} tabIndex={tabIndex} className={chipClass}>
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
        className="flex items-stretch overflow-hidden rounded-md border border-slate-800 bg-[#0F172A] text-white shadow-xs"
      >
        {/* Bilingual Flash News Badge */}
        <div className="flex shrink-0 items-center gap-1.5 bg-[#DC2626] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white sm:px-4 sm:text-xs">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-white animate-pulse"
          />
          <span>{isTelugu ? "ఫ్లాష్ న్యూస్" : "FLASH NEWS"}</span>
        </div>

        {/* Scrolling / Static Ticker Viewport */}
        {hasMultiple ? (
          <div className="tc-ticker-viewport relative flex min-w-0 flex-1 items-center overflow-hidden bg-[#0F172A] px-3 py-1.5 sm:px-4 no-scrollbar">
            <div
              className="tc-ticker-track flex w-max items-center"
              data-paused={isPaused ? "true" : "false"}
              style={trackStyle}
            >
              <div className="flex shrink-0 items-center gap-3 pr-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex shrink-0 items-center gap-3"
                  >
                    <TickerItemChip item={item} />
                  </div>
                ))}
              </div>

              <div
                aria-hidden="true"
                className="tc-ticker-duplicate flex shrink-0 items-center gap-3 pr-3"
              >
                {items.map((item) => (
                  <div
                    key={`dup-${item.id}`}
                    className="flex shrink-0 items-center gap-3"
                  >
                    <TickerItemChip item={item} tabIndex={-1} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto bg-[#0F172A] px-3 py-1.5 sm:px-4 no-scrollbar">
            <TickerItemChip item={items[0]} />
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
                  ? "ఫ్లాష్ న్యూస్ టిక్కర్ కొనసాగించు"
                  : "Play flash news ticker"
                : isTelugu
                  ? "ఫ్లాష్ న్యూస్ టిక్కర్ ఆపు"
                  : "Pause flash news ticker"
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
            className="flex shrink-0 items-center justify-center border-l border-slate-800 bg-slate-900 px-3 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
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
