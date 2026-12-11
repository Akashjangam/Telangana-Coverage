import Link from "next/link";
import { AdSlot } from "@/components/shared/AdSlot";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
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
  { slug: "crime", labelTe: "నేరం", labelEn: "Crime" },
  { slug: "cinema", labelTe: "సినిమా", labelEn: "Cinema" },
  { slug: "sports", labelTe: "క్రీడలు", labelEn: "Sports" },
  { slug: "technology", labelTe: "టెక్నాలజీ", labelEn: "Technology" },
];

export function Header({ locale }: HeaderProps) {
  const isTelugu = locale === "te";
  const istDate = `${formatIstDate(new Date(), locale, { includeWeekday: true })} (IST)`;

  return (
    <header className="w-full bg-tc-white border-b border-tc-border">
      {/* Top Utility Bar */}
      <div className="bg-tc-black text-tc-white text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-3 text-zinc-300">
            <span>{istDate}</span>
            <span className="hidden sm:inline text-zinc-600">|</span>
            <span className="hidden sm:inline">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల సమగ్ర వార్తలు"
                : "All 33 Telangana Districts"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/${locale}/news`}
              className="text-zinc-300 transition-colors hover:text-tc-white"
            >
              {isTelugu ? "వెతకండి" : "Search"}
            </Link>

            <Link
              href={`/${locale}/districts`}
              className="text-zinc-300 transition-colors hover:text-tc-white"
            >
              {isTelugu ? "33 జిల్లాలు" : "Districts"}
            </Link>

            <Link
              href={`/${locale}/videos`}
              className="text-zinc-300 transition-colors hover:text-tc-white"
            >
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>

            <Link
              href={`/${locale}/live`}
              className="inline-flex items-center gap-1.5 rounded bg-tc-red px-2.5 py-0.5 font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              <span className="h-2 w-2 rounded-full bg-tc-white animate-pulse" />
              <span>{isTelugu ? "లైవ్ టీవీ" : "LIVE TV"}</span>
            </Link>

            <LanguageSwitcher locale={locale} variant="header" />
          </div>
        </div>
      </div>

      {/* Masthead + Header Banner Ad Slot */}
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-4 md:flex-row">
        <Link
          href={`/${locale}`}
          className="flex flex-col items-center md:items-start"
        >
          <span className="text-2xl font-extrabold tracking-tight text-tc-black sm:text-3xl">
            <span className="text-tc-red">TELANGANA</span> COVERAGE
          </span>
          <span className="text-sm font-semibold text-tc-ink-muted">
            తెలంగాణ కవరేజ్ •{" "}
            {isTelugu ? "నిజాయితీ గల జర్నలిజం" : "Independent Digital News"}
          </span>
        </Link>

        <AdSlot placement="header_banner" locale={locale} />
      </div>

      {/* Sticky Category Navigation Bar */}
      <nav
        aria-label={isTelugu ? "వార్తా విభాగాలు" : "News categories"}
        className="sticky top-0 z-40 border-t border-tc-border bg-tc-red text-tc-white shadow-sm"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 no-scrollbar">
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
                className="shrink-0 rounded px-3 py-1 text-sm font-semibold whitespace-nowrap transition-colors hover:bg-tc-red-dark"
              >
                {isTelugu ? category.labelTe : category.labelEn}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
