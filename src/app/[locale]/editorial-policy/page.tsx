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
      ? "ఎడిటోరియల్ & వాస్తవ నిర్ధారణ విధానం | తెలంగాణ కవరేజ్"
      : "Editorial & Fact-Checking Policy | Telangana Coverage",
    description: isTelugu
      ? "తెలంగాణ 33 జిల్లాల రిపోర్టింగ్ ప్రమాణాలు, ఎడిటోరియల్ సమీక్ష, సవరణ విధానం మరియు స్వతంత్ర జర్నలిజం."
      : "Our 33-district reporting standards, multi-stage editorial review workflow, corrections policy, and newsroom independence.",
    alternates: {
      canonical: `/${locale}/editorial-policy`,
      languages: {
        "te-IN": "/te/editorial-policy",
        "en-IN": "/en/editorial-policy",
      },
    },
  };
}

export default async function EditorialPolicyPage({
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
    ? "ఎడిటోరియల్ & వాస్తవ నిర్ధారణ విధానం"
    : "Editorial & Fact-Checking Policy";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
      <BreadcrumbJsonLd
        items={[
          { name: isTelugu ? "హోమ్" : "Home", path: `/${locale}` },
          { name: pageTitle, path: `/${locale}/editorial-policy` },
        ]}
      />
      <RegisterAlternateRoute
        alternateLocale={alternateLocale}
        alternateHref={`/${alternateLocale}/editorial-policy`}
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
            ? "తెలంగాణలోని 33 జిల్లాలకు ఖచ్చితమైన, నిష్పక్షపాతమైన జర్నలిజం అందించే మా ప్రమాణాలు."
            : "Our commitment to accurate, verified, and independent journalism across all 33 districts of Telangana."}
        </p>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "1. 33 జిల్లాల క్షేత్రస్థాయి నివేదికలు"
              : "1. 33-District Ground Reporting Standards"}
          </h2>
          <p>
            {isTelugu
              ? "తెలంగాణలోని ప్రతి జిల్లాలో స్థానిక పరిణామాలు, ప్రజా సమస్యలు, వ్యవసాయం, విద్య, ఉద్యోగాలు మరియు పాలనకు సంబంధించిన వార్తలను ప్రాథమిక వనరుల ధృవీకరణతో మాత్రమే నివేదిస్తాము."
              : "Our regional correspondents report on governance, civic issues, agriculture, education, jobs, and public safety across all 33 Telangana districts using primary sources, official notices, and on-ground verification."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "2. బహుళ-దశల ఎడిటోరియల్ సమీక్ష"
              : "2. Multi-Stage Verification Workflow"}
          </h2>
          <p>
            {isTelugu
              ? "జిల్లా విలేకరులు సమర్పించిన ప్రతి కథనం డ్రాఫ్ట్ నుండి రివ్యూ దశకు వెళ్ళి, ఎడిటోరియల్ డెస్క్ ద్వారా వాస్తవ నిర్ధారణ, భాషా శుద్ధి మరియు ద్విభాషా (తెలుగు & ఆంగ్లం) ఖచ్చితత్వం పరిశీలించిన తర్వాతే ప్రచురించబడుతుంది."
              : "Every dispatch filed by a reporter passes through structured editorial review before publication. Managing editors verify facts, attribution, dates, and bilingual accuracy (Telugu and English) prior to approval."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "3. ఎడిటోరియల్ స్వతంత్రత & ప్రకటనల వేర్పాటు"
              : "3. Editorial Independence & Ad Separation"}
          </h2>
          <p>
            {isTelugu
              ? "వార్తా కథనాలు పూర్తిగా ఎడిటోరియల్ వివేచనతో మాత్రమే రూపొందించబడతాయి. ప్రాయోజిత ప్రకటనలు 'ప్రకటన / ADVERTISEMENT' లేబుల్‌తో స్పష్టంగా వేరుగా ప్రదర్శించబడతాయి."
              : "Editorial decisions are strictly independent of commercial sponsorships. All paid advertisements are clearly labeled as ADVERTISEMENT and separated from newsroom reporting."}
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu
              ? "4. సవరణలు & స్పష్టతల విధానం"
              : "4. Corrections & Clarifications Policy"}
          </h2>
          <p>
            {isTelugu
              ? "ప్రచురించిన కథనంలో ఏదైనా వాస్తవ లోపం గమనించినట్లయితే వెంటనే సవరించి స్పష్టత ఇస్తాము. సవరణ అభ్యర్థనల కోసం క్రింది లింక్ ద్వారా మా డెస్క్‌కు తెలియజేయండి."
              : "When a factual error is identified in any published report, we correct it promptly and transparently. Readers can submit correction requests directly to our editorial desk."}
          </p>
          <Link
            href={`/${locale}/contact`}
            className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
          >
            {isTelugu ? "సవరణను నివేదించండి →" : "Report a Correction →"}
          </Link>
        </section>
      </div>
      </div>
    </div>
  );
}
