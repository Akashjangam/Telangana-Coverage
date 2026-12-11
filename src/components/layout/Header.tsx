import Link from "next/link";
import { DistrictBar } from "@/components/layout/DistrictBar";
import { AdSlot } from "@/components/shared/AdSlot";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { getPublicSiteSettings } from "@/data/site-settings";
import type { Locale } from "@/i18n/config";
import { formatIstDate } from "@/lib/utils/date";

interface HeaderProps {
  locale: Locale;
}

const NAV_CATEGORIES: ReadonlyArray<{
  slug: string;
  labelTe: string;
  labelEn: string;
}> = [
  { slug: "", labelTe: "హోమ్", labelEn: "Home" },
  { slug: "telangana", labelTe: "తెలంగాణ", labelEn: "Telangana" },
  { slug: "politics", labelTe: "రాజకీయాలు", labelEn: "Politics" },
  { slug: "hyderabad", labelTe: "హైదరాబాద్", labelEn: "Hyderabad" },
  { slug: "districts", labelTe: "జిల్లాలు", labelEn: "Districts" },
  { slug: "national", labelTe: "జాతీయం", labelEn: "National" },
  { slug: "international", labelTe: "అంతర్జాతీయం", labelEn: "International" },
  { slug: "business", labelTe: "వ్యాపారం", labelEn: "Business" },
  { slug: "agriculture", labelTe: "వ్యవసాయం", labelEn: "Agriculture" },
  { slug: "education-jobs", labelTe: "విద్య & ఉద్యోగాలు", labelEn: "Education & Jobs" },
  { slug: "crime", labelTe: "క్రైమ్", labelEn: "Crime" },
  { slug: "cinema", labelTe: "సినిమా", labelEn: "Cinema" },
  { slug: "sports", labelTe: "క్రీడలు", labelEn: "Sports" },
  { slug: "technology", labelTe: "టెక్నాలజీ", labelEn: "Technology" },
];

export async function Header({ locale }: HeaderProps) {
  const isTelugu = locale === "te";
  const istDate = `${formatIstDate(new Date(), locale, { includeWeekday: true })} (IST)`;
  const siteSettings = await getPublicSiteSettings();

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
              href={`/${locale}/news`}
              className="hidden sm:inline text-zinc-300 transition-colors hover:text-tc-white"
            >
              {isTelugu ? "వెతకండి" : "Search"}
            </Link>

            <Link
              href={`/${locale}/videos`}
              className="hidden sm:inline text-zinc-300 transition-colors hover:text-tc-white"
            >
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>

            <Link
              href={`/${locale}/live`}
              className="inline-flex items-center gap-1 rounded bg-tc-red px-2 py-0.5 text-[11px] font-bold text-tc-white transition-colors hover:bg-tc-red-dark"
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
              className="flex flex-col items-center md:items-start"
            >
              <span className="text-xl font-extrabold tracking-tight text-tc-black sm:text-2xl lg:text-3xl">
                <span className="text-tc-red">TELANGANA</span> COVERAGE
              </span>
              <span className="text-xs font-semibold text-tc-ink-muted sm:text-sm">
                తెలంగాణ కవరేజ్ •{" "}
                {isTelugu ? "నిజాయితీ గల జర్నలిజం" : "Independent Digital News"}
              </span>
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

      {/* Sticky Category Navigation Bar */}
      <nav
        aria-label={isTelugu ? "వార్తా విభాగాలు" : "News categories"}
        className="sticky top-0 z-40 border-b border-tc-red-dark bg-tc-red text-tc-white shadow-xs"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-0.5 overflow-x-auto px-3 py-1.5 sm:px-4 no-scrollbar">
          {NAV_CATEGORIES.map((category) => {
            const href =
              category.slug === "districts"
                ? `/${locale}/districts`
                : category.slug
                  ? `/${locale}/categories/${category.slug}`
                  : `/${locale}`;
            return (
              <Link
                key={category.slug || "home"}
                href={href}
                className="shrink-0 rounded px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-tc-red-dark sm:text-sm"
              >
                {isTelugu ? category.labelTe : category.labelEn}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Quick-Access 33-District Selector Strip */}
      <DistrictBar locale={locale} />
    </header>
  );
}
