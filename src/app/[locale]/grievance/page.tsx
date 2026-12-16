import { Clock, Mail, MapPin, ShieldCheck, UserCheck } from "lucide-react";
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
    title: "Grievance Redressal Mechanism | Telangana Coverage",
    description:
      "Grievance Redressal Officer contact details and complaint resolution timelines under India's Information Technology Rules, 2021 for Telangana Coverage (telanganacoverage.in).",
    alternates: {
      canonical: `/${locale}/grievance`,
      languages: {
        "te-IN": "/te/grievance",
      },
    },
  };
}

export default async function GrievanceRedressalPage({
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

  const pageTitle = "Grievance Redressal Mechanism";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/grievance` },
          ]}
        />

        <div className="border-b-2 border-tc-red pb-4">
          <div className="text-xs text-zinc-500">
            <Link href={`/${locale}`} className="hover:text-tc-red">
              Home
            </Link>{" "}
            / <span>{pageTitle}</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-tc-black sm:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-2 text-sm text-tc-ink-muted">
            Last updated: December 2026 • Telangana Coverage (telanganacoverage.in)
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-tc-black">
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-tc-red"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold">
                1. Compliance Under IT Rules, 2021 (Rule 11(2))
              </h2>
            </div>
            <p>
              <strong>Telangana Coverage</strong> (
              <span className="font-medium text-tc-black">
                telanganacoverage.in
              </span>
              ) is committed to upholding responsible digital journalism and
              resolving reader complaints regarding published news reports,
              corrections, privacy, or content compliance in accordance with the
              Information Technology (Intermediary Guidelines and Digital Media
              Ethics Code) Rules, 2021, Rule 11(2).
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-4">
            <div className="flex items-center gap-2 text-tc-black">
              <UserCheck
                className="h-5 w-5 shrink-0 text-tc-red"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold">
                2. Grievance Redressal Officer Details
              </h2>
            </div>

            <dl className="grid grid-cols-1 gap-4 rounded-md border border-tc-border bg-tc-white p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Name
                </dt>
                <dd className="mt-1 text-sm font-semibold text-tc-black">
                  {officerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Designation
                </dt>
                <dd className="mt-1 text-sm font-semibold text-tc-black">
                  Founder &amp; Grievance Redressal Officer
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Entity
                </dt>
                <dd className="mt-1 text-sm font-semibold text-tc-black">
                  Telangana Coverage (telanganacoverage.in)
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Email
                </dt>
                <dd className="mt-1 text-sm font-semibold text-tc-black">
                  <a
                    href={`mailto:${contactEmail}`}
                    className="inline-flex items-center gap-1.5 break-all text-tc-red hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{contactEmail}</span>
                  </a>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Postal Address
                </dt>
                <dd className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-tc-black">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tc-red"
                    aria-hidden="true"
                  />
                  <span>{officeAddress}</span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-tc-black">
              <Clock
                className="h-5 w-5 shrink-0 text-tc-red"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold">
                3. Acknowledgment &amp; Resolution Timelines
              </h2>
            </div>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>24-Hour Acknowledgment:</strong> Every grievance
                submitted by email or through our reader feedback desk is
                acknowledged within <strong>24 hours</strong> of receipt.
              </li>
              <li>
                <strong>15-Day Resolution:</strong> All valid grievances are
                reviewed and disposed of within <strong>15 days</strong> from
                the date of receipt, with appropriate corrections,
                clarifications, or removals executed where warranted.
              </li>
            </ul>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-3">
            <h2 className="text-lg font-bold text-tc-black">
              4. Information Required When Filing a Grievance
            </h2>
            <p>
              To help our Grievance Redressal Officer investigate promptly,
              please include the following details in your submission:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Your full name and valid contact email or phone number.</li>
              <li>
                The exact article URL or headline on{" "}
                <span className="font-medium text-tc-black">
                  telanganacoverage.in
                </span>
                .
              </li>
              <li>
                A clear summary of the factual inaccuracy, legal concern, or
                policy issue, along with any supporting reference links or
                documents.
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`mailto:${contactEmail}?subject=Grievance%20Redressal%20-%20Telangana%20Coverage`}
                className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
              >
                Email Grievance Officer
              </a>
              <Link
                href={`/${locale}/contact`}
                className="inline-block rounded border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
              >
                Submit via Contact Form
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
