import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
    title: "Editorial & Fact-Checking Policy | Telangana Coverage",
    description:
      "Our 33-district reporting standards, multi-stage editorial review workflow, corrections policy, and newsroom independence.",
    alternates: {
      canonical: `/${locale}/editorial-policy`,
      languages: {
        "te-IN": "/te/editorial-policy",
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

  const pageTitle = "Editorial & Fact-Checking Policy";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: `/${locale}` },
          { name: pageTitle, path: `/${locale}/editorial-policy` },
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
        <p className="mt-1 text-sm text-tc-ink-muted">
          Our commitment to accurate, verified, and independent journalism across
          all 33 districts of Telangana.
        </p>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            1. 33-District Ground Reporting Standards
          </h2>
          <p>
            Our regional correspondents report on governance, civic issues,
            agriculture, education, jobs, and public safety across all 33
            Telangana districts using primary sources, official notices, and
            on-ground verification.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            2. Multi-Stage Verification Workflow
          </h2>
          <p>
            Every dispatch filed by a reporter passes through structured
            editorial review before publication. Managing editors verify facts,
            attribution, dates, and Telugu language accuracy prior to approval.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            3. Editorial Independence &amp; Ad Separation
          </h2>
          <p>
            Editorial decisions are strictly independent of commercial
            sponsorships. All paid advertisements are clearly labeled as
            ADVERTISEMENT and separated from newsroom reporting.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            4. Corrections &amp; Clarifications Policy
          </h2>
          <p>
            When a factual error is identified in any published report, we
            correct it promptly and transparently. Readers can submit correction
            requests directly to our editorial desk.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              Report a Correction
            </Link>
            <Link
              href={`/${locale}/grievance`}
              className="inline-block rounded border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
            >
              Grievance Redressal Mechanism
            </Link>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
