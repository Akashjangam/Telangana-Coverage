"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import { isExternalHttpUrl } from "@/lib/utils/media";
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from "@/lib/utils/youtube";

interface YouTubeFacadePlayerProps {
  videoIdOrUrl: string;
  title: string;
  locale: Locale;
}

export function YouTubeFacadePlayer({
  videoIdOrUrl,
  title,
  locale,
}: YouTubeFacadePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const isTelugu = locale === "te";
  const resolvedTitle =
    title.trim() ||
    (isTelugu ? "తెలంగాణ కవరేజ్ వీడియో" : "Telangana Coverage video");
  const embedUrl = getYouTubeEmbedUrl(videoIdOrUrl);
  const thumbnailUrl = getYouTubeThumbnailUrl(videoIdOrUrl, "hqdefault");

  if (!embedUrl || !thumbnailUrl) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-tc-black text-xs text-zinc-400">
        {isTelugu ? "చెల్లని వీడియో లింక్" : "Invalid video stream"}
      </div>
    );
  }

  if (isPlaying) {
    return (
      <div className="aspect-video w-full bg-tc-black">
        <iframe
          src={`${embedUrl}?autoplay=1&rel=0`}
          title={resolvedTitle}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsPlaying(true)}
      aria-label={
        isTelugu
          ? `వీడియో ప్లే చేయండి: ${resolvedTitle}`
          : `Play video: ${resolvedTitle}`
      }
      className="group relative aspect-video w-full overflow-hidden bg-tc-black text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tc-red"
    >
      <Image
        src={thumbnailUrl}
        alt={resolvedTitle}
        fill
        unoptimized={isExternalHttpUrl(thumbnailUrl)}
        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/35"
      />
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-tc-red text-tc-white shadow-lg transition-transform duration-200 group-hover:scale-110 group-hover:bg-tc-red-dark"
      >
        <Play className="ml-0.5 h-6 w-6 fill-current" />
      </span>
    </button>
  );
}
