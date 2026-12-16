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
    title: "Privacy Policy | Telangana Coverage",
    description:
      "How Telangana Coverage (telanganacoverage.in) handles reader feedback, IP-hashed privacy-safe analytics, advertisements, cookies, and data protection.",
    alternates: {
      canonical: `/${locale}/privacy`,
      languages: {
        "te-IN": "/te/privacy",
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

  const pageTitle = "Privacy Policy";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/privacy` },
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
              1. Information We Collect via Reader Feedback
            </h2>
            <p>
              <strong>Telangana Coverage</strong> (
              <span className="font-medium text-tc-black">
                telanganacoverage.in
              </span>
              ) allows readers to browse news across all 33 Telangana districts
              without registering a reader account. We collect personal contact
              information only when you voluntarily submit a news tip,
              correction request, advertisement inquiry, or feedback through our
              Contact &amp; Feedback form (your name, optional email address and
              phone number, selected district, subject, and message). We do not
              collect email addresses for automated mailing lists.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              2. IP-Hashed Privacy-Safe Readership Analytics
            </h2>
            <p>
              To measure aggregate readership and power our Trending / Most Read
              stories without tracking individual users across the web, our
              servers process article view events using a daily-salted SHA-256
              one-way hash of the request IP address for duplicate-view
              prevention, together with coarse request-header location metadata
              (city, region, and country) where available. Raw IP addresses are
              not stored in our analytics database or used to build personal
              reader profiles.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              3. Cookies, Local Storage &amp; Embedded Video Media
            </h2>
            <p>
              We use browser <code>localStorage</code> solely to remember reader
              display preferences such as article font-size scaling (A- / A /
              A+). Authentication cookies are used strictly for authorized
              newsroom staff (district reporters and editorial owners) signing
              into the newsroom management portal. Video bulletins and Live TV
              streams use privacy-enhanced YouTube embeds (
              <code>youtube-nocookie.com</code>), which minimize third-party
              tracking before playback.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
            <h2 className="text-lg font-bold text-tc-black">
              4. Advertisements &amp; Google AdSense
            </h2>
            <p>
              Telangana Coverage displays clearly labeled{" "}
              <strong>ADVERTISEMENT</strong> slots, including direct regional
              sponsorships and programmatic advertisements served through Google
              AdSense or third-party ad networks. Third-party ad partners may
              use cookies or device identifiers in accordance with their own
              privacy policies to deliver relevant ads and measure ad
              performance. Readers can manage personalized advertising
              preferences through{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-tc-red hover:underline"
              >
                Google Ads Settings
              </a>{" "}
              or browser cookie controls.
            </p>
          </section>

          <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
            <h2 className="text-lg font-bold text-tc-black">
              5. Privacy Inquiries &amp; Grievance Redressal
            </h2>
            <p>
              If you have questions about this Privacy Policy or wish to request
              correction or deletion of a feedback submission you sent through
              our Contact form, please contact{" "}
              <strong>{officerName}</strong> (Founder &amp; Grievance Redressal
              Officer, Telangana Coverage) at{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="font-semibold text-tc-red hover:underline"
              >
                {contactEmail}
              </a>{" "}
              or postal address: <strong>{officeAddress}</strong>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/${locale}/contact`}
                className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
              >
                Contact Editorial Desk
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
