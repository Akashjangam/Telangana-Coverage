import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { HtmlLangSync } from "@/components/seo/HtmlLangSync";
import { PortalStructuredData } from "@/components/seo/PortalStructuredData";
import { FloatingSocialRail } from "@/components/shared/FloatingSocialRail";
import { LocaleAlternateProvider } from "@/components/shared/LanguageSwitcher";
import { getBreakingTickerItems } from "@/data/breaking-news";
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
        "en-IN": "/en",
      },
    },
    ...(locale === "te"
      ? {
          title: "తెలంగాణ కవరేజ్ | Telangana Coverage — తాజా వార్తలు, లైవ్ టీవీ",
          description:
            "తెలంగాణ 33 జిల్లాల తాజా వార్తలు, రాజకీయాలు, హైదరాబాద్, వ్యవసాయం, విద్య మరియు లైవ్ టీవీ.",
        }
      : {
          title: "Telangana Coverage | Latest Telangana News & Live TV",
          description:
            "Breaking news, politics, Hyderabad updates, and coverage across all 33 districts of Telangana.",
        }),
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
    getBreakingTickerItems(locale, 10),
    getPublicSiteSettings(),
  ]);

  return (
    <div
      lang={locale}
      className="min-h-screen flex flex-col bg-tc-white text-tc-black font-sans antialiased"
    >
      <HtmlLangSync locale={locale} />
      <PortalStructuredData locale={locale} siteSettings={siteSettings} />
      <LocaleAlternateProvider>
        <Header locale={locale} categories={categories} districts={districts} />
        <BreakingTicker items={breakingItems} locale={locale} />
        <FloatingSocialRail locale={locale} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} categories={categories} />
      </LocaleAlternateProvider>
    </div>
  );
}
