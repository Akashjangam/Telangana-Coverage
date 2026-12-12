import Image from "next/image";
import Link from "next/link";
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
  {
    container: string;
    sizes: string;
    layout: "horizontal" | "card";
    labelEn: string;
    labelTe: string;
  }
> = {
  header_banner: {
    container: "min-h-[84px] w-full max-w-4xl md:min-h-[96px]",
    sizes: "(max-width: 768px) 100vw, 896px",
    layout: "horizontal",
    labelEn: "Top Leaderboard Slot (728×90)",
    labelTe: "టాప్ లీడర్‌బోర్డ్ ప్రకటన స్థలం",
  },
  homepage_hero_top: {
    container: "min-h-[84px] w-full md:min-h-[96px]",
    sizes: "(max-width: 1280px) 100vw, 1200px",
    layout: "horizontal",
    labelEn: "Homepage Top Leaderboard (970×90)",
    labelTe: "హోమ్‌పేజీ టాప్ బ్యానర్ ప్రకటన",
  },
  homepage_sidebar: {
    container: "min-h-[220px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    layout: "card",
    labelEn: "Sidebar Ad Slot (300×250)",
    labelTe: "సైడ్‌బార్ ప్రకటన స్థలం (300×250)",
  },
  homepage_in_feed: {
    container: "min-h-[96px] w-full sm:min-h-[112px]",
    sizes: "(max-width: 1024px) 100vw, 820px",
    layout: "horizontal",
    labelEn: "Homepage Mid-Feed Banner",
    labelTe: "హోమ్‌పేజీ మిడ్-ఫీడ్ ప్రకటన",
  },
  article_sidebar: {
    container: "min-h-[220px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    layout: "card",
    labelEn: "Article Sidebar Ad Slot (300×250)",
    labelTe: "వార్త సైడ్‌బార్ ప్రకటన (300×250)",
  },
  article_in_content: {
    container: "min-h-[104px] w-full",
    sizes: "(max-width: 1024px) 100vw, 728px",
    layout: "horizontal",
    labelEn: "Article In-Content Ad Slot",
    labelTe: "వార్త మధ్య ప్రకటన స్థలం",
  },
  footer: {
    container: "min-h-[88px] w-full",
    sizes: "(max-width: 1280px) 100vw, 1200px",
    layout: "horizontal",
    labelEn: "Footer Leaderboard Banner",
    labelTe: "ఫుటర్ లీడర్‌బోర్డ్ ప్రకటన",
  },
  sidebar_top: {
    container: "min-h-[220px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    layout: "card",
    labelEn: "Sidebar Ad Slot (300×250)",
    labelTe: "సైడ్‌బార్ ప్రకటన స్థలం (300×250)",
  },
  sidebar_bottom: {
    container: "min-h-[220px] w-full",
    sizes: "(max-width: 1024px) 100vw, 360px",
    layout: "card",
    labelEn: "Sidebar Sponsor Slot (300×250)",
    labelTe: "ప్రకటన స్థలం (300×250)",
  },
  in_article: {
    container: "min-h-[104px] w-full",
    sizes: "(max-width: 1024px) 100vw, 728px",
    layout: "horizontal",
    labelEn: "In-Article Sponsor Slot",
    labelTe: "వార్త మధ్య ప్రకటన స్థలం",
  },
  footer_banner: {
    container: "min-h-[88px] w-full",
    sizes: "(max-width: 1280px) 100vw, 1200px",
    layout: "horizontal",
    labelEn: "Footer Leaderboard Banner",
    labelTe: "ఫుటర్ లీడర్‌బోర్డ్ ప్రకటన",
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

    const isHorizontal = spec.layout === "horizontal";

    return (
      <aside
        aria-label={isTelugu ? "ప్రకటన స్థలం" : "Advertisement"}
        className={cn(
          "overflow-hidden rounded-md border border-slate-200 bg-gradient-to-r from-white via-[#F8FAFC] to-red-50/40 shadow-2xs",
          spec.container,
          className
        )}
      >
        <div
          className={cn(
            "flex h-full w-full justify-between gap-3 px-4 py-3.5 sm:px-5",
            isHorizontal
              ? "flex-col items-start sm:flex-row sm:items-center"
              : "flex-col items-center justify-center text-center py-6"
          )}
        >
          <div
            className={cn(
              "min-w-0",
              isHorizontal ? "space-y-1" : "space-y-2 text-center"
            )}
          >
            <div
              className={cn(
                "flex flex-wrap items-center gap-2",
                !isHorizontal && "justify-center"
              )}
            >
              <span className="inline-block rounded bg-[#0F172A] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                {isTelugu ? "ప్రకటన / ADVERTISEMENT" : "ADVERTISEMENT"}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {isTelugu ? spec.labelTe : spec.labelEn}
              </span>
            </div>
            <p className="text-sm font-bold leading-snug text-[#0F172A] sm:text-base">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల పాఠకులను చేరుకోండి — తెలంగాణ కవరేజ్‌లో ప్రకటనలు ఇవ్వండి"
                : "Reach Readers Across All 33 Telangana Districts — Advertise With Telangana Coverage"}
            </p>
          </div>

          <Link
            href={`/${locale}/contact`}
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#DC2626] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-2xs transition-colors hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
          >
            {isTelugu ? "ప్రకటన బుక్ చేయండి" : "Book Ad Space"}
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <div className={cn("flex w-full flex-col items-center", className)}>
      <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {isTelugu ? "ప్రకటన / ADVERTISEMENT" : "ADVERTISEMENT"}
      </span>
      <a
        href={ad.target_url}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={cn(
          "relative block w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xs",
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
