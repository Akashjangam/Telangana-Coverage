import Link from "next/link";
import { notFound } from "next/navigation";
import { DistrictDirectoryExplorer } from "@/components/districts/DistrictDirectoryExplorer";
import { AdSlot } from "@/components/shared/AdSlot";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";

export const revalidate = 60;

export default async function DistrictsDirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ region?: string }>;
}) {
  const [{ locale }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const dbDistricts = await getActiveDistricts();
  const districts = (
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS
  ).map((d) => ({
    slug: d.slug,
    name_en: d.name_en,
    name_te: d.name_te,
    region: d.region ?? null,
  }));

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            {isTelugu ? "హోమ్" : "Home"}
          </Link>{" "}
          / <span>{isTelugu ? "33 జిల్లాలు" : "33 Districts"}</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
          {isTelugu
            ? "తెలంగాణ 33 జిల్లాల వార్తా కేంద్రాలు"
            : "All 33 Telangana Districts"}
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          {isTelugu
            ? "మీ జిల్లాకు సంబంధించిన తాజా వార్తలు, స్థానిక సమస్యలు మరియు అభివృద్ధి నివేదికలను చదవడానికి జిల్లాను ఎంచుకోండి."
            : "Select any district across Telangana for local news dispatches and regional coverage."}
        </p>
      </div>

      <DistrictDirectoryExplorer
        locale={locale}
        districts={districts}
        initialRegion={resolvedSearchParams.region}
      />

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
