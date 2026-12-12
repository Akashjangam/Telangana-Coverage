import { Mail, MapPin } from "lucide-react";
import Link from "next/link";
import { MastheadLogo } from "@/components/layout/MastheadLogo";
import { AdSlot } from "@/components/shared/AdSlot";
import { ScrollToTopButton } from "@/components/shared/ScrollToTopButton";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { WhatsAppChannelBanner } from "@/components/shared/WhatsAppChannelBanner";
import { getPaginatedArticles } from "@/data/articles";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { DEFAULT_ACTIVE_CATEGORIES } from "@/lib/constants/telangana";
import { formatRelativeIstTime } from "@/lib/utils/date";
import type { Category } from "@/types/database";

interface FooterProps {
  locale: Locale;
  categories?: Category[];
}

const KEY_TELANGANA_DISTRICTS = [
  { slug: "hyderabad", name_en: "Hyderabad", name_te: "హైదరాబాద్" },
  { slug: "warangal", name_en: "Warangal", name_te: "వరంగల్" },
  { slug: "khammam", name_en: "Khammam", name_te: "ఖమ్మం" },
  { slug: "karimnagar", name_en: "Karimnagar", name_te: "కరీంనగర్" },
  { slug: "nizamabad", name_en: "Nizamabad", name_te: "నిజామాబాద్" },
  { slug: "nalgonda", name_en: "Nalgonda", name_te: "నల్గొండ" },
  { slug: "ranga-reddy", name_en: "Rangareddy", name_te: "రంగారెడ్డి" },
  { slug: "adilabad", name_en: "Adilabad", name_te: "ఆదిలాబాద్" },
] as const;

