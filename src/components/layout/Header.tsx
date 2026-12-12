import Link from "next/link";
import { DistrictBar } from "@/components/layout/DistrictBar";
import { HeaderCategoryNav } from "@/components/layout/HeaderCategoryNav";
import { HeaderSearchBar } from "@/components/layout/HeaderSearchBar";
import { MastheadLogo } from "@/components/layout/MastheadLogo";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import {
  DEFAULT_ACTIVE_CATEGORIES,
  TELANGANA_DISTRICTS,
} from "@/lib/constants/telangana";
import { formatIstDate } from "@/lib/utils/date";
import type { Category, District } from "@/types/database";

interface HeaderProps {
  locale: Locale;
  categories?: Category[];
  districts?: District[];
}

export async function Header({ locale, categories, districts }: HeaderProps) {
  const isTelugu = locale === "te";
  const istDate = `${formatIstDate(new Date(), locale, { includeWeekday: true })} (IST)`;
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

  return (
    <header className="w-full max-w-full bg-white">
      {/* Top Utility Bar (#121212 Neutral Charcoal) */}
      <div className="bg-[#121212] text-white text-[11px]">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 text-zinc-300">
            <span className="truncate font-medium">{istDate}</span>
            <span className="hidden md:inline text-zinc-500">•</span>
            <span className="hidden md:inline shrink-0 font-medium text-zinc-200">
              {isTelugu
                ? "33 జిల్లాలు • తెలంగాణ రాష్ట్ర ఎడిషన్"
                : "33 Districts • Telangana State Edition"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <SocialIconBar
              links={siteSettings.social}
              locale={locale}
              variant="dark"
              size="compact"
              className="hidden sm:flex"
            />
            <LanguageSwitcher locale={locale} variant="header" />
          </div>
        </div>
      </div>

      {/* Left-Aligned Broadsheet Masthead Row */}
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:grid md:grid-cols-[auto_1fr_auto] md:gap-6 lg:px-8">
          {/* Left: Brand Logo / Bilingual Wordmark */}
          <Link
            href={`/${locale}`}
            className="flex min-w-0 flex-1 items-center rounded md:flex-initial focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
          >
            <MastheadLogo
              logoUrl={siteSettings.logoUrl}
              brandNameEn={siteSettings.brandNameEn}
              brandNameTe={siteSettings.brandNameTe}
              locale={locale}
              align="left"
              theme="light"
            />
          </Link>

          {/* Center (Desktop) */}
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
                <span>{isTelugu ? "లైవ్ టీవీ" : "LIVE TV"}</span>
              </Link>
              <Link
                href={`/${locale}/districts`}
                className="rounded border border-zinc-200 bg-[#F4F4F5] px-3 py-1.5 text-xs font-semibold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                {isTelugu ? "33 జిల్లాలు" : "33 Districts"}
              </Link>
              <Link
                href={`/${locale}/videos`}
                className="hidden lg:inline-flex rounded border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                {isTelugu ? "వీడియోలు" : "Videos"}
              </Link>
            </div>

            <div className="flex items-center gap-1.5 md:hidden">
              <HeaderSearchBar locale={locale} variant="light" />
              <MobileNavDrawer
                locale={locale}
                categories={drawerCategories}
                districts={drawerDistricts}
                socialLinks={siteSettings.social}
                brandNameEn={siteSettings.brandNameEn}
                brandNameTe={siteSettings.brandNameTe}
                variant="light"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Crisp White Sticky Category Bar with Crimson Underline Active Tab */}
      <HeaderCategoryNav locale={locale} categories={drawerCategories} />

      {/* Compact 33-District Selector Strip */}
      <DistrictBar locale={locale} districts={resolvedDistricts} />
    </header>
  );
}
