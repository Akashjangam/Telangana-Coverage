import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { getPublicSiteSettings } from "@/data/site-settings";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
    title: "About Us | Telangana Coverage",
    description:
      "An independent digital newsroom dedicated to verified Telugu journalism across all 33 districts of Telangana.",
    alternates: {
      canonical: `/${locale}/about`,
      languages: {
        "te-IN": "/te/about",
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

  const pageTitle = "About Telangana Coverage";

  let contactEmail = "contact@telanganacoverage.in";
  let officeAddress = "Hyderabad, Telangana, India";
  let grievanceOfficerName = "Rathnam Salavadi";

  try {
    const siteSettings = await getPublicSiteSettings();
    if (siteSettings?.contactEmail) {
      contactEmail = siteSettings.contactEmail;
    }
    if (siteSettings?.officeAddress) {
      officeAddress = siteSettings.officeAddress;
    }
    if (siteSettings?.grievanceOfficerName) {
      grievanceOfficerName = siteSettings.grievanceOfficerName;
    }
  } catch {
    // Use fallback contact info
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/about` },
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
          <p className="mt-2 text-base text-tc-ink-muted">
            An independent digital newsroom dedicated to verified Telugu
            journalism across all 33 districts of Telangana.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Last updated: December 2026 • Telangana Coverage (telanganacoverage.in)
          </p>
        </div>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-tc-border bg-tc-white p-5">
            <h2 className="text-lg font-bold text-tc-black">
              Our Editorial Mission
            </h2>
            <p className="mt-2 text-sm text-tc-ink-muted">
              From rural mandals to Greater Hyderabad, our mission is to deliver
              accurate, timely, and unbiased Telugu reporting to readers across
              Telangana.
            </p>
          </div>

          <div className="rounded-lg border border-tc-border bg-tc-white p-5">
            <h2 className="text-lg font-bold text-tc-black">
              Editorial Standards
            </h2>
            <p className="mt-2 text-sm text-tc-ink-muted">
              Every dispatch filed by our district correspondents undergoes
              multi-stage editorial review and fact verification before
              publication.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-6">
          <h2 className="text-lg font-bold text-tc-black">
            Connect With Our Newsroom
          </h2>
          <p className="mt-2 text-sm text-tc-ink-muted">
            Have a local news tip, correction request, or reader feedback? Reach
            our editorial desk directly.
          </p>
          <p className="mt-2 text-xs text-zinc-600">
            Founder &amp; Grievance Redressal Officer: {grievanceOfficerName} •{" "}
            {contactEmail} • {officeAddress}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-block rounded bg-tc-red px-5 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
            >
              Contact &amp; Send Feedback
            </Link>
            <Link
              href={`/${locale}/grievance`}
              className="inline-block rounded border border-tc-border bg-tc-white px-5 py-2.5 text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
            >
              Grievance Redressal
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
