import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { RegisterAlternateRoute } from "@/components/shared/LanguageSwitcher";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isTelugu = locale === "te";

  return {
    title: isTelugu
      ? "గోప్యతా విధానం | తెలంగాణ కవరేజ్"
      : "Privacy Policy | Telangana Coverage",
    description: isTelugu
      ? "తెలంగాణ కవరేజ్ పాఠకుల డేటా రక్షణ, కుకీలు, అనలిటిక్స్ మరియు గోప్యతా ప్రమాణాలు."
      : "How Telangana Coverage handles reader feedback, cookies, local preferences, and privacy protection.",
    alternates: {
      canonical: `/${locale}/privacy`,
      languages: {
        "te-IN": "/te/privacy",
        "en-IN": "/en/privacy",
      },
    },
  };
}

export default async function PrivacyPolicyPage({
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
  const pageTitle = isTelugu ? "గోప్యతా విధానం" : "Privacy Policy";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
      <BreadcrumbJsonLd
        items={[
          { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
          { name: pageTitle, path: `/${locale}/privacy` },
        ]}
      />
      <RegisterAlternateRoute
        alternateLocale={alternateLocale}
        alternateHref={`/${alternateLocale}/privacy`}
      />

      <div className="border-b-2 border-tc-red pb-4">
        <div className="text-xs text-zinc-500">
          <Link href={`/${locale}`} className="hover:text-tc-red">
            {isTelugu ? "హోమ్" : "Home"}
          </Link>{" "}
          / <span>{pageTitle}</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-tc-black">
          {pageTitle}
        </h1>
        <p className="mt-2 text-sm text-tc-ink-muted">
          {isTelugu
            ? "చివరిగా నవీకరించబడినది: డిసెంబర్ 2026 • తెలంగాణ కవరేజ్ (Telangana Coverage)"
            : "Last updated: December 2026 • Telangana Coverage"}
        </p>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu ? "1. మేము సేకరించే సమాచారం" : "1. Information We Collect"}
          </h2>
          <p>
            {isTelugu
              ? "తెలంగాణ కవరేజ్ వార్తా పోర్టల్‌లో కథనాలు చదవడానికి ఎటువంటి వ్యక్తిగత ఖాతా అవసరం లేదు. మీరు 'సంప్రదించండి / ఫీడ్‌బ్యాక్' ఫారమ్ ద్వారా స్వచ్ఛందంగా మీ పేరు, ఇమెయిల్, ఫోన్ నంబర్, జిల్లా లేదా సందేశాన్ని పంపినప్పుడు మాత్రమే ఆ వివరాలు సేకరించబడతాయి."
              : "You can browse and read articles across all 33 districts of Telangana Coverage without creating a reader account. We collect personal details only when you voluntarily submit news tips, corrections, or feedback through our Contact & Feedback form (name, optional email/phone, district, and message)."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "2. కుకీలు & బ్రౌజర్ నిల్వ (localStorage)"
              : "2. Cookies & Local Storage"}
          </h2>
          <p>
            {isTelugu
              ? "పాఠకుల సౌలభ్యం కోసం అక్షర పరిమాణం (A- / A / A+) వంటి ప్రాధాన్యతలను మీ బ్రౌజర్ localStorage లో మాత్రమే భద్రపరుస్తాము. అధీకృత రిపోర్టర్లు మరియు ఎడిటర్ల లాగిన్ సెషన్ భద్రత కోసం మాత్రమే అవసరమైన ప్రామాణీకరణ కుకీలు ఉపయోగించబడతాయి."
              : "We use browser localStorage solely to remember reader display preferences such as article font-size scaling (A- / A / A+). Session cookies are used strictly for authenticated newsroom staff (reporters and editorial owners) signing into the newsroom console."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "3. వీక్షణ గణాంకాలు & మూడవ పక్ష ఎంబెడ్‌లు"
              : "3. Readership Counts & Third-Party Media"}
          </h2>
          <p>
            {isTelugu
              ? "ట్రెండింగ్ కథనాలను గుర్తించడానికి వ్యక్తిగత గుర్తింపు లేకుండా కథన వీక్షణ సంఖ్యలు మాత్రమే లెక్కించబడతాయి. వీడియోలు మరియు లైవ్ టీవీ ప్రసారాల కోసం గోప్యతా-రక్షిత YouTube (youtube-nocookie.com) ప్లేయర్లను ఉపయోగిస్తాము."
              : "Aggregate article view counts are recorded anonymously to power our Trending / Most Read rankings without profiling individual readers. Video bulletins and Live TV streams use privacy-enhanced YouTube embeds (youtube-nocookie.com), which load only when activated on video gallery cards."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu ? "4. గోప్యతా సంప్రదింపు" : "4. Privacy Inquiries"}
          </h2>
          <p>
            {isTelugu
              ? "మీ డేటా లేదా గోప్యతా విధానంపై ఏవైనా ప్రశ్నలు ఉంటే మా సంప్రదింపు పేజీ ద్వారా ఎడిటోరియల్ డెస్క్‌ను సంప్రదించవచ్చు."
              : "If you have questions about this Privacy Policy or wish to request removal of a feedback submission, please contact our editorial desk."}
          </p>
          <Link
            href={`/${locale}/contact`}
            className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
          >
            {isTelugu ? "సంప్రదించండి →" : "Contact Editorial Desk →"}
          </Link>
        </section>
      </div>
      </div>
    </div>
  );
}
