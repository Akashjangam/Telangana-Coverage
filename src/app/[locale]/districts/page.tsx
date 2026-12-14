import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DistrictDirectoryExplorer } from "@/components/districts/DistrictDirectoryExplorer";
import { AdSlot } from "@/components/shared/AdSlot";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import { buildPublicListingMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return { title: "33 Telangana Districts | Telangana Coverage" };
  }

  return buildPublicListingMetadata({
    locale,
    path: "/districts",
    title:
      "All 33 Telangana Districts News in Telugu | తెలంగాణ 33 జిల్లాల వార్తలు - Telangana Coverage",
    description:
      "Browse verified Telugu news across all 33 districts of Telangana — Hyderabad, Khammam, Warangal, Karimnagar, Nizamabad, Nalgonda, and more.",
  });
}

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
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: `/${locale}` },
          { name: "33 Districts", path: `/${locale}/districts` },
        ]}
      />
      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            Home
          </Link>{" "}
          / <span>33 Districts</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold uppercase tracking-tight text-tc-black sm:text-3xl">
          All 33 Telangana Districts
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Select any district across Telangana for local Telugu news dispatches
          and regional coverage.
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
