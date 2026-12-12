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
      className="w-full border-b border-slate-200 bg-[#F8FAFC]"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-1.5 sm:px-4">
        <Link
          href={`/${locale}/districts`}
          className="shrink-0 rounded bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#DC2626]"
        >
          {isTelugu ? "33 జిల్లాలు" : "33 Districts"}
        </Link>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
          {districts.map((district) => (
            <Link
              key={district.slug}
              href={`/${locale}/districts/${district.slug}`}
              className="shrink-0 rounded border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-[#0F172A] whitespace-nowrap transition-colors hover:border-[#DC2626] hover:text-[#DC2626]"
            >
              {isTelugu ? district.name_te : district.name_en}
            </Link>
          ))}
        </div>

        <Link
          href={`/${locale}/districts`}
          className="hidden shrink-0 text-[11px] font-bold text-[#DC2626] hover:underline sm:inline-block"
        >
          {isTelugu ? "అన్నీ →" : "All →"}
        </Link>
      </div>
    </div>
  );
}
