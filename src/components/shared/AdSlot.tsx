import Image from "next/image";
import Link from "next/link";
import { getActiveAdByPlacement } from "@/data/media-ads";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import { isExternalHttpUrl } from "@/lib/utils/media";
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
  const isHorizontal = spec.layout === "horizontal";

  if (!ad || !ad.image_url?.trim() || !isSafeTargetUrl(ad.target_url)) {
    if (hideWhenEmpty) {
      return null;
    }

    return (
      <aside
        aria-label={isTelugu ? "ప్రకటన స్థలం" : "Advertisement"}
        className={cn(
          "overflow-hidden rounded border border-zinc-200 bg-[#FAFAFA]",
          spec.container,
          className
        )}
      >
        <div
          className={cn(
            "flex h-full w-full justify-between gap-3 px-4 py-3.5 sm:px-5",
            isHorizontal
              ? "flex-col items-start sm:flex-row sm:items-center"
              : "flex-col items-center justify-center py-6 text-center"
          )}
        >
          <div
            className={cn(
              "min-w-0",
              isHorizontal ? "space-y-1" : "space-y-1.5 text-center"
            )}
          >
            <div
              className={cn(
                "flex flex-wrap items-center gap-2",
                !isHorizontal && "justify-center"
              )}
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                {isTelugu ? "ప్రకటన • ADVERTISEMENT" : "ADVERTISEMENT"}
              </span>
              <span className="text-[11px] text-zinc-400">
                ({isTelugu ? spec.labelTe : spec.labelEn})
              </span>
            </div>
            <p className="text-sm font-medium leading-snug text-[#121212]">
              {isTelugu
                ? "తెలంగాణ కవరేజ్‌లో ప్రకటనలు ఇవ్వండి • 33 జిల్లాల పాఠకులను చేరుకోండి"
                : "Advertise on Telangana Coverage • Reach Readers Across All 33 Districts"}
            </p>
          </div>

          <Link
            href={`/${locale}/contact`}
            className="inline-flex shrink-0 items-center justify-center rounded border border-[#C8102E]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#C8102E] transition-colors hover:border-[#C8102E] hover:bg-[#C8102E] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
          >
            {isTelugu ? "యాడ్ డెస్క్‌ను సంప్రదించండి →" : "Contact Ad Desk →"}
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <div className={cn("flex w-full flex-col items-center", className)}>
      <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
        {isTelugu ? "ప్రకటన • ADVERTISEMENT" : "ADVERTISEMENT"}
      </span>
      <a
        href={ad.target_url}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={cn(
          "flex w-full items-center justify-center overflow-hidden rounded border border-zinc-200 bg-[#FAFAFA]",
          isHorizontal ? "px-2 py-2" : "p-2",
          placement === "header_banner" && "max-w-4xl"
        )}
      >
        <Image
          src={ad.image_url}
          alt={ad.alt_text || ad.title}
          width={isHorizontal ? 1200 : 600}
          height={isHorizontal ? 300 : 500}
          unoptimized={isExternalHttpUrl(ad.image_url)}
          sizes={spec.sizes}
          className={
            isHorizontal
              ? "mx-auto h-auto max-h-[110px] w-auto max-w-full object-contain sm:max-h-[150px] lg:max-h-[180px]"
              : "mx-auto h-auto max-h-[320px] w-full object-contain"
          }
        />
      </a>
    </div>
  );
}
