import { JsonLdScript } from "@/components/seo/JsonLdScript";
import type { PublicSiteSettings } from "@/data/site-settings";
import type { Locale } from "@/i18n/config";
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";

interface PortalStructuredDataProps {
  locale: Locale;
  siteSettings: PublicSiteSettings;
}

const DEFAULT_YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@TelanganaCoverage";
export const BRAND_SCHEMA_LOGO_PATH = "/telangana-coverage-logo.png";

export function PortalStructuredData({
  locale,
  siteSettings,
}: PortalStructuredDataProps) {
  const siteUrl = resolvePublicSiteUrl();
  const canonicalHomeUrl = `${siteUrl}/${locale}`;
  const editorialPolicyUrl = `${siteUrl}/${locale}/editorial-policy`;

  const resolvedLogoUrl = siteSettings.logoUrl
    ? siteSettings.logoUrl.startsWith("http")
      ? siteSettings.logoUrl
      : `${siteUrl}${siteSettings.logoUrl.startsWith("/") ? siteSettings.logoUrl : `/${siteSettings.logoUrl}`}`
    : `${siteUrl}${BRAND_SCHEMA_LOGO_PATH}`;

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
        name: siteSettings.brandNameEn || "Telangana Coverage",
        alternateName: Array.from(
          new Set(
            [
              siteSettings.brandNameEn,
              siteSettings.brandNameTe,
              "Telangana Coverage",
              "తెలంగాణ కవరేజ్",
            ].filter(Boolean)
          )
        ),
        url: canonicalHomeUrl,
        logo: {
          "@type": "ImageObject",
          url: resolvedLogoUrl,
        },
        publishingPrinciples: editorialPolicyUrl,
        correctionsPolicy: editorialPolicyUrl,
        areaServed: {
          "@type": "AdministrativeArea",
          name: "Telangana, India",
        },
        sameAs,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/${locale}#website`,
        url: canonicalHomeUrl,
        name: siteSettings.brandNameEn || "Telangana Coverage",
        alternateName: siteSettings.brandNameTe || "తెలంగాణ కవరేజ్",
        inLanguage: "te",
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

  return <JsonLdScript data={jsonLd} />;
}
