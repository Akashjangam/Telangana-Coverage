import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { HtmlLangSync } from "@/components/seo/HtmlLangSync";
import { PortalStructuredData } from "@/components/seo/PortalStructuredData";
import { getActiveBreakingNews } from "@/data/breaking-news";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale, SUPPORTED_LOCALES } from "@/i18n/config";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  if (!isValidLocale(locale)) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Telangana Coverage",
    };
  }

  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: `/${locale}`,
      languages: {
        "te-IN": "/te",
      },
    },
    title: "Telangana Coverage | Latest Telangana News & Live TV",
    description:
      "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Agriculture, Education, Jobs, and Live TV.",
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [categories, districts, breakingItems, siteSettings] = await Promise.all([
    getActiveCategories(),
    getActiveDistricts(),
    getActiveBreakingNews(locale, 10),
    getPublicSiteSettings(),
  ]);

  return (
    <div
      lang={locale}
      className="min-h-screen flex flex-col bg-white text-[#121212] font-sans antialiased"
    >
      <HtmlLangSync locale={locale} />
      <PortalStructuredData locale={locale} siteSettings={siteSettings} />
      <Header locale={locale} categories={categories} districts={districts} />
      <BreakingTicker items={breakingItems} locale={locale} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} categories={categories} />
    </div>
  );
}
