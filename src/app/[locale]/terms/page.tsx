import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { RegisterAlternateRoute } from "@/components/shared/LanguageSwitcher";
import { notFound } from "next/navigation";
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
      ? "వినియోగ నిబంధనలు | తెలంగాణ కవరేజ్"
      : "Terms of Use | Telangana Coverage",
    description: isTelugu
      ? "తెలంగాణ కవరేజ్ వార్తా పోర్టల్ వినియోగ నిబంధనలు, కాపీరైట్ మరియు బాధ్యత పరిమితులు."
      : "Terms of Use governing content access, attribution, reader submissions, and liability on Telangana Coverage.",
    alternates: {
      canonical: `/${locale}/terms`,
      languages: {
        "te-IN": "/te/terms",
        "en-IN": "/en/terms",
      },
    },
  };
}

export default async function TermsOfUsePage({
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
  const pageTitle = isTelugu ? "వినియోగ నిబంధనలు" : "Terms of Use";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
      <BreadcrumbJsonLd
        items={[
          { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
          { name: pageTitle, path: `/${locale}/terms` },
        ]}
      />
      <RegisterAlternateRoute
        alternateLocale={alternateLocale}
        alternateHref={`/${alternateLocale}/terms`}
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
            {isTelugu
              ? "1. కంటెంట్ వినియోగం & కాపీరైట్"
              : "1. Content Usage & Intellectual Property"}
          </h2>
          <p>
            {isTelugu
              ? "తెలంగాణ కవరేజ్‌లో ప్రచురించబడిన అన్ని వార్తా కథనాలు, ఫోటోలు, వీడియోలు మరియు గ్రాఫిక్స్ తెలంగాణ కవరేజ్‌కు చెందినవి. వ్యక్తిగత పఠనం లేదా అధికారిక లింక్ ద్వారా షేర్ చేయడం అనుమతించబడుతుంది; అయితే ముందస్తు వ్రాతపూర్వక అనుమతి లేకుండా వాణిజ్య పునఃప్రచురణ నిషేధించబడింది."
              : "All articles, headlines, photography, graphics, and original video dispatches published on Telangana Coverage are protected under applicable copyright laws. Readers may share direct article links for personal, non-commercial use with clear attribution, while automated scraping or commercial republication without written permission is prohibited."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "2. పాఠకుల సూచనలు & ఫీడ్‌బ్యాక్"
              : "2. Reader Submissions & Feedback"}
          </h2>
          <p>
            {isTelugu
              ? "సంప్రదింపు ఫారమ్ ద్వారా మీరు పంపే వార్తా సమాచారం, అభ్యర్థనలు లేదా అభిప్రాయాలు ఖచ్చితమైనవిగా ఉండాలి. అసభ్యకరమైన, పరువు నష్టం కలిగించే లేదా తప్పుడు సమాచారాన్ని సమర్పించడం అనుమతించబడదు."
              : "By submitting news tips, corrections, or feedback through our Contact page, you confirm that your submission is accurate to the best of your knowledge and does not violate third-party rights or contain unlawful, defamatory, or abusive material."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "3. బాధ్యత & బాహ్య లింక్‌లు"
              : "3. External Links & Disclaimer"}
          </h2>
          <p>
            {isTelugu
              ? "వార్తా నివేదికల్లో సమాచారం కోసం బాహ్య వెబ్‌సైట్ లింక్‌లు లేదా ప్రాయోజిత ప్రకటనలు ఉండవచ్చు. మూడవ పక్ష వెబ్‌సైట్ల కంటెంట్ లేదా సేవలకు తెలంగాణ కవరేజ్ బాధ్యత వహించదు."
              : "Articles and advertisement slots may link to external websites or partner services. Telangana Coverage is not responsible for the content, availability, or privacy practices of external third-party domains."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu ? "4. సంప్రదింపు వివరాలు" : "4. Questions About These Terms"}
          </h2>
          <p>
            {isTelugu
              ? "ఈ నిబంధనలపై ఏవైనా సందేహాలు ఉంటే మమ్మల్ని సంప్రదించండి."
              : "For licensing requests, takedown notices, or questions about these Terms of Use, please reach out to our newsroom."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              {isTelugu ? "సంప్రదించండి →" : "Contact Us →"}
            </Link>
            <Link
              href={`/${locale}/editorial-policy`}
              className="inline-block rounded border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
            >
              {isTelugu ? "ఎడిటోరియల్ విధానం" : "Editorial Policy"}
            </Link>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
