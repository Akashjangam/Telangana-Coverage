"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import {
  BRAND_FALLBACK_LOGO_SRC,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";

export interface GalleryLightboxItem {
  id: string;
  publicUrl: string;
  alt: string;
  caption: string | null;
}

interface ArticleGalleryLightboxProps {
  items: GalleryLightboxItem[];
  locale: Locale;
}

export function ArticleGalleryLightbox({
  items,
  locale,
}: ArticleGalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isTelugu = locale === "te";

  useEffect(() => {
    if (activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        );
      } else if (event.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, items.length]);

  if (!items || items.length === 0) {
    return null;
  }

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  const fallbackAlt = isTelugu ? "వార్తా ఫోటో గ్యాలరీ చిత్రం" : "Article gallery photo";

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((item, idx) => {
          const resolvedAlt = item.alt?.trim() || item.caption?.trim() || fallbackAlt;
          const isVideo = isVideoMediaUrl(item.publicUrl);
          return (
          <figure
            key={item.id}
            className="overflow-hidden rounded-md border border-tc-border bg-tc-surface"
          >
            {isVideo ? (
              <div className="aspect-video w-full bg-black">
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={item.publicUrl}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={
                  isTelugu
                    ? `ఫోటో పెద్దదిగా చూడండి: ${resolvedAlt}`
                    : `View photo full screen: ${resolvedAlt}`
                }
                className={
                  isFallbackLogoUrl(item.publicUrl)
                    ? "group relative block aspect-video w-full overflow-hidden bg-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tc-red"
                    : "group relative block aspect-video w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tc-red"
                }
              >
                {isFallbackLogoUrl(item.publicUrl) ? (
                  <div className="flex h-full w-full items-center justify-center bg-white p-4">
                    <div className="relative h-full w-full">
                      <Image
                        src={BRAND_FALLBACK_LOGO_SRC}
                        alt={resolvedAlt}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <Image
                    src={item.publicUrl}
                    alt={resolvedAlt}
                    fill
                    unoptimized={isExternalHttpUrl(item.publicUrl)}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-black/70 px-2 py-1 text-[11px] font-semibold text-white opacity-90 transition-opacity group-hover:opacity-100"
                >
                  <Expand className="h-3 w-3" />
                  <span>{isTelugu ? "చూడండి" : "Zoom"}</span>
                </span>
              </button>
            )}
            {item.caption && (
              <figcaption className="px-3 py-2 text-xs text-tc-ink-muted">
                {item.caption}
              </figcaption>
            )}
          </figure>
          );
        })}
      </div>

      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isTelugu ? "ఫోటో గ్యాలరీ వీక్షకం" : "Photo gallery lightbox"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
        >
          <button
            type="button"
            aria-label={isTelugu ? "గ్యాలరీ మూసివేయండి" : "Close lightbox"}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0"
          />

          <div className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-tc-black text-tc-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 text-xs">
              <span className="font-semibold text-zinc-300 tabular-nums">
                {activeIndex + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label={isTelugu ? "మూసివేయండి" : "Close"}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-zinc-700 text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative aspect-video w-full bg-black">
              <Image
                src={activeItem.publicUrl}
                alt={activeItem.alt?.trim() || activeItem.caption?.trim() || fallbackAlt}
                fill
                sizes="100vw"
                unoptimized
                className="object-contain"
              />

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + items.length) % items.length
                      )
                    }
                    aria-label={isTelugu ? "మునుపటి ఫోటో" : "Previous photo"}
                    className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-tc-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % items.length)
                    }
                    aria-label={isTelugu ? "తరువాతి ఫోటో" : "Next photo"}
                    className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-tc-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {activeItem.caption && (
              <p className="border-t border-zinc-800 px-4 py-3 text-xs text-zinc-300 sm:text-sm">
                {activeItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
