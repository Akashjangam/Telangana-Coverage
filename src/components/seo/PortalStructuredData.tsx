import type { PublicSiteSettings } from "@/data/site-settings";
import type { Locale } from "@/i18n/config";

interface PortalStructuredDataProps {
  locale: Locale;
  siteSettings: PublicSiteSettings;
}

const DEFAULT_YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@TelanganaCoverage";

export function PortalStructuredData({
  locale,
  siteSettings,
}: PortalStructuredDataProps) {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");

  const isTelugu = locale === "te";
  const canonicalHomeUrl = `${siteUrl}/${locale}`;
  const editorialPolicyUrl = `${siteUrl}/${locale}/editorial-policy`;

  const resolvedLogoUrl = siteSettings.logoUrl
    ? siteSettings.logoUrl.startsWith("http")
      ? siteSettings.logoUrl
      : `${siteUrl}${siteSettings.logoUrl}`
    : `${siteUrl}/images/telangana-coverage-logo.png`;

  const sameAs = Array.from(
    new Set(
      [
        siteSettings.social.youtubeChannelUrl || DEFAULT_YOUTUBE_CHANNEL_URL,
        siteSettings.social.facebookUrl,
        siteSettings.social.instagramUrl,
        siteSettings.social.twitterUrl,
      ].filter((url): url is string => Boolean(url))
    )
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": `${siteUrl}/#organization`,
        name: isTelugu ? siteSettings.brandNameTe : siteSettings.brandNameEn,
        alternateName: [
          siteSettings.brandNameEn,
          siteSettings.brandNameTe,
          "Telangana Coverage",
        ],
        url: canonicalHomeUrl,
        ...(resolvedLogoUrl
          ? {
              logo: {
                "@type": "ImageObject",
                url: resolvedLogoUrl,
              },
            }
          : {}),
        publishingPrinciples: editorialPolicyUrl,
        correctionsPolicy: editorialPolicyUrl,
        sameAs,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/${locale}#website`,
        url: canonicalHomeUrl,
        name: isTelugu
          ? `${siteSettings.brandNameTe} | ${siteSettings.brandNameEn}`
          : `${siteSettings.brandNameEn} | ${siteSettings.brandNameTe}`,
        inLanguage: isTelugu ? "te-IN" : "en-IN",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/${locale}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
