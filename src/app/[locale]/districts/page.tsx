import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/shared/AdSlot";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";

export const revalidate = 60;

export default async function DistrictsDirectoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const dbDistricts = await getActiveDistricts();
  const districts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-8">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {districts.map((district, index) => (
          <Link
            key={district.slug}
            href={`/${locale}/districts/${district.slug}`}
            className="group flex flex-col justify-between rounded-lg border border-tc-border bg-tc-white p-4 transition-all hover:border-tc-red hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-400">
                {String(index + 1).padStart(2, "0")}
              </span>
              {district.region && (
                <span className="rounded bg-tc-surface px-2 py-0.5 text-[11px] font-medium text-tc-ink-muted">
                  {district.region}
                </span>
              )}
            </div>
            <h2 className="mt-3 text-base font-bold text-tc-black group-hover:text-tc-red">
              {isTelugu ? district.name_te : district.name_en}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {isTelugu ? district.name_en : district.name_te}
            </p>
          </Link>
        ))}
      </div>

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
