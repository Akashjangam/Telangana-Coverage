import Image from "next/image";
import Link from "next/link";
import { DistrictBar } from "@/components/layout/DistrictBar";
import { HeaderCategoryNav } from "@/components/layout/HeaderCategoryNav";
import { HeaderSearchBar } from "@/components/layout/HeaderSearchBar";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import {
  DEFAULT_ACTIVE_CATEGORIES,
  TELANGANA_DISTRICTS,
} from "@/lib/constants/telangana";
import { formatIstDate } from "@/lib/utils/date";
import { isExternalHttpUrl } from "@/lib/utils/media";
import type { Category, District } from "@/types/database";

interface HeaderProps {
  locale: Locale;
  categories?: Category[];
  districts?: District[];
}

export async function Header({ locale, categories, districts }: HeaderProps) {
  const istDate = `${formatIstDate(new Date(), "en", { includeWeekday: true })} (IST)`;
  const [siteSettings, resolvedCategories, resolvedDistricts] =
    await Promise.all([
      getPublicSiteSettings(),
      categories ? Promise.resolve(categories) : getActiveCategories(),
      districts ? Promise.resolve(districts) : getActiveDistricts(),
    ]);
  const navCategories =
    resolvedCategories.length > 0
      ? resolvedCategories
      : DEFAULT_ACTIVE_CATEGORIES;
  const navDistricts =
    resolvedDistricts.length > 0 ? resolvedDistricts : TELANGANA_DISTRICTS;

  const drawerCategories = navCategories.map((c) => ({
    slug: c.slug,
    name_te: c.name_te,
    name_en: c.name_en,
  }));
  const drawerDistricts = navDistricts.map((d) => ({
    slug: d.slug,
    name_te: d.name_te,
    name_en: d.name_en,
  }));
  const whatsappChannelUrl =
    siteSettings.whatsappChannelUrl || DEFAULT_WHATSAPP_CHANNEL_URL;
  const resolvedLogoSrc =
    siteSettings.logoUrl || "/images/telangana-coverage-logo.png";

  return (
    <>
      {/* Top Utility Bar (#121212 Neutral Charcoal) */}
      <div className="w-full max-w-full bg-[#121212] text-white text-[11px]">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 text-zinc-300">
            <span className="truncate font-medium">{istDate}</span>
            <span className="hidden md:inline text-zinc-500">•</span>
            <span className="hidden md:inline shrink-0 font-medium text-zinc-200">
              33 Districts • Telangana State Edition
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <a
              href={whatsappChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <WhatsAppLineIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Join WhatsApp</span>
            </a>
            <SocialIconBar
              links={siteSettings.social}
              locale={locale}
              variant="dark"
              size="compact"
              className="hidden sm:flex"
            />
          </div>
        </div>
      </div>

      {/* Left-Aligned Broadsheet Masthead Row (sticky mobile header bar; scrolls away on desktop) */}
      <header className="sticky top-0 z-40 w-full max-w-full border-b border-zinc-200 bg-white shadow-sm md:static md:shadow-none">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:grid md:grid-cols-[auto_1fr_auto] md:gap-6 lg:px-8">
          {/* Left: Brand Logo */}
          <Link
            href={`/${locale}`}
            className="flex min-w-0 flex-1 items-center rounded md:flex-initial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
          >
            <Image
              src={resolvedLogoSrc}
              alt={siteSettings.brandNameEn || "Telangana Coverage"}
              width={360}
              height={103}
              unoptimized={isExternalHttpUrl(resolvedLogoSrc)}
              priority
              className="h-12 w-auto object-contain sm:h-14 md:h-16"
            />
          </Link>

          {/* Center (Desktop Search) */}
          <div className="hidden md:flex md:justify-center">
            <HeaderSearchBar locale={locale} variant="light" />
          </div>

          {/* Right: Quick Action Buttons (LIVE TV, 33 Districts, Videos) + Mobile Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href={`/${locale}/live`}
                className="inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
              >
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                <span>Live TV</span>
              </Link>
              <Link
                href={`/${locale}/districts`}
                className="rounded border border-zinc-200 bg-[#F4F4F5] px-3 py-1.5 text-xs font-semibold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                33 Districts
              </Link>
              <Link
                href={`/${locale}/videos`}
                className="hidden lg:inline-flex rounded border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                Videos
              </Link>
            </div>

            <div className="flex items-center gap-1.5 md:hidden">
              <HeaderSearchBar locale={locale} variant="light" />
              <MobileNavDrawer
                locale={locale}
                categories={drawerCategories}
                districts={drawerDistricts}
                socialLinks={siteSettings.social}
                whatsappChannelUrl={whatsappChannelUrl}
                logoUrl={siteSettings.logoUrl}
                brandNameEn={siteSettings.brandNameEn}
                brandNameTe={siteSettings.brandNameTe}
                variant="light"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Crisp White Sticky Category Bar with Crimson Underline Active Tab */}
      <HeaderCategoryNav locale={locale} categories={drawerCategories} />

      {/* Compact 33-District Selector Strip */}
      <DistrictBar locale={locale} districts={resolvedDistricts} />
    </>
  );
}
