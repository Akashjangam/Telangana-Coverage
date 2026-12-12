"use client";

import Image from "next/image";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface MastheadLogoProps {
  logoUrl: string | null;
  brandNameEn: string;
  brandNameTe: string;
  locale: Locale;
  align?: "left" | "center";
  className?: string;
}

const IMAGE_PATH_EXT_RE = /\.(png|jpe?g|webp|svg|gif|avif)(\?.*)?$/i;

function isValidLogoImageUrl(rawUrl: string | null | undefined): boolean {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return IMAGE_PATH_EXT_RE.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();

    if (host === "res.cloudinary.com") {
      return parsed.pathname.length > 1;
    }
    if (host.endsWith(".supabase.co")) {
      return parsed.pathname.startsWith("/storage/v1/object/public/");
    }
    if (host === "i.ytimg.com" || host === "img.youtube.com") {
      return parsed.pathname.length > 1;
    }
    return false;
  } catch {
    return false;
  }
}

export function MastheadLogo({
  logoUrl,
  brandNameEn,
  brandNameTe,
  locale,
  align = "center",
  className,
}: MastheadLogoProps) {
  const [imageError, setImageError] = useState(false);
  const isTelugu = locale === "te";
  const canRenderLogoImage = isValidLogoImageUrl(logoUrl);
  const showLogoImage = Boolean(canRenderLogoImage && logoUrl && !imageError);

  const normalizedEn = brandNameEn.trim() || "TELANGANA COVERAGE";
  const isDefaultSplit = normalizedEn.toUpperCase() === "TELANGANA COVERAGE";

  return (
    <div
      className={cn(
        "flex flex-col",
        align === "center"
          ? "items-center text-center"
          : "items-center md:items-start",
        className
      )}
    >
      {showLogoImage ? (
        <Image
          src={logoUrl!}
          alt={`${normalizedEn} (${brandNameTe})`}
          width={240}
          height={64}
          unoptimized
          priority
          onError={() => setImageError(true)}
          className="h-10 w-auto max-w-[200px] object-contain sm:h-12 sm:max-w-[240px]"
        />
      ) : isDefaultSplit ? (
        <span className="text-lg font-extrabold tracking-tight text-tc-black sm:text-2xl lg:text-[28px]">
          <span className="text-tc-red">TELANGANA</span> COVERAGE
        </span>
      ) : (
        <span className="text-lg font-extrabold tracking-tight text-tc-black sm:text-2xl lg:text-[28px]">
          {normalizedEn}
        </span>
      )}

      <span className="mt-0.5 text-[11px] font-semibold text-tc-ink-muted sm:text-xs">
        {brandNameTe} •{" "}
        {isTelugu ? "నిజాయితీ గల జర్నలిజం" : "Independent Digital News"}
      </span>
    </div>
  );
}
