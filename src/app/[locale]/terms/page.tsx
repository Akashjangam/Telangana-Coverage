import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
    title: "Terms & Conditions | Telangana Coverage",
    description:
      "Terms & Conditions governing content access, attribution, reader submissions, and liability on Telangana Coverage.",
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

  const pageTitle = "Terms & Conditions";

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
          Last updated: December 2026 • Telangana Coverage
        </p>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            1. Content Usage &amp; Intellectual Property
          </h2>
          <p>
            All articles, headlines, photography, graphics, and original video
            dispatches published on Telangana Coverage are protected under
            applicable copyright laws. Readers may share direct article links
            for personal, non-commercial use with clear attribution, while
            automated scraping or commercial republication without written
            permission is prohibited.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            2. Reader Submissions &amp; Feedback
          </h2>
          <p>
            By submitting news tips, corrections, or feedback through our
            Contact page, you confirm that your submission is accurate to the
            best of your knowledge and does not violate third-party rights or
            contain unlawful, defamatory, or abusive material.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            3. External Links &amp; Disclaimer
          </h2>
          <p>
            Articles and advertisement slots may link to external websites or
            partner services. Telangana Coverage is not responsible for the
            content, availability, or privacy practices of external third-party
            domains.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            4. Questions About These Terms
          </h2>
          <p>
            For licensing requests, takedown notices, or questions about these
            Terms &amp; Conditions, please reach out to our newsroom.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              Contact Us →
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
