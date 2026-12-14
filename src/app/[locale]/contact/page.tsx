import { Mail, MapPin, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import { ContactForm } from "@/components/shared/ContactForm";
import {
  getPublicSiteSettings,
  type PublicSiteSettings,
} from "@/data/site-settings";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import type { District } from "@/types/database";

export const revalidate = 60;

const FALLBACK_CONTACT_EMAIL = "desk@telanganacoverage.in";
const FALLBACK_OFFICE_ADDRESS = "Hyderabad, Telangana, India";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
    title: "Contact & Feedback | Telangana Coverage",
    description:
      "Send news tips, correction requests, or reader feedback directly to the Telangana Coverage editorial desk.",
    alternates: {
      canonical: `/${locale}/contact`,
      languages: {
        "te-IN": "/te/contact",
      },
    },
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const pageTitle = "Contact & Feedback";

  let districts: District[] = [];
  let siteSettings: PublicSiteSettings | null = null;

  try {
    const [districtsResult, settingsResult] = await Promise.all([
      getActiveDistricts().catch(() => [] as District[]),
      getPublicSiteSettings().catch(() => null),
    ]);
    districts = Array.isArray(districtsResult) ? districtsResult : [];
    siteSettings = settingsResult;
  } catch {
    districts = [];
    siteSettings = null;
  }

  const contactEmail = siteSettings?.contactEmail || FALLBACK_CONTACT_EMAIL;
  const officeAddress = siteSettings?.officeAddress || FALLBACK_OFFICE_ADDRESS;
  const whatsappUrl = siteSettings?.whatsappChannelUrl || null;

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: `/${locale}` },
            { name: pageTitle, path: `/${locale}/contact` },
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
            Send news tips, corrections, or feedback directly to the Telangana
            Coverage editorial desk.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-tc-border bg-tc-white p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tc-ink-muted">
              <Mail className="h-3.5 w-3.5 text-tc-red" aria-hidden="true" />
              <span>Editorial Email</span>
            </p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-1.5 block break-all text-sm font-semibold text-tc-black hover:text-tc-red hover:underline"
            >
              {contactEmail}
            </a>
          </div>

          <div className="rounded-lg border border-tc-border bg-tc-white p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tc-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-tc-red" aria-hidden="true" />
              <span>Newsroom Address</span>
            </p>
            <p className="mt-1.5 text-sm font-semibold text-tc-black">
              {officeAddress}
            </p>
          </div>

          <div className="rounded-lg border border-tc-border bg-tc-white p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tc-ink-muted">
              <MessageCircle
                className="h-3.5 w-3.5 text-tc-red"
                aria-hidden="true"
              />
              <span>Policies &amp; Corrections</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-semibold">
              <Link
                href={`/${locale}/editorial-policy`}
                className="text-tc-red hover:underline"
              >
                Editorial Policy →
              </Link>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline"
                >
                  WhatsApp →
                </a>
              )}
            </div>
          </div>
        </div>

        <ContactForm locale={locale} districts={districts} />
      </div>
    </div>
  );
}