export async function Footer({ locale, categories }: FooterProps) {
  const isTelugu = locale === "te";
  const currentYear = new Date().getFullYear();
  const [siteSettings, resolvedCategories, recentResult] = await Promise.all([
    getPublicSiteSettings(),
    categories ? Promise.resolve(categories) : getActiveCategories(),
    getPaginatedArticles({ locale, page: 1, pageSize: 4 }),
  ]);

  const footerCategories = (
    resolvedCategories.length > 0
      ? resolvedCategories
      : DEFAULT_ACTIVE_CATEGORIES
  ).slice(0, 12);
  const recentPosts = recentResult.articles.slice(0, 4);

  const footerAbout = isTelugu
    ? siteSettings.footerAboutTe ||
      "తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు, లైవ్ టీవీ మరియు ప్రత్యేక కథనాలు."
    : siteSettings.footerAboutEn ||
      "Trusted bilingual news portal covering all 33 districts of Telangana with breaking updates and live television.";

  return (
    <footer className="mt-12 bg-[#0F172A] text-white">
      {/* Visible Footer Leaderboard Ad Slot */}
      <div className="border-b border-slate-800 bg-slate-900/90">
        <div className="mx-auto max-w-7xl px-3 py-5 sm:px-4">
          <AdSlot placement="footer_banner" locale={locale} />
        </div>
      </div>

      {/* 4-Column Deep Ink Slate Broadsheet Footer Grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-3 py-10 sm:px-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Column 1: Brand Identity, Mission, Contact & Advertise With Us CTA */}
        <div className="space-y-4">
          <Link href={`/${locale}`} className="inline-block">
            <MastheadLogo
              logoUrl={siteSettings.logoUrl}
              brandNameEn={siteSettings.brandNameEn}
              brandNameTe={siteSettings.brandNameTe}
              locale={locale}
              align="left"
              theme="dark"
            />
          </Link>

          <p className="text-sm leading-relaxed text-slate-300">
            {footerAbout}
          </p>

          <div className="space-y-1.5 text-xs text-slate-300">
            {siteSettings.contactEmail && (
              <p className="flex items-center gap-2">
                <Mail
                  className="h-3.5 w-3.5 shrink-0 text-[#DC2626]"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${siteSettings.contactEmail}`}
                  className="hover:text-white hover:underline"
                >
                  {siteSettings.contactEmail}
                </a>
              </p>
            )}
            {siteSettings.officeAddress && (
              <p className="flex items-center gap-2">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[#DC2626]"
                  aria-hidden="true"
                />
                <span>{siteSettings.officeAddress}</span>
              </p>
            )}
          </div>

          <div>
            <Link
              href={`/${locale}/contact`}
              className="inline-flex items-center rounded-md bg-[#DC2626] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-2xs transition-colors hover:bg-[#B91C1C]"
            >
              {isTelugu ? "మాతో ప్రకటనలు ఇవ్వండి →" : "Advertise With Us →"}
            </Link>
          </div>
        </div>

        {/* Column 2: News Sections (2-Column Category Links) */}
        <div>
          <h3 className="border-b border-slate-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {isTelugu ? "వార్తా విభాగాలు" : "News Sections"}
          </h3>

          <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300">
            {footerCategories.map((item) => (
              <li key={item.slug}>
                <Link
                  href={
                    item.slug === "districts"
                      ? `/${locale}/districts`
                      : `/${locale}/categories/${item.slug}`
                  }
                  className="transition-colors hover:text-[#DC2626] hover:underline"
                >
                  {isTelugu ? item.name_te : item.name_en}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
            <Link href={`/${locale}/news`} className="hover:text-white">
              {isTelugu ? "తాజా వార్తలు" : "Latest News"}
            </Link>
            <Link href={`/${locale}/videos`} className="hover:text-white">
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>
            <Link href={`/${locale}/live`} className="hover:text-white">
              {isTelugu ? "లైవ్ టీవీ" : "Live TV"}
            </Link>
          </div>
        </div>

        {/* Column 3: Key Telangana Districts + View All 33 Districts */}
        <div>
          <h3 className="border-b border-slate-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {isTelugu ? "ప్రధాన జిల్లాలు" : "Key Telangana Districts"}
          </h3>

          <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300">
            {KEY_TELANGANA_DISTRICTS.map((district) => (
              <li key={district.slug}>
                <Link
                  href={`/${locale}/districts/${district.slug}`}
                  className="transition-colors hover:text-[#DC2626] hover:underline"
                >
                  {isTelugu ? district.name_te : district.name_en}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <Link
              href={`/${locale}/districts`}
              className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#DC2626] hover:bg-[#DC2626]"
            >
              {isTelugu
                ? "అన్ని 33 జిల్లాలు చూడండి →"
                : "View All 33 Districts →"}
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">
              {isTelugu ? "ఎడిషన్:" : "Edition:"}
            </span>
            <Link href="/te" className="hover:text-white hover:underline">
              తెలుగు
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/en" className="hover:text-white hover:underline">
              English
            </Link>
          </div>
        </div>

        {/* Column 4: Recent Headlines + Compact WhatsApp Channel Join Card */}
        <div>
          <h3 className="border-b border-slate-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {isTelugu ? "తాజా శీర్షికలు" : "Recent Headlines"}
          </h3>

          {recentPosts.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-800">
              {recentPosts.map((post) => (
                <li key={post.id} className="py-2 first:pt-0 last:pb-0">
                  <Link
                    href={`/${post.locale}/news/${post.slug}`}
                    className="group block"
                  >
                    <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-100 transition-colors group-hover:text-[#DC2626]">
                      {post.title}
                    </p>
                    <time
                      dateTime={post.publishedAt}
                      className="mt-0.5 block text-[10px] text-slate-400"
                    >
                      {formatRelativeIstTime(post.publishedAt, post.locale)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-400">
              {isTelugu
                ? "తాజా కథనాలు త్వరలో ఇక్కడ కనిపిస్తాయి."
                : "Recent headlines will populate here once published."}
            </p>
          )}

          <WhatsAppChannelBanner
            locale={locale}
            whatsappUrl={siteSettings.whatsappChannelUrl}
            variant="compact"
            className="mt-4"
          />
        </div>
      </div>

      {/* Bottom Legal, Staff, Social & Scroll-to-Top Bar */}
      <div className="border-t border-slate-800 bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-3 py-4 text-xs text-slate-400 sm:px-4 lg:flex-row">
          <p className="text-center lg:text-left">
            © {currentYear} Telangana Coverage (తెలంగాణ కవరేజ్).{" "}
            {isTelugu ? "సర్వ హక్కులు ప్రత్యేకించబడినవి." : "All rights reserved."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href={`/${locale}/about`}
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "మా గురించి" : "About Us"}
            </Link>
            <Link
              href={`/${locale}/privacy`}
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "గోప్యతా విధానం" : "Privacy Policy"}
            </Link>
            <Link
              href={`/${locale}/terms`}
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "నిబంధనలు" : "Terms & Conditions"}
            </Link>
            <Link
              href={`/${locale}/editorial-policy`}
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "ఎడిటోరియల్ విధానం" : "Editorial Policy"}
            </Link>
            <Link
              href="/reporter/login"
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "రిపోర్టర్" : "Reporter"}
            </Link>
            <Link
              href="/admin/login"
              className="transition-colors hover:text-white hover:underline"
            >
              {isTelugu ? "అడ్మిన్" : "Admin"}
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <SocialIconBar
              links={siteSettings.social}
              locale={locale}
              variant="dark"
              size="compact"
            />
            <ScrollToTopButton locale={locale} />
          </div>
        </div>
      </div>
    </footer>
  );
}
