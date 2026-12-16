import { Mail, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AdSlot } from "@/components/shared/AdSlot";
import { ResponsiveNewsImage } from "@/components/shared/ResponsiveNewsImage";
import { ScrollToTopButton } from "@/components/shared/ScrollToTopButton";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { WhatsAppChannelBanner } from "@/components/shared/WhatsAppChannelBanner";
import { getPaginatedArticles } from "@/data/articles";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import { DEFAULT_ACTIVE_CATEGORIES } from "@/lib/constants/telangana";
import { formatRelativeIstTime } from "@/lib/utils/date";
import {
  getCloudinaryVideoPosterUrl,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
} from "@/lib/utils/media";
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

  const whatsappChannelUrl =
    siteSettings.whatsappChannelUrl || DEFAULT_WHATSAPP_CHANNEL_URL;

  const resolvedLogoSrc =
    siteSettings.logoUrl || "/images/telangana-coverage-logo.png";

  const footerAbout =
    locale === "te"
      ? siteSettings.footerAboutTe ||
        siteSettings.footerAboutEn ||
        "తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, బ్రేకింగ్ అప్‌డేట్స్ మరియు లైవ్ టీవీ."
      : siteSettings.footerAboutEn ||
        siteSettings.footerAboutTe ||
        "Trusted Telugu news portal covering all 33 districts of Telangana with breaking updates and live television.";

  return (
    <footer className="mt-12 border-t border-zinc-200 bg-[#121212] text-white">
      {/* Visible Footer Leaderboard Ad Slot */}
      <div className="border-b border-zinc-800 bg-[#18181B]">
        <div className="mx-auto w-full max-w-[1320px] px-4 py-5 sm:px-6 lg:px-8">
          <AdSlot placement="footer_banner" locale={locale} />
        </div>
      </div>

      {/* 4-Column Deep Charcoal Broadsheet Footer Grid */}
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {/* Column 1: Brand Identity, Mission, Contact & Advertise With Us CTA */}
        <div className="space-y-4">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center rounded-sm bg-white px-3 py-1.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
          >
            <Image
              src={resolvedLogoSrc}
              alt={siteSettings.brandNameEn || "Telangana Coverage"}
              width={280}
              height={80}
              unoptimized={isExternalHttpUrl(resolvedLogoSrc)}
              className="h-11 w-auto object-contain sm:h-12"
            />
          </Link>

          <p className="text-sm leading-relaxed text-zinc-300">
            {footerAbout}
          </p>

          <div className="space-y-1.5 text-xs text-zinc-300">
            {siteSettings.contactEmail && (
              <p className="flex items-center gap-2">
                <Mail
                  className="h-3.5 w-3.5 shrink-0 text-[#C8102E]"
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
                  className="h-3.5 w-3.5 shrink-0 text-[#C8102E]"
                  aria-hidden="true"
                />
                <span>{siteSettings.officeAddress}</span>
              </p>
            )}
          </div>

          <div>
            <Link
              href={`/${locale}/contact`}
              className="inline-flex items-center rounded bg-[#C8102E] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22]"
            >
              Advertise With Us
            </Link>
          </div>
        </div>

        {/* Column 2: Categories */}
        <div>
          <h3 className="border-b border-zinc-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            CATEGORIES
          </h3>

          <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-zinc-300">
            {footerCategories.map((item) => (
              <li key={item.slug}>
                <Link
                  href={
                    item.slug === "districts"
                      ? `/${locale}/districts`
                      : `/${locale}/categories/${item.slug}`
                  }
                  className="transition-colors hover:text-[#C8102E] hover:underline"
                >
                  {item.name_en}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-3 border-t border-zinc-800 pt-3 text-xs text-zinc-400">
            <Link href={`/${locale}/news`} className="hover:text-white">
              Latest News
            </Link>
            <Link href={`/${locale}/videos`} className="hover:text-white">
              Videos
            </Link>
            <Link href={`/${locale}/live`} className="hover:text-white">
              Live TV
            </Link>
          </div>
        </div>

        {/* Column 3: Key Telangana Districts (Telugu district labels) */}
        <div>
          <h3 className="border-b border-zinc-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            KEY DISTRICTS
          </h3>

          <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-zinc-300">
            {KEY_TELANGANA_DISTRICTS.map((district) => (
              <li key={district.slug}>
                <Link
                  href={`/${locale}/districts/${district.slug}`}
                  lang="te"
                  className="transition-colors hover:text-[#C8102E] hover:underline"
                >
                  {district.name_te}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <Link
              href={`/${locale}/districts`}
              className="inline-flex items-center rounded border border-zinc-700 bg-[#18181B] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#C8102E] hover:bg-[#C8102E]"
            >
              View All 33 Districts
            </Link>
          </div>
        </div>

        {/* Column 4: Recent Posts (Telugu article headlines) + Compact WhatsApp Banner */}
        <div>
          <h3 className="border-b border-zinc-800 pb-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            RECENT POSTS
          </h3>

          {recentPosts.length > 0 ? (
            <ul className="mt-3 divide-y divide-zinc-800">
              {recentPosts.map((post) => {
                const rawUrl = post.featuredImageUrl;
                const isVideo = isVideoMediaUrl(rawUrl);
                const thumbSrc = isVideo
                  ? getCloudinaryVideoPosterUrl(rawUrl)
                  : rawUrl;
                const isFallback =
                  Boolean(post.isFallbackImage) ||
                  (!isVideo && (!thumbSrc || isFallbackLogoUrl(thumbSrc)));

                return (
                  <li key={post.id} className="py-2 first:pt-0 last:pb-0">
                    <Link
                      href={`/${post.locale}/news/${post.slug}`}
                      className="group flex items-start gap-2.5"
                    >
                      <span className="relative h-11 w-14 shrink-0 overflow-hidden rounded border border-zinc-700 bg-white">
                        <ResponsiveNewsImage
                          src={thumbSrc}
                          alt={post.title}
                          sizes="56px"
                          isFallback={isFallback}
                          paddedClassName="bg-white p-1"
                          imageClassName="object-cover object-top"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          lang="te"
                          className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-100 transition-colors group-hover:text-[#C8102E]"
                        >
                          {post.title}
                        </p>
                        <time
                          dateTime={post.publishedAt}
                          className="mt-0.5 block text-[10px] text-zinc-400"
                        >
                          {formatRelativeIstTime(post.publishedAt, "en")}
                        </time>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-zinc-400">
              Recent Telugu headlines will populate here once published.
            </p>
          )}

          <WhatsAppChannelBanner
            locale={locale}
            whatsappUrl={whatsappChannelUrl}
            variant="compact"
            className="mt-4"
          />
        </div>
      </div>

      {/* Bottom Legal, Staff, Social & Scroll-to-Top Bar */}
      <div className="border-t border-zinc-800 bg-zinc-950">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-zinc-400 sm:px-6 lg:flex-row lg:px-8">
          <p className="text-center lg:text-left">
            © {currentYear} Telangana Coverage. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href={`/${locale}/about`}
              className="transition-colors hover:text-white hover:underline"
            >
              About Us
            </Link>
            <Link
              href={`/${locale}/privacy`}
              className="transition-colors hover:text-white hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href={`/${locale}/terms`}
              className="transition-colors hover:text-white hover:underline"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href={`/${locale}/editorial-policy`}
              className="transition-colors hover:text-white hover:underline"
            >
              Editorial Policy
            </Link>
            <Link
              href={`/${locale}/grievance`}
              className="transition-colors hover:text-white hover:underline"
            >
              Grievance Redressal
            </Link>
            <Link
              href={`/${locale}/contact`}
              className="transition-colors hover:text-white hover:underline"
            >
              Contact Us
            </Link>
            <Link
              href="/reporter/login"
              className="transition-colors hover:text-white hover:underline"
            >
              Reporter
            </Link>
            <Link
              href="/admin/login"
              className="transition-colors hover:text-white hover:underline"
            >
              Admin
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={whatsappChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#15803D]"
            >
              <WhatsAppLineIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Join WhatsApp</span>
            </a>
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
