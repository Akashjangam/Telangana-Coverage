import Image from "next/image";
import { getActiveAdByPlacement } from "@/data/media-ads";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import type { AdPlacement } from "@/types/database";

interface AdSlotProps {
  placement: AdPlacement;
  locale: Locale;
  hideWhenEmpty?: boolean;
  className?: string;
}

const PLACEMENT_DIMENSIONS: Record<
  AdPlacement,
  { container: string; sizes: string; labelEn: string; labelTe: string }
> = {
  header_banner: {
    container: "h-[72px] w-full max-w-[728px] md:h-[90px]",
    sizes: "(max-width: 768px) 100vw, 728px",
    labelEn: "Header Banner Ad Slot (728×90)",
    labelTe: "ప్రకటన స్థలం (హెడర్ బ్యానర్ 728×90)",
  },
  homepage_sidebar: {
    container: "min-h-[250px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    labelEn: "Homepage Sidebar Ad Slot (300×250)",
    labelTe: "హోమ్‌పేజీ సైడ్‌బార్ ప్రకటన (300×250)",
  },
  homepage_in_feed: {
    container: "h-[100px] w-full max-w-[728px] sm:h-[120px]",
    sizes: "(max-width: 768px) 100vw, 728px",
    labelEn: "Homepage In-Feed Ad Slot",
    labelTe: "హోమ్‌పేజీ ఫీడ్ ప్రకటన స్థలం",
  },
  article_sidebar: {
    container: "min-h-[250px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    labelEn: "Article Sidebar Ad Slot (300×250)",
    labelTe: "వార్త సైడ్‌బార్ ప్రకటన (300×250)",
  },
  article_in_content: {
    container: "min-h-[120px] w-full",
    sizes: "(max-width: 1024px) 100vw, 728px",
    labelEn: "Article In-Content Ad Slot",
    labelTe: "వార్త మధ్య ప్రకటన స్థలం",
  },
  footer: {
    container: "h-[90px] w-full",
    sizes: "(max-width: 1280px) 100vw, 1200px",
    labelEn: "Footer Banner Ad Slot",
    labelTe: "ఫుటర్ ప్రకటన స్థలం",
  },
  sidebar_top: {
    container: "min-h-[250px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    labelEn: "Sidebar Ad Slot (300×250)",
    labelTe: "సైడ్‌బార్ ప్రకటన స్థలం (300×250)",
  },
  sidebar_bottom: {
    container: "min-h-[250px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    labelEn: "Sidebar Sponsor Slot (300×250)",
    labelTe: "ప్రకటన స్థలం (300×250)",
  },
  in_article: {
    container: "min-h-[120px] w-full",
    sizes: "(max-width: 1024px) 100vw, 728px",
    labelEn: "In-Article Sponsor Slot",
    labelTe: "వార్త మధ్య ప్రకటన స్థలం",
  },
  footer_banner: {
    container: "h-[90px] w-full",
    sizes: "(max-width: 1280px) 100vw, 1200px",
    labelEn: "Footer Banner Ad Slot",
    labelTe: "ఫుటర్ ప్రకటన స్థలం",
  },
};

function isSafeTargetUrl(url: string): boolean {
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

export async function AdSlot({
  placement,
  locale,
  hideWhenEmpty = false,
  className,
}: AdSlotProps) {
  const ad = await getActiveAdByPlacement(placement);
  const isTelugu = locale === "te";
  const spec = PLACEMENT_DIMENSIONS[placement];

  if (!ad || !isSafeTargetUrl(ad.target_url)) {
    if (hideWhenEmpty) {
      return null;
    }
    return (
      <div
        aria-label={isTelugu ? "ప్రకటన స్థలం" : "Advertisement slot"}
        className={cn(
          "flex flex-col items-center justify-center rounded border border-dashed border-tc-border bg-tc-surface px-4 py-3 text-center",
          spec.container,
          className
        )}
      >
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          {isTelugu ? "ప్రకటన / ADVERTISEMENT" : "ADVERTISEMENT / ప్రకటన"}
        </span>
        <span className="mt-1 text-xs font-medium text-tc-ink-muted">
          {isTelugu ? spec.labelTe : spec.labelEn}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {isTelugu ? "ప్రకటన / ADVERTISEMENT" : "ADVERTISEMENT / ప్రకటన"}
      </span>
      <a
        href={ad.target_url}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={cn(
          "relative block overflow-hidden rounded border border-tc-border bg-tc-surface",
          spec.container
        )}
      >
        <Image
          src={ad.image_url}
          alt={ad.alt_text || ad.title}
          fill
          sizes={spec.sizes}
          className="object-cover"
        />
      </a>
    </div>
  );
}
