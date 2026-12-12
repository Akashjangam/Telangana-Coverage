import Link from "next/link";
import { DistrictBar } from "@/components/layout/DistrictBar";
import { HeaderSearchBar } from "@/components/layout/HeaderSearchBar";
import { MastheadLogo } from "@/components/layout/MastheadLogo";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { AdSlot } from "@/components/shared/AdSlot";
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
    <header className="w-full max-w-full bg-tc-white">
      {/* Compact Top Utility Strip */}
      <div className="bg-tc-black text-tc-white text-[11px]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 text-zinc-300">
            <span className="truncate">{istDate}</span>
            <span className="hidden md:inline text-zinc-600">|</span>
            <span className="hidden md:inline shrink-0">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల సమగ్ర వార్తలు"
                : "All 33 Telangana Districts"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <Link
              href={`/${locale}/search`}
              className="hidden sm:inline rounded text-zinc-300 transition-colors hover:text-tc-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isTelugu ? "వెతకండి" : "Search"}
            </Link>

            <Link
              href={`/${locale}/videos`}
              className="hidden sm:inline rounded text-zinc-300 transition-colors hover:text-tc-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>

            <Link
              href={`/${locale}/live`}
              className="inline-flex items-center gap-1 rounded bg-tc-red px-2 py-0.5 text-[11px] font-bold text-tc-white transition-colors hover:bg-tc-red-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-tc-white animate-pulse" />
              <span>{isTelugu ? "లైవ్ టీవీ" : "LIVE TV"}</span>
            </Link>

            <LanguageSwitcher locale={locale} variant="header" />
          </div>
        </div>
      </div>

      {/* Compact Newspaper Masthead + Header Banner Ad Slot */}
      <div className="border-b border-tc-border bg-tc-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2.5 px-3 py-2.5 sm:px-4 md:flex-row">
          <div className="flex flex-col items-center md:items-start">
            <Link
              href={`/${locale}`}
              className="flex flex-col items-center rounded md:items-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red"
            >
              <MastheadLogo
                logoUrl={siteSettings.logoUrl}
                brandNameEn={siteSettings.brandNameEn}
                brandNameTe={siteSettings.brandNameTe}
                locale={locale}
              />
            </Link>
            <SocialIconBar
              links={siteSettings.social}
              locale={locale}
              className="mt-2.5"
            />
          </div>

          <div className="hidden w-full max-w-[728px] md:block">
            <AdSlot placement="header_banner" locale={locale} />
          </div>
        </div>
      </div>

      {/* Sticky Category Navigation Bar + Mobile Drawer + Inline Search */}
      <nav
        aria-label={isTelugu ? "వార్తా విభాగాలు" : "News categories"}
        className="sticky top-0 z-40 border-b border-tc-red-dark bg-tc-red text-tc-white shadow-xs"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-3 py-1.5 sm:px-4">
          <MobileNavDrawer
            locale={locale}
            categories={drawerCategories}
            districts={drawerDistricts}
            socialLinks={siteSettings.social}
            brandNameEn={siteSettings.brandNameEn}
            brandNameTe={siteSettings.brandNameTe}
          />

          <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar">
            <Link
              href={`/${locale}`}
              className="shrink-0 rounded px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-tc-red-dark focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:text-sm"
            >
              {isTelugu ? "హోమ్" : "Home"}
            </Link>
            {navCategories.map((category) => {
              const href =
                category.slug === "districts"
                  ? `/${locale}/districts`
                  : `/${locale}/categories/${category.slug}`;
              return (
                <Link
                  key={category.slug}
                  href={href}
                  className="shrink-0 rounded px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-tc-red-dark focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:text-sm"
                >
                  {isTelugu ? category.name_te : category.name_en}
                </Link>
              );
            })}
          </div>

          <HeaderSearchBar locale={locale} />
        </div>
      </nav>

      {/* Quick-Access 33-District Selector Strip */}
      <DistrictBar locale={locale} districts={resolvedDistricts} />
    </header>
  );
}
