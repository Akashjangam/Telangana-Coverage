import Link from "next/link";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveCategories } from "@/data/taxonomy";
import type { Locale } from "@/i18n/config";
import { DEFAULT_ACTIVE_CATEGORIES } from "@/lib/constants/telangana";
import type { Category } from "@/types/database";

interface FooterProps {
  locale: Locale;
  categories?: Category[];
}

export async function Footer({ locale, categories }: FooterProps) {
  const isTelugu = locale === "te";
  const currentYear = new Date().getFullYear();
  const [siteSettings, resolvedCategories] = await Promise.all([
    getPublicSiteSettings(),
    categories ? Promise.resolve(categories) : getActiveCategories(),
  ]);
  const footerCategories = (
    resolvedCategories.length > 0
      ? resolvedCategories
      : DEFAULT_ACTIVE_CATEGORIES
  ).slice(0, 12);
  const footerAbout = isTelugu
    ? siteSettings.footerAboutTe ||
      "తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు, లైవ్ టీవీ మరియు ప్రత్యేక కథనాలు."
    : siteSettings.footerAboutEn ||
      "Trusted bilingual news portal covering all 33 districts of Telangana with breaking updates and live television.";

  return (
    <footer className="mt-12 border-t border-tc-border bg-tc-black text-tc-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 md:grid-cols-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            {siteSettings.brandNameEn.toUpperCase() === "TELANGANA COVERAGE" ? (
              <>
                <span className="text-tc-red">TELANGANA</span> COVERAGE
              </>
            ) : (
              siteSettings.brandNameEn
            )}
          </h2>
          <p className="mt-1 text-sm font-medium text-zinc-300">
            {siteSettings.brandNameTe}
          </p>
          <p className="mt-3 text-sm text-zinc-400">{footerAbout}</p>
          <SocialIconBar
            links={siteSettings.social}
            locale={locale}
            className="mt-4"
          />
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            {isTelugu ? "ప్రధాన విభాగాలు" : "Sections"}
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm text-zinc-400">
            {footerCategories.map((item) => (
              <li key={item.slug}>
                <Link
                  href={
                    item.slug === "districts"
                      ? `/${locale}/districts`
                      : `/${locale}/categories/${item.slug}`
                  }
                  className="transition-colors hover:text-tc-white"
                >
                  {isTelugu ? item.name_te : item.name_en}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            {isTelugu ? "మీడియా & సమాచారం" : "Media & Info"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <Link
                href={`/${locale}/news`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "తాజా వార్తలు" : "Latest News"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/live`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "లైవ్ టీవీ" : "Live TV"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/videos`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "వీడియో గ్యాలరీ" : "Video Gallery"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/about`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "మా గురించి" : "About Us"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/contact`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "సంప్రదించండి / ఫీడ్‌బ్యాక్" : "Contact & Feedback"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/editorial-policy`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "ఎడిటోరియల్ విధానం" : "Editorial Policy"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/privacy`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "గోప్యతా విధానం" : "Privacy Policy"}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/terms`}
                className="transition-colors hover:text-tc-white"
              >
                {isTelugu ? "వినియోగ నిబంధనలు" : "Terms of Use"}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              {isTelugu ? "భాష" : "Language"}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/te" className="transition-colors hover:text-tc-white">
                  తెలుగు ఎడిషన్ (Telugu)
                </Link>
              </li>
              <li>
                <Link href="/en" className="transition-colors hover:text-tc-white">
                  English Edition
                </Link>
              </li>
            </ul>
          </div>

          <div className="border-t border-zinc-800/80 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {isTelugu ? "న్యూస్‌రూమ్ / సిబ్బంది" : "Newsroom / Staff"}
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-zinc-400">
              <li>
                <Link
                  href="/reporter/login"
                  className="transition-colors hover:text-tc-white"
                >
                  {isTelugu ? "రిపోర్టర్ పోర్టల్" : "Reporter Portal"}
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="transition-colors hover:text-tc-white"
                >
                  {isTelugu ? "ఎడిటర్ / అడ్మిన్ లాగిన్" : "Editor / Admin Login"}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-zinc-400 sm:flex-row">
          <p>
            © {currentYear} Telangana Coverage (తెలంగాణ కవరేజ్).{" "}
            {isTelugu ? "సర్వ హక్కులు ప్రత్యేకించబడినవి." : "All rights reserved."}
          </p>
          <p>{isTelugu ? "హైదరాబాద్, తెలంగాణ" : "Hyderabad, Telangana, India"}</p>
        </div>
      </div>
    </footer>
  );
}
