import Link from "next/link";
import { getActiveDistricts } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import type { District } from "@/types/database";

interface DistrictBarProps {
  locale: Locale;
  districts?: District[];
}

export async function DistrictBar({ locale, districts: initialDistricts }: DistrictBarProps) {
  const isTelugu = locale === "te";
  const dbDistricts = initialDistricts ?? (await getActiveDistricts());
  const districts = dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;

  return (
    <div
      aria-label={isTelugu ? "33 జిల్లాల త్వరిత ఎంపిక" : "33 Telangana Districts quick bar"}
      className="w-full border-b border-zinc-200 bg-[#F4F4F5]"
    >
      <div className="mx-auto flex w-full max-w-[1320px] items-center gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
        <Link
          href={`/${locale}/districts`}
          className="inline-flex min-h-[36px] shrink-0 items-center rounded bg-[#121212] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#C8102E] sm:min-h-0 sm:py-0.5"
        >
          {isTelugu ? "33 జిల్లాలు" : "33 Districts"}
        </Link>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
          {districts.map((district) => (
            <Link
              key={district.slug}
              href={`/${locale}/districts/${district.slug}`}
              className="inline-flex min-h-[36px] shrink-0 items-center rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-[#121212] whitespace-nowrap transition-colors hover:border-[#C8102E] hover:text-[#C8102E] sm:min-h-0 sm:py-0.5"
            >
              {isTelugu ? district.name_te : district.name_en}
            </Link>
          ))}
        </div>

        <Link
          href={`/${locale}/districts`}
          className="hidden shrink-0 text-[11px] font-bold text-[#C8102E] hover:underline sm:inline-block"
        >
          {isTelugu ? "అన్నీ →" : "All →"}
        </Link>
      </div>
    </div>
  );
}
