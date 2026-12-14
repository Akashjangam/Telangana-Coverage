"use client";

import Image from "next/image";
import { useState, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils/cn";
import {
  BRAND_FALLBACK_LOGO_SRC,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  optimizeCloudinaryImageUrl,
} from "@/lib/utils/media";

interface ResponsiveNewsImageProps {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  isFallback?: boolean;
  paddedClassName?: string;
  innerClassName?: string;
  imageClassName?: string;
  onUltraWideDetected?: () => void;
}

export function ResponsiveNewsImage({
  src,
  alt,
  sizes,
  priority = false,
  isFallback = false,
  paddedClassName = "bg-white p-2 sm:p-4",
  innerClassName,
  imageClassName = "object-cover object-top",
  onUltraWideDetected,
}: ResponsiveNewsImageProps) {
  const trimmedSrc = src?.trim() || "";
  const urlIsFallback = isFallback || !trimmedSrc || isFallbackLogoUrl(trimmedSrc);
  const [ultraWideSrc, setUltraWideSrc] = useState<string | null>(null);

  const detectedUltraWide = Boolean(trimmedSrc) && ultraWideSrc === trimmedSrc;
  const shouldContain = urlIsFallback || detectedUltraWide;
  const displaySrc = urlIsFallback
    ? BRAND_FALLBACK_LOGO_SRC
    : optimizeCloudinaryImageUrl(trimmedSrc);

  function handleImageLoad(event: SyntheticEvent<HTMLImageElement>) {
    if (shouldContain) return;
    const img = event.currentTarget;
    if (img.naturalHeight > 0 && img.naturalWidth / img.naturalHeight > 2.3) {
      setUltraWideSrc(trimmedSrc);
      onUltraWideDetected?.();
    }
  }

  if (shouldContain) {
    return (
      <span
        className={cn(
          "flex h-full w-full items-center justify-center bg-white",
          paddedClassName
        )}
      >
        <span className={cn("relative block h-full w-full", innerClassName)}>
          <Image
            src={displaySrc}
            alt={alt}
            fill
            unoptimized={urlIsFallback || isExternalHttpUrl(displaySrc)}
            sizes={sizes}
            priority={priority}
            className="object-contain"
          />
        </span>
      </span>
    );
  }

  return (
    <Image
      src={displaySrc}
      alt={alt}
      fill
      unoptimized={isExternalHttpUrl(displaySrc)}
      sizes={sizes}
      priority={priority}
      onLoad={handleImageLoad}
      className={imageClassName}
    />
  );
}
