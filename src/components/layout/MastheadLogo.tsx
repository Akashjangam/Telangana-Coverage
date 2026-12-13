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
  theme?: "light" | "dark";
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
  align = "left",
  theme = "light",
  className,
}: MastheadLogoProps) {
  const [imageError, setImageError] = useState(false);
  const isTelugu = locale === "te";
  const isDarkTheme = theme === "dark";
  const effectiveLogoUrl = logoUrl || "/images/telangana-coverage-logo.png";
  const canRenderLogoImage = isValidLogoImageUrl(effectiveLogoUrl);
  const showLogoImage = Boolean(
    canRenderLogoImage && effectiveLogoUrl && !imageError
  );

  const normalizedEn = brandNameEn.trim() || "TELANGANA COVERAGE";
  const isDefaultSplit = normalizedEn.toUpperCase() === "TELANGANA COVERAGE";

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col",
        align === "center" ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      {showLogoImage ? (
        <Image
          src={effectiveLogoUrl}
          alt={`${normalizedEn} (${brandNameTe})`}
          width={240}
          height={64}
          unoptimized
          priority
          onError={() => setImageError(true)}
          className={cn(
            "h-10 w-auto max-w-[200px] object-contain sm:h-12 sm:max-w-[240px]",
            isDarkTheme && "rounded-sm bg-white px-2 py-1"
          )}
        />
      ) : isDefaultSplit ? (
        <span
          className={cn(
            "break-words text-base font-extrabold tracking-tight sm:text-2xl lg:text-[26px]",
            isDarkTheme ? "text-white" : "text-[#121212]"
          )}
        >
          <span className="text-[#C8102E]">TELANGANA</span> COVERAGE
        </span>
      ) : (
        <span
          className={cn(
            "break-words text-base font-extrabold tracking-tight sm:text-2xl lg:text-[26px]",
            isDarkTheme ? "text-white" : "text-[#121212]"
          )}
        >
          {normalizedEn}
        </span>
      )}

      <span
        className={cn(
          "mt-0.5 truncate max-w-full text-[11px] font-semibold sm:text-xs",
          isDarkTheme ? "text-zinc-300" : "text-zinc-600"
        )}
      >
        {brandNameTe} •{" "}
        {isTelugu ? "నిజాయితీ గల జర్నలిజం" : "Independent Digital News"}
      </span>
    </div>
  );
}
