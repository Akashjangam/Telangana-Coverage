import { Mail, MapPin } from "lucide-react";
import Link from "next/link";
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

export async function Footer({ locale, categories }: FooterProps) {
  const isTelugu = locale === "te";
  const currentYear = new Date().getFullYear();
  const [siteSettings, resolvedCategories, recentResult] = await Promise.all([
    getPublicSiteSettings(),
    categories ? Promise.resolve(categories) : getActiveCategories(),
    getPaginatedArticles({ locale, page: 1, pageSize: 5 }),
  ]);

  const footerCategories = (
    resolvedCategories.length > 0
      ? resolvedCategories
      : DEFAULT_ACTIVE_CATEGORIES
  ).slice(0, 14);
  const recentPosts = recentResult.articles.slice(0, 5);

  const footerAbout = isTelugu
    ? siteSettings.footerAboutTe ||
      "తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు, లైవ్ టీవీ మరియు ప్రత్యేక కథనాలు."
    : siteSettings.footerAboutEn ||
      "Trusted bilingual news portal covering all 33 districts of Telangana with breaking updates and live television.";

  return (
    <footer className="mt-12 bg-[#6E0D12] text-white">
      {/* Top Footer Ad + WhatsApp Channel Join Bar */}
      <div className="border-b border-white/15 bg-[#5B0A0E]">
        <AdSlot
          placement="footer_banner"
          locale={locale}
          hideWhenEmpty
          className="mx-auto max-w-7xl px-3 pt-4 sm:px-4"
        />
        <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4">
          <WhatsAppChannelBanner
            locale={locale}
            whatsappUrl={siteSettings.whatsappChannelUrl}
          />
        </div>
      </div>

      {/* 3-Column Deep Maroon Editorial Footer Grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-3 py-10 sm:px-4 md:grid-cols-12">
        {/* Column 1: Brand Wordmark, Description, Contact & Advertisements CTA */}
        <div className="space-y-4 md:col-span-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {siteSettings.brandNameEn}
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-red-100">
              {siteSettings.brandNameTe}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-red-50/85">
            {footerAbout}
          </p>

          <div className="space-y-2 text-xs text-red-100/90">
            {siteSettings.contactEmail && (
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-red-200" aria-hidden="true" />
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
                <MapPin className="h-3.5 w-3.5 shrink-0 text-red-200" aria-hidden="true" />
                <span>{siteSettings.officeAddress}</span>
              </p>
            )}
          </div>

          <div>
            <Link
              href={`/${locale}/contact`}
              className="inline-flex items-center rounded bg-white px-3.5 py-2 text-xs font-extrabold text-[#6E0D12] shadow-2xs transition-colors hover:bg-red-50"
            >
              {isTelugu
                ? "ప్రకటనల కోసం: మమ్మల్ని సంప్రదించండి →"
                : "Advertisements: Contact Us Now →"}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/15 pt-3 text-[11px] text-red-100/80">
            <Link href={`/${locale}/about`} className="hover:text-white hover:underline">
              {isTelugu ? "మా గురించి" : "About Us"}
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/reporter/login" className="hover:text-white hover:underline">
              {isTelugu ? "రిపోర్టర్ పోర్టల్" : "Reporter Portal"}
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/admin/login" className="hover:text-white hover:underline">
              {isTelugu ? "అడ్మిన్ లాగిన్" : "Admin Login"}
            </Link>
          </div>
        </div>

        {/* Column 2: RECENT POSTS (5 Latest Published Headlines) */}
        <div className="md:col-span-4">
          <h3 className="border-b border-white/20 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {isTelugu ? "తాజా వార్తలు" : "RECENT POSTS"}
          </h3>

          {recentPosts.length > 0 ? (
            <ul className="mt-3 divide-y divide-white/10">
              {recentPosts.map((post) => (
                <li key={post.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/${post.locale}/news/${post.slug}`}
                    className="group block"
                  >
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors group-hover:text-red-200">
                      {post.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-red-100/75">
                      <span>
                        {isTelugu
                          ? post.category.name_te
                          : post.category.name_en}
                      </span>
                      <span aria-hidden="true">•</span>
                      <time dateTime={post.publishedAt}>
                        {formatRelativeIstTime(post.publishedAt, post.locale)}
                      </time>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-red-100/75">
              {isTelugu
                ? "తాజా కథనాలు త్వరలో ఇక్కడ కనిపిస్తాయి."
                : "Recent headlines will populate here once published."}
            </p>
          )}
        </div>

        {/* Column 3: CATEGORIES (Compact Pill Tag Grid + 33 Districts Quick Link) */}
        <div className="md:col-span-4">
          <h3 className="border-b border-white/20 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {isTelugu ? "విభాగాలు" : "CATEGORIES"}
          </h3>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {footerCategories.map((item) => (
              <Link
                key={item.slug}
                href={
                  item.slug === "districts"
                    ? `/${locale}/districts`
                    : `/${locale}/categories/${item.slug}`
                }
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-[#6E0D12]"
              >
                {isTelugu ? item.name_te : item.name_en}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-4">
            <Link
              href={`/${locale}/districts`}
              className="inline-flex items-center rounded-full border border-white/40 bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white hover:text-[#6E0D12]"
            >
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాలు →"
                : "All 33 Telangana Districts →"}
            </Link>
            <Link
              href={`/${locale}/videos`}
              className="inline-flex items-center rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors hover:bg-white/15 hover:text-white"
            >
              {isTelugu ? "వీడియోలు" : "Videos"}
            </Link>
            <Link
              href={`/${locale}/live`}
              className="inline-flex items-center rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors hover:bg-white/15 hover:text-white"
            >
              {isTelugu ? "లైవ్ టీవీ" : "Live TV"}
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs text-red-100/80">
            <span className="font-semibold uppercase tracking-wide text-white/90">
              {isTelugu ? "భాష:" : "Edition:"}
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
      </div>

      {/* Bottom Legal, Social & Scroll-to-Top Bar */}
      <div className="border-t border-white/15 bg-[#53080C]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-3 py-4 text-xs text-red-100/85 sm:px-4 lg:flex-row">
          <p className="text-center lg:text-left">
            © {currentYear} Telangana Coverage (తెలంగాణ కవరేజ్).{" "}
            {isTelugu ? "సర్వ హక్కులు ప్రత్యేకించబడినవి." : "All rights reserved."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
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
