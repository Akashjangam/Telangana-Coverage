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
    title: "Privacy Policy | Telangana Coverage",
    description:
      "How Telangana Coverage handles reader feedback, cookies, local preferences, and privacy protection.",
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
          Last updated: December 2026 • Telangana Coverage
        </p>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-tc-ink-muted sm:text-base">
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            1. Information We Collect
          </h2>
          <p>
            You can browse and read articles across all 33 districts of
            Telangana Coverage without creating a reader account. We collect
            personal details only when you voluntarily submit news tips,
            corrections, or feedback through our Contact &amp; Feedback form
            (name, optional email/phone, district, and message).
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            2. Cookies &amp; Local Storage
          </h2>
          <p>
            We use browser localStorage solely to remember reader display
            preferences such as article font-size scaling (A- / A / A+). Session
            cookies are used strictly for authenticated newsroom staff (reporters
            and editorial owners) signing into the newsroom console.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-white p-5 space-y-2">
          <h2 className="text-lg font-bold text-tc-black">
            3. Readership Counts &amp; Third-Party Media
          </h2>
          <p>
            Aggregate article view counts are recorded anonymously to power our
            Trending / Most Read rankings without profiling individual readers.
            Video bulletins and Live TV streams use privacy-enhanced YouTube
            embeds (youtube-nocookie.com), which load only when activated on
            video gallery cards.
          </p>
        </section>

        <section className="rounded-lg border border-tc-border bg-tc-surface p-5 space-y-3">
          <h2 className="text-lg font-bold text-tc-black">
            4. Privacy Inquiries
          </h2>
          <p>
            If you have questions about this Privacy Policy or wish to request
            removal of a feedback submission, please contact our editorial desk.
          </p>
          <Link
            href={`/${locale}/contact`}
            className="inline-block rounded bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
          >
            Contact Editorial Desk →
          </Link>
        </section>
      </div>
      </div>
    </div>
  );
}
