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
  className?: string;
}

export function MastheadLogo({
  logoUrl,
  brandNameEn,
  brandNameTe,
  locale,
  className,
}: MastheadLogoProps) {
  const [imageError, setImageError] = useState(false);
  const isTelugu = locale === "te";
  const showLogoImage = Boolean(logoUrl && !imageError);

  const normalizedEn = brandNameEn.trim() || "TELANGANA COVERAGE";
  const isDefaultSplit = normalizedEn.toUpperCase() === "TELANGANA COVERAGE";

  return (
    <div className={cn("flex flex-col items-center md:items-start", className)}>
      {showLogoImage ? (
        <Image
          src={logoUrl!}
          alt={`${normalizedEn} (${brandNameTe})`}
          width={240}
          height={64}
          unoptimized
          priority
          onError={() => setImageError(true)}
          className="h-10 w-auto max-w-[220px] object-contain sm:h-12"
        />
      ) : isDefaultSplit ? (
        <span className="text-xl font-extrabold tracking-tight text-tc-black sm:text-2xl lg:text-3xl">
          <span className="text-tc-red">TELANGANA</span> COVERAGE
        </span>
      ) : (
        <span className="text-xl font-extrabold tracking-tight text-tc-black sm:text-2xl lg:text-3xl">
          {normalizedEn}
        </span>
      )}

      <span className="mt-0.5 text-xs font-semibold text-tc-ink-muted sm:text-sm">
        {brandNameTe} •{" "}
        {isTelugu ? "నిజాయితీ గల జర్నలిజం" : "Independent Digital News"}
      </span>
    </div>
  );
}
