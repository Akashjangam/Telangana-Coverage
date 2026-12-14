import type { Metadata } from "next";
import {
  buildSocialOpenGraphImage,
  resolvePublicSiteUrl,
} from "@/lib/utils/og-image";

export const PUBLIC_INDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export function buildPublicListingMetadata({
  locale,
  path,
  title,
  description,
  imageUrl,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  imageUrl?: string | null;
}): Metadata {
  const siteUrl = resolvePublicSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalPath = `/${locale}${normalizedPath === "/" ? "" : normalizedPath}`;
  const ogImage = buildSocialOpenGraphImage(imageUrl ?? null, title, siteUrl);

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: PUBLIC_INDEX_ROBOTS,
    alternates: {
      canonical: canonicalPath,
      languages: {
        "te-IN": canonicalPath,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}${canonicalPath}`,
      siteName: "Telangana Coverage",
      locale: "te_IN",
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: ogImage.url, alt: title }],
    },
  };
}
