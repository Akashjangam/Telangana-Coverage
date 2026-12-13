import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { RegisterAlternateRoute } from "@/components/shared/LanguageSwitcher";
import { getPublicSiteSettings } from "@/data/site-settings";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isTelugu = locale === "te";

  return {
    title: isTelugu
      ? "మా గురించి | తెలంగాణ కవరేజ్"
      : "About Us | Telangana Coverage",
    description: isTelugu
      ? "తెలంగాణలోని 33 జిల్లాల ప్రజల స్వరాన్ని ప్రతిబింబించే స్వతంత్ర డిజిటల్ వార్తా వేదిక."
      : "An independent bilingual digital newsroom dedicated to verified journalism across all 33 districts of Telangana.",
    alternates: {
      canonical: `/${locale}/about`,
      languages: {
        "te-IN": "/te/about",
        "en-IN": "/en/about",
      },
    },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const alternateLocale = isTelugu ? "en" : "te";
  const pageTitle = isTelugu
    ? "తెలంగాణ కవరేజ్ గురించి"
    : "About Telangana Coverage";

  let contactEmail = "desk@telanganacoverage.in";
  let officeAddress = "Hyderabad, Telangana, India";

  try {
    const siteSettings = await getPublicSiteSettings();
    if (siteSettings?.contactEmail) {
      contactEmail = siteSettings.contactEmail;
    }
    if (siteSettings?.officeAddress) {
      officeAddress = siteSettings.officeAddress;
    }
  } catch {
    // Use fallback contact info
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/about` },
          ]}
        />
        <RegisterAlternateRoute
          alternateLocale={alternateLocale}
          alternateHref={`/${alternateLocale}/about`}
        />

        <div className="border-b-2 border-tc-red pb-4">
          <div className="text-xs text-zinc-500">
            <Link href={`/${locale}`} className="hover:text-tc-red">
              {isTelugu ? "హోమ్" : "Home"}
            </Link>{" "}
            / <span>{pageTitle}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-2 text-base text-tc-ink-muted">
            {isTelugu
              ? "తెలంగాణలోని 33 జిల్లాల ప్రజల స్వరాన్ని ప్రతిబింబించే స్వతంత్ర డిజిటల్ వార్తా వేదిక."
              : "An independent bilingual digital newsroom dedicated to verified journalism across all 33 districts of Telangana."}
          </p>
        </div>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-tc-border bg-tc-white p-5">
            <h2 className="text-lg font-bold text-tc-black">
              {isTelugu ? "మా లక్ష్యం" : "Our Editorial Mission"}
            </h2>
            <p className="mt-2 text-sm text-tc-ink-muted">
              {isTelugu
                ? "గ్రామీణ స్థాయి నుండి రాజధాని హైదరాబాద్ వరకు ప్రతి ముఖ్యమైన వార్తను నిష్పక్షపాతంగా, ఖచ్చితత్వంతో తెలుగు మరియు ఆంగ్ల భాషల్లో పాఠకులకు అందించడం మా ప్రధాన ధ్యేయం."
                : "From rural mandals to Greater Hyderabad, our mission is to deliver accurate, timely, and unbiased reporting in both Telugu and English."}
            </p>
          </div>

          <div className="rounded-lg border border-tc-border bg-tc-white p-5">
            <h2 className="text-lg font-bold text-tc-black">
              {isTelugu ? "కవరేజ్ ప్రమాణాలు" : "Editorial Standards"}
            </h2>
            <p className="mt-2 text-sm text-tc-ink-muted">
              {isTelugu
                ? "ప్రతి కథనం మా జిల్లా రిపోర్టర్ల క్షేత్రస్థాయి నివేదికలతో ప్రారంభమై, ఎడిటోరియల్ డెస్క్ సమీక్ష మరియు వాస్తవ నిర్ధారణ తర్వాతే ప్రచురించబడుతుంది."
                : "Every dispatch filed by our district correspondents undergoes multi-stage editorial review and fact verification before publication."}
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-6">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu ? "వార్తల కోసం సంప్రదించండి" : "Connect With Our Newsroom"}
          </h2>
          <p className="mt-2 text-sm text-tc-ink-muted">
            {isTelugu
              ? "మీ ప్రాంతంలో జరిగే ముఖ్య సంఘటనలు, ప్రజా సమస్యలు లేదా అభిప్రాయాలను మాతో పంచుకోవడానికి సంప్రదింపు పేజీని ఉపయోగించండి."
              : "Have a local news tip, correction request, or reader feedback? Reach our editorial desk directly."}
          </p>
          <p className="mt-2 text-xs text-zinc-600">
            {contactEmail} • {officeAddress}
          </p>
          <div className="mt-4">
            <Link
              href={`/${locale}/contact`}
              className="inline-block rounded bg-tc-red px-5 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              {isTelugu ? "సంప్రదించండి / ఫీడ్‌బ్యాక్ ఇవ్వండి" : "Contact & Send Feedback"}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
