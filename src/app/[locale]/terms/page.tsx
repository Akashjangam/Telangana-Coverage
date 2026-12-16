import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import {
  getPublicSiteSettings,
  type PublicSiteSettings,
} from "@/data/site-settings";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
    title: "Terms of Service | Telangana Coverage",
    description:
      "Terms of Service governing content access, attribution, reader feedback submissions, advertisements, and grievance redressal on Telangana Coverage (telanganacoverage.in).",
    alternates: {
      canonical: `/${locale}/terms`,
      languages: {
        "te-IN": "/te/terms",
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

  let siteSettings: PublicSiteSettings | null = null;
  try {
    siteSettings = await getPublicSiteSettings();
  } catch {
    siteSettings = null;
  }

  const officerName =
    siteSettings?.grievanceOfficerName || "Rathnam Salavadi";
  const contactEmail =
    siteSettings?.contactEmail || "contact@telanganacoverage.in";
  const officeAddress =
    siteSettings?.officeAddress || "Hyderabad, Telangana, India";

  const pageTitle = "Terms of Service";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/terms` },
          ]}
        />

        <div className="border-b-2 border-tc-red pb-4">
          <div className="text-xs text-zinc-500">
            <Link href={`/${locale}`} className="hover:text-tc-red">
              Home
            </Link>{" "}
            / <span>{pageTitle}</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-tc-black">
            {pageTitle}
          </h1>
          <p className="mt-2 text-sm text-tc-ink-muted">
            Last updated: December 2026 • Telangana Coverage (telanganacoverage.in)
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              1. Acceptance, Content Usage &amp; Intellectual Property
            </h2>
            <p>
              By accessing <strong>Telangana Coverage</strong> (
              <span className="font-medium text-tc-black">
                telanganacoverage.in
              </span>
              ), you agree to these Terms of Service. All articles, headlines,
              photography, paper-clipping cards, graphics, and original dispatches
              published on Telangana Coverage are protected under applicable
              Indian copyright and intellectual property laws. Readers may share
              direct article links or generated E-Paper clippings for personal,
              non-commercial use with clear attribution to Telangana Coverage,
              while automated scraping, unauthorized syndication, or commercial
              republication without prior written consent is prohibited.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              2. Reader Submissions &amp; Feedback Form
            </h2>
            <p>
              When submitting news tips, correction requests, or reader feedback
              through our Contact &amp; Feedback form, you represent that your
              submission is accurate to the best of your knowledge, does not
              infringe third-party intellectual property or privacy rights, and
              does not contain unlawful, defamatory, or abusive material.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              3. Advertisements, AdSense &amp; External Links
            </h2>
            <p>
              Telangana Coverage displays clearly labeled{" "}
              <strong>ADVERTISEMENT</strong> placements, including direct
              advertiser banners and third-party advertisements (such as Google
              AdSense), as well as embedded video streams. Telangana Coverage is
              not responsible for the claims, availability, products, services,
              or privacy practices of external third-party domains linked from
              articles or advertisements.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              4. Grievance Redressal &amp; Governing Law
            </h2>
            <p>
              Complaints regarding published content, takedown requests, or
              corrections are handled under our{" "}
              <Link
                href={`/${locale}/grievance`}
                className="font-semibold text-tc-red hover:underline"
              >
                Grievance Redressal Mechanism
              </Link>{" "}
              in compliance with India&apos;s IT Rules, 2021, Rule 11(2)
              (24-hour acknowledgment and 15-day resolution). Grievance Officer:{" "}
              <strong>{officerName}</strong> (Founder &amp; Grievance Redressal
              Officer, Telangana Coverage),{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-tc-red hover:underline"
              >
                {contactEmail}
              </a>
              , {officeAddress}. These Terms are governed by the laws of India,
              with jurisdiction in the courts at Hyderabad, Telangana.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
            <h2 className="text-lg font-bold text-tc-black">
              5. Questions About These Terms
            </h2>
            <p>
              For licensing inquiries, takedown notices, or questions about
              these Terms of Service, please contact our editorial desk.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/${locale}/contact`}
                className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
              >
                Contact Us
              </Link>
              <Link
                href={`/${locale}/grievance`}
                className="inline-block rounded border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
              >
                Grievance Redressal
              </Link>
              <Link
                href={`/${locale}/editorial-policy`}
                className="inline-block rounded border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
              >
                Editorial Policy
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
