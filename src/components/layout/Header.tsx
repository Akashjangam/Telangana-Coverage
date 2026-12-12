import Link from "next/link";
import { DistrictBar } from "@/components/layout/DistrictBar";
import { HeaderCategoryNav } from "@/components/layout/HeaderCategoryNav";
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
      {/* Top Utility Strip */}
      <div className="bg-tc-black text-tc-white text-[11px]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 text-zinc-300">
            <span className="truncate font-medium">{istDate}</span>
            <span className="hidden md:inline text-zinc-600">|</span>
            <span className="hidden md:inline shrink-0 text-zinc-400">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల సమగ్ర వార్తలు"
                : "All 33 Telangana Districts"}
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

      {/* Centered Newspaper Masthead Row */}
      <div className="border-b border-tc-border bg-tc-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-3">
          {/* Left Masthead Slot: Quick Districts & Live TV on desktop; balanced spacer on mobile */}
          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href={`/${locale}/live`}
              className="inline-flex items-center gap-1.5 rounded bg-tc-red px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#8B1117] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              <span>{isTelugu ? "లైవ్ టీవీ" : "LIVE TV"}</span>
            </Link>
            <Link
              href={`/${locale}/districts`}
              className="rounded border border-tc-border bg-tc-surface px-2.5 py-1 text-xs font-semibold text-tc-black transition-colors hover:border-[#8B1117] hover:text-[#8B1117]"
            >
              {isTelugu ? "33 జిల్లాలు" : "33 Districts"}
            </Link>
            <Link
              href={`/${locale}/videos`}
              className="hidden lg:inline-flex rounded px-2 py-1 text-xs font-semibold text-tc-ink-muted transition-colors hover:text-[#8B1117]"
            >
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>
          </div>

          {/* Center Brand Wordmark / Validated Logo */}
          <Link
            href={`/${locale}`}
            className="flex min-w-0 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tc-red"
          >
            <MastheadLogo
              logoUrl={siteSettings.logoUrl}
              brandNameEn={siteSettings.brandNameEn}
              brandNameTe={siteSettings.brandNameTe}
              locale={locale}
              align="center"
            />
          </Link>

          {/* Right Masthead Slot: Search + Mobile Drawer */}
          <div className="flex items-center justify-end gap-1.5">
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

        {/* Optional Header Leaderboard Banner (collapses when unscheduled) */}
        <AdSlot
          placement="header_banner"
          locale={locale}
          hideWhenEmpty
          className="mx-auto max-w-7xl px-3 pb-2.5 sm:px-4"
        />
      </div>

      {/* Full-Width Deep Crimson / Maroon Category Bar with Active Pill Tab */}
      <HeaderCategoryNav locale={locale} categories={drawerCategories} />

      {/* Quick-Access 33-District Selector Strip */}
      <DistrictBar locale={locale} districts={resolvedDistricts} />
    </header>
  );
}
